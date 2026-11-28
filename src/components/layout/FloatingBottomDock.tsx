import React, { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { LayoutGrid, Table2, Printer, Blocks, Sparkles } from 'lucide-react';
import { dispatchCrdJob, CRD_JOB_ACTIONS } from '@/lib/crd-job-dispatcher';

type DockKey = 'hub' | 'work1' | 'work4' | 'workspace' | 'ai';

export default function FloatingBottomDock() {
  const [active, setActive] = useState<DockKey>('hub');
  const location = useLocation();
  const navigate = useNavigate();

  const ensureHomeAndDispatch = (
    action: string,
    params: Record<string, unknown>
  ) => {
    dispatchCrdJob(CRD_JOB_ACTIONS.CLOSE_WORK_WINDOW, { source: 'floating-dock' });
    if (location.pathname !== '/') {
      navigate('/');
      setTimeout(() => {
        dispatchCrdJob(action, { ...params, source: 'floating-dock' });
      }, 120);
    } else {
      dispatchCrdJob(action, { ...params, source: 'floating-dock' });
    }
  };

  const items: Array<{
    key: DockKey;
    label: string;
    shortLabel: string;
    icon: React.ComponentType<{ className?: string }>;
    onClick: () => void;
  }> = [
    {
      key: 'hub',
      label: 'ศูนย์กลาง',
      shortLabel: 'ศูนย์กลาง',
      icon: LayoutGrid,
      onClick: () => {
        setActive('hub');
        ensureHomeAndDispatch(CRD_JOB_ACTIONS.SCROLL_SECTION, {
          targetId: 'crd-work-section',
        });
      },
    },
    {
      key: 'work1',
      label: 'WORK 1',
      shortLabel: 'WORK 1',
      icon: Table2,
      onClick: () => {
        setActive('work1');
        ensureHomeAndDispatch(CRD_JOB_ACTIONS.SELECT_WORK_STAGE, {
          workId: 1,
          scrollTarget: 'active-work-control-panel',
        });
      },
    },
    {
      key: 'work4',
      label: 'WORK 4',
      shortLabel: 'WORK 4',
      icon: Printer,
      onClick: () => {
        setActive('work4');
        ensureHomeAndDispatch(CRD_JOB_ACTIONS.SELECT_WORK_STAGE, {
          workId: 4,
          scrollTarget: 'active-work-control-panel',
        });
      },
    },
    {
      key: 'workspace',
      label: 'Workspace',
      shortLabel: 'Apps',
      icon: Blocks,
      onClick: () => {
        setActive('workspace');
        ensureHomeAndDispatch(CRD_JOB_ACTIONS.SCROLL_SECTION, {
          targetId: 'crd-workspace-hub',
        });
      },
    },
    {
      key: 'ai',
      label: 'AI Copilot',
      shortLabel: 'Gemini AI',
      icon: Sparkles,
      onClick: () => {
        setActive('ai');
        dispatchCrdJob(CRD_JOB_ACTIONS.OPEN_AI_COPILOT, {
          source: 'floating-dock',
        });
      },
    },
  ];

  return (
    <nav
      aria-label="แถบนำทางลอยด้านล่าง CRD WEB"
      className="fixed bottom-4 left-1/2 -translate-x-1/2 z-40 max-w-[calc(100vw-1.25rem)] pb-[env(safe-area-inset-bottom)]"
    >
      <div className="flex items-center gap-1 sm:gap-1.5 px-2 py-1.5 rounded-full bg-white/92 dark:bg-slate-900/92 backdrop-blur-2xl border border-slate-200/90 dark:border-slate-700/80 shadow-[0_20px_48px_-12px_rgba(15,23,42,0.22),0_4px_12px_-2px_rgba(15,23,42,0.08),inset_0_1px_0_rgba(255,255,255,0.95)] dark:shadow-[0_22px_50px_-10px_rgba(0,0,0,0.7),inset_0_1px_0_rgba(255,255,255,0.08)]">
        {items.map((item) => {
          const Icon = item.icon;
          const isActive = active === item.key;
          return (
            <button
              key={item.key}
              type="button"
              onClick={item.onClick}
              className={`min-h-[44px] min-w-[44px] px-3 sm:px-4 rounded-full inline-flex items-center justify-center gap-1.5 text-xs font-semibold transition-all duration-150 cursor-pointer whitespace-nowrap active:scale-95 ${
                isActive
                  ? 'bg-gradient-to-b from-indigo-500 to-indigo-600 text-white shadow-[0_8px_18px_-4px_rgba(79,70,229,0.5),inset_0_1px_0_rgba(255,255,255,0.35)]'
                  : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100/90 dark:hover:bg-slate-800/80 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <Icon className="h-4 w-4 shrink-0" />
              <span className="hidden sm:inline">{item.label}</span>
              <span className="sm:hidden text-[11px]">{item.shortLabel}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
