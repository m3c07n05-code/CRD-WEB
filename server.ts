import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI, ThinkingLevel } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PORT = Number(process.env.PORT || 3000);
const IS_PROD = process.env.NODE_ENV === 'production';

// Server-side Gemini client (never exposed to browser)
const GEMINI_API_KEY = process.env.GEMINI_API_KEY || process.env.API_KEY || '';

function createGenAIClient() {
  return new GoogleGenAI({
    apiKey: GEMINI_API_KEY || undefined,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

type GeminiMode = 'auto' | 'fast' | 'smart' | 'deep';

function resolveModelAndThinking(mode: GeminiMode, prompt: string): {
  resolvedMode: Exclude<GeminiMode, 'auto'>;
  model: string;
  thinkingLevel: ThinkingLevel;
  modeLabel: string;
} {
  let effectiveMode: Exclude<GeminiMode, 'auto'> = mode === 'auto' ? 'smart' : mode;

  if (mode === 'auto') {
    const text = prompt.trim();
    const deepKeywords = /วิเคราะห์|เปรียบเทียบ|ความเสี่ยง|กฎหมาย|ตรวจสอบ|สัญญา|มติ|แผนงาน|โครงสร้าง|เชิงลึก|13\s*คอลัมน์|พ้นสมาชิกภาพ|ก\.2|analyze|compare|audit|reasoning|architecture/i;
    if (text.length <= 60 && !deepKeywords.test(text)) {
      effectiveMode = 'fast';
    } else if (text.length >= 160 || deepKeywords.test(text)) {
      effectiveMode = 'deep';
    } else {
      effectiveMode = 'smart';
    }
  }

  if (effectiveMode === 'fast') {
    return {
      resolvedMode: 'fast',
      model: 'gemini-3.1-flash-lite',
      thinkingLevel: ThinkingLevel.MINIMAL,
      modeLabel: 'Fast Low-Latency (Gemini 3.1 Flash-Lite)',
    };
  }

  if (effectiveMode === 'deep') {
    return {
      resolvedMode: 'deep',
      model: 'gemini-4-hydrogen',
      thinkingLevel: ThinkingLevel.HIGH,
      modeLabel: 'Deep Reasoning (Gemini 4 Hydrogen · High Thinking)',
    };
  }

  return {
    resolvedMode: 'smart',
    model: 'gemini-4-hydrogen',
    thinkingLevel: ThinkingLevel.MEDIUM,
    modeLabel: 'Smart Context Chat (Gemini 4 Hydrogen)',
  };
}

function collectProjectFiles(dir: string, base = ''): Array<{ path: string; content: string; isBinary: boolean; size: number }> {
  const ignored = ['node_modules', '.git', 'dist', '.aistudio', 'bun.lock'];
  let results: Array<{ path: string; content: string; isBinary: boolean; size: number }> = [];
  const list = fs.readdirSync(dir);
  for (const item of list) {
    if (ignored.includes(item)) continue;
    if (item.startsWith('test_') || item === 'natee_transparent_v1.png') continue;
    const fullPath = path.join(dir, item);
    const relPath = path.join(base, item).replace(/\\/g, '/');
    const stat = fs.statSync(fullPath);
    if (stat.isDirectory()) {
      results = results.concat(collectProjectFiles(fullPath, relPath));
    } else {
      const ext = path.extname(item).toLowerCase();
      const isBinary = ['.png', '.jpg', '.jpeg', '.webp', '.gif', '.ico', '.woff', '.woff2'].includes(ext);
      const content = isBinary ? fs.readFileSync(fullPath).toString('base64') : fs.readFileSync(fullPath, 'utf8');
      results.push({ path: relPath, content, isBinary, size: stat.size });
    }
  }
  return results;
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '4mb' }));

  // Health endpoint for Gemini service
  app.get('/api/gemini/health', (_req, res) => {
    res.json({
      ok: true,
      configured: Boolean(GEMINI_API_KEY),
      modes: [
        { id: 'auto', label: 'Auto Smart Routing' },
        { id: 'fast', label: 'Fast Low-Latency', model: 'gemini-3.1-flash-lite' },
        { id: 'smart', label: 'Context Chatbot', model: 'gemini-4-hydrogen' },
        { id: 'deep', label: 'Deep Reasoning', model: 'gemini-4-hydrogen (ThinkingLevel.HIGH)' },
      ],
    });
  });

  // Project Export API (used by 16-folder direct Google Drive backup)
  app.get('/api/project-export', (_req, res) => {
    try {
      const files = collectProjectFiles(process.cwd());
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
      res.json({ files, total: files.length, timestamp: new Date().toISOString() });
    } catch (err: any) {
      res.status(500).json({ error: err?.message || 'Project export failed' });
    }
  });

  // Context-Aware Gemini Chat / Fast / Deep Reasoning API
  app.post('/api/gemini/chat', async (req, res) => {
    const startedAt = Date.now();
    try {
      const {
        prompt,
        mode = 'auto',
        history = [],
        workContext = null,
      }: {
        prompt?: string;
        mode?: GeminiMode;
        history?: Array<{ role: 'user' | 'assistant'; content: string }>;
        workContext?: {
          workId?: number;
          workName?: string;
          status?: string;
          rule?: string;
          summary?: string;
        } | null;
      } = req.body || {};

      if (!prompt || typeof prompt !== 'string' || !prompt.trim()) {
        res.status(400).json({ error: 'กรุณาพิมพ์ข้อความคำถามก่อนส่ง' });
        return;
      }

      if (!GEMINI_API_KEY) {
        res.status(503).json({
          error: 'ยังไม่ได้ตั้งค่า GEMINI_API_KEY บนเซิร์ฟเวอร์',
        });
        return;
      }

      const safeMode: GeminiMode = ['auto', 'fast', 'smart', 'deep'].includes(mode) ? mode : 'auto';
      const resolved = resolveModelAndThinking(safeMode, prompt);
      const ai = createGenAIClient();

      const contextLines = [
        'คุณคือผู้ช่วยปฏิบัติงานอัจฉริยะของระบบ CRD WEB (ศูนย์กลางกระบวนการ WORK 1–9 และชุดเครื่องมือ Google Workspace 11 แอป)',
        'กฎเหล็กของระบบ CRD WEB:',
        '- ห้ามสร้างหรือสมมติข้อมูลส่วนบุคคลจริง (PII) ของสมาชิก ให้ใช้รหัสจำลอง 00001–00003 เมื่อต้องยกตัวอย่าง',
        '- WORK 1: แยกตารางที่ 1 (พม. ล้วน) และตารางที่ 2 (พม. + สัญญาอื่น แยกบรรทัดตามสัญญา 1 แถว = 1 สัญญา ครบ 13 คอลัมน์) และยึดหลัก "มีมติพ้น ≠ พ้นจริง"',
        '- WORK 4: คงวันที่ต้นทางห้ามแก้ไข แปลงรูปแบบวันที่ภาษาไทยเฉพาะหน้าพิมพ์ และเรียงเลข ก.2 ตามลำดับรายชื่อจริง',
        '- WORK 5: สถานะพักไว้ (ON HOLD) ห้ามสั่งบันทึกหรือส่งออกจริงก่อนยืนยันบทบาท',
        '- WORK 6: ต้องมีมนุษย์ตรวจสอบและปิดข้อ "ไม่แน่ใจ" ก่อนรับรองผล (Completion Gate)',
        '- WORK 7: อ่านจาก Sheet DATA โดยตรง แก้เฉพาะช่องวันที่ส่งปรับ',
        '- WORK 8: ใช้สำเนาไฟล์แม่แบบ Excel ต้นฉบับเท่านั้น ห้ามแก้ชีตตัวอย่าง และห้ามแทนด้วย CSV',
        '- ตอบเป็นภาษาไทยที่กระชับ ชัดเจน เป็นขั้นตอน และพร้อมนำไปปฏิบัติงานจริงได้ทันที',
      ];

      if (workContext && workContext.workId) {
        contextLines.push(
          `\nบริบทหน้าจอปัจจุบัน: WORK ${workContext.workId} (${workContext.workName || ''}) · สถานะ: ${workContext.status || '-'} · กฎหลัก: ${workContext.rule || '-'} · สรุป: ${workContext.summary || '-'}`
        );
      }

      const trimmedHistory = Array.isArray(history) ? history.slice(-10) : [];
      const contents = [
        ...trimmedHistory
          .filter((item) => item && typeof item.content === 'string' && item.content.trim())
          .map((item) => ({
            role: item.role === 'assistant' ? 'model' : 'user',
            parts: [{ text: item.content.slice(0, 6000) }],
          })),
        {
          role: 'user',
          parts: [{ text: prompt.trim().slice(0, 8000) }],
        },
      ];

      const response = await ai.models.generateContent({
        model: resolved.model,
        contents,
        config: {
          systemInstruction: contextLines.join('\n'),
          thinkingConfig: {
            thinkingLevel: resolved.thinkingLevel,
          },
        },
      });

      const replyText = response.text || 'ไม่สามารถสร้างคำตอบได้ในขณะนี้ กรุณาลองใหม่อีกครั้ง';
      const latencyMs = Date.now() - startedAt;

      res.json({
        ok: true,
        reply: replyText,
        model: resolved.model,
        requestedMode: safeMode,
        resolvedMode: resolved.resolvedMode,
        modeLabel: resolved.modeLabel,
        latencyMs,
      });
    } catch (err: any) {
      console.error('[/api/gemini/chat] Error:', err);
      res.status(500).json({
        error: err?.message || 'เกิดข้อผิดพลาดในการเชื่อมต่อ Gemini AI',
      });
    }
  });

  if (!IS_PROD) {
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: process.env.DISABLE_HMR !== 'true',
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`CRD WEB Express + Vite server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
