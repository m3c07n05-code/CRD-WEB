import { useState, useEffect, useMemo } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  Search,
  Menu,
  X,
  LayoutGrid,
  BookOpen,
  Blocks,
  Sparkles,
  Map,
  ServerCog,
  Compass,
  Briefcase,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { closeWorkWindow } from '@/lib/crd-work-store';
import { enterMainApp, reopenIntroPortal } from '@/lib/intro-store';
import { dispatchCrdJob, CRD_JOB_ACTIONS } from '@/lib/crd-job-dispatcher';
import { motion, AnimatePresence } from 'framer-motion';
import { AnimatedThemeToggler } from '@/components/ui/animated-theme-toggler';
import NateeLogo from '@/components/common/NateeLogo';
import { LiquidNavbar, NimbusIcons } from '@/components/ui/liquid-glass-navbar';

const BackendControlIcon = (
  <svg
    viewBox="0 0 24 24"
    width="18"
    height="18"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.8"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <rect x="3" y="4" width="18" height="6.5" rx="2" />
    <rect x="3" y="13.5" width="18" height="6.5" rx="2" />
    <circle cx="7.5" cy="7.25" r="0.8" fill="currentColor" />
    <circle cx="7.5" cy="16.75" r="0.8" fill="currentColor" />
    <path d="M12 7.25h5.5M12 16.75h5.5" />
  </svg>
);

export default function Navbar({ onSearchOpen }) {
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [isDarkTheme, setIsDarkTheme] = useState(() =>
    typeof document !== 'undefined'
      ? document.documentElement.classList.contains('dark')
      : false
  );
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    const handler = () => setScrolled(window.scrollY > 16);
    window.addEventListener('scroll', handler);
    return () => window.removeEventListener('scroll', handler);
  }, []);

  useEffect(() => {
    if (typeof document === 'undefined') return;
    const syncTheme = () => {
      setIsDarkTheme(document.documentElement.classList.contains('dark'));
    };
    syncTheme();
    const observer = new MutationObserver(syncTheme);
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['class'],
    });
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    setMobileOpen(false);
  }, [location]);

  useEffect(() => {
    if (typeof document === 'undefined') return;
    if (mobileOpen) {
      const prevOverflow = document.body.style.overflow;
      document.body.style.overflow = 'hidden';
      return () => {
        document.body.style.overflow = prevOverflow;
      };
    }
  }, [mobileOpen]);

  const scrollToHomeSection = (sectionId) => {
    closeWorkWindow();
    enterMainApp();
    setMobileOpen(false);
    const dispatchScroll = () =>
      dispatchCrdJob(CRD_JOB_ACTIONS.SCROLL_SECTION, {
        targetId: sectionId,
        source: 'navbar',
      });
    if (location.pathname !== '/') {
      navigate('/');
      setTimeout(dispatchScroll, 110);
    } else {
      dispatchScroll();
    }
  };

  const isBackendMode =
    location.pathname === '/backend' || location.pathname === '/admin';

  const handleEnterBackendMode = () => {
    closeWorkWindow();
    enterMainApp();
    setMobileOpen(false);
    dispatchCrdJob(CRD_JOB_ACTIONS.OPEN_BACKEND_MODE, {
      route: '/backend',
      source: 'navbar',
      execute: () => navigate('/backend'),
    });
  };

  const liquidItems = useMemo(
    () => [
      {
        label: 'ศูนย์กลาง',
        icon: NimbusIcons.home,
        fx: 'glow',
        onClick: () => scrollToHomeSection('crd-top-hero'),
      },
      {
        label: 'Work',
        icon: NimbusIcons.work,
        fx: 'pop',
        onClick: () => scrollToHomeSection('crd-work-section'),
      },
      {
        label: 'Work Plan',
        icon: NimbusIcons.plane,
        fx: 'plane',
        onClick: () => {
          setMobileOpen(false);
          navigate('/work/1/plan');
        },
      },
      {
        label: 'โครงสร้าง',
        icon: NimbusIcons.globe,
        fx: 'wave',
        onClick: () => {
          setMobileOpen(false);
          navigate('/site-map');
        },
      },
      {
        label: 'โหมดหลังบ้าน',
        icon: BackendControlIcon,
        fx: 'pop',
        onClick: handleEnterBackendMode,
      },
    ],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [location.pathname]
  );

  const activeLiquidIndex = useMemo(() => {
    if (location.pathname === '/backend' || location.pathname === '/admin') return 4;
    if (location.pathname.startsWith('/work/')) return 2;
    if (location.pathname === '/site-map') return 3;
    return 0;
  }, [location.pathname]);

  const mobileNavItems = [
    {
      label: 'ศูนย์กลาง CRD WEB',
      icon: LayoutGrid,
      onClick: () => scrollToHomeSection('crd-top-hero'),
    },
    {
      label: 'Work (งาน WORK 1–9)',
      icon: Briefcase,
      onClick: () => scrollToHomeSection('crd-work-section'),
    },
    {
      label: 'Workspace ปฏิบัติงาน',
      icon: Blocks,
      onClick: () => scrollToHomeSection('crd-workspace-hub'),
    },
    {
      label: 'Work Plan (แผนงาน)',
      icon: BookOpen,
      onClick: () => {
        setMobileOpen(false);
        navigate('/work/1/plan');
      },
    },
    {
      label: 'โครงสร้างระบบ',
      icon: Map,
      onClick: () => {
        setMobileOpen(false);
        navigate('/site-map');
      },
    },
  ];

  return (
    <>
      <motion.header
        initial={{ y: -64 }}
        animate={{ y: 0 }}
        transition={{ duration: 0.35 }}
        className={`fixed top-0 left-0 right-0 z-40 transition-all duration-300 ${
          scrolled
            ? 'bg-white/88 dark:bg-slate-950/88 backdrop-blur-2xl shadow-[0_8px_30px_-12px_rgba(15,23,42,0.10)] border-b border-border/70'
            : 'bg-background/80 backdrop-blur-xl border-b border-border/40'
        }`}
      >
        <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8">
          <div className="flex items-center h-[68px] md:h-[76px] gap-2">
            {/* Horizontal Swipe-Scrollable Top Bar Track (Mobile Portrait & Narrow Screens) */}
            <div className="relative flex-1 min-w-0 flex items-center">
              <div
                className="flex items-center justify-start xl:justify-between gap-2.5 sm:gap-3 w-full overflow-x-auto overflow-y-hidden scrollbar-hide touch-pan-x py-1.5 pr-9 xl:pr-0"
                style={{ WebkitOverflowScrolling: 'touch' }}
                aria-label="แถบนำทางหลัก CRD WEB แบบเลื่อนแนวนอน"
              >
                {/* NateeLogo with Portal Switcher Dropdown */}
                <div className="shrink-0">
                  <NateeLogo
                    to="/"
                    size="sm"
                    showSubtitle={true}
                    showSwitcher={true}
                    interactive={true}
                  />
                </div>

                {/* Unified Liquid Glass Navbar (Includes seamlessly blended โหมดหลังบ้าน pill) */}
                <div className="shrink-0">
                  <LiquidNavbar
                    items={liquidItems}
                    active={activeLiquidIndex}
                    tone={isDarkTheme ? 'dark' : 'light'}
                    compact={false}
                    sound={false}
                  />
                </div>

                {/* Right Utility Glass Cluster */}
                <div className="flex items-center gap-1.5 p-1 rounded-full bg-white/55 dark:bg-slate-900/50 backdrop-blur-xl border border-white/70 dark:border-slate-700/60 shadow-[inset_0_1px_1px_rgba(255,255,255,0.75),0_8px_20px_-10px_rgba(15,23,42,0.22)] shrink-0">
                  <button
                    type="button"
                    onClick={() =>
                      dispatchCrdJob(CRD_JOB_ACTIONS.OPEN_AI_COPILOT, {
                        source: 'navbar',
                      })
                    }
                    className="h-9 px-3.5 rounded-full text-xs font-semibold text-indigo-600 dark:text-indigo-300 hover:bg-white/80 dark:hover:bg-slate-800/80 inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 transition-colors"
                  >
                    <Sparkles className="h-3.5 w-3.5 shrink-0" />
                    <span>Gemini AI</span>
                  </button>

                  <Button
                    variant="ghost"
                    size="icon"
                    className="rounded-full h-9 w-9 cursor-pointer shrink-0 hover:bg-white/80 dark:hover:bg-slate-800/80"
                    onClick={onSearchOpen}
                    title="ค้นหาใน CRD WEB"
                    aria-label="ค้นหา"
                  >
                    <Search className="h-4 w-4" />
                  </Button>

                  <div className="shrink-0">
                    <AnimatedThemeToggler className="bg-transparent hover:bg-white/80 dark:hover:bg-slate-800/80 border-0 shadow-none" />
                  </div>
                </div>
              </div>

              {/* Right-edge scroll hint on narrow viewports */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute right-0 top-0 bottom-0 w-9 bg-gradient-to-l from-background/95 via-background/60 to-transparent xl:hidden"
              />
            </div>

            {/* Pinned Mobile Menu Trigger */}
            <div className="shrink-0 flex items-center xl:hidden">
              <Button
                variant="outline"
                size="icon"
                className="rounded-full min-h-[44px] min-w-[44px] border-border/80 bg-card/90 hover:bg-muted shadow-xs cursor-pointer"
                onClick={() => setMobileOpen(true)}
                aria-label="เปิดเมนูหลัก"
              >
                <Menu className="h-5 w-5" />
              </Button>
            </div>
          </div>
        </div>
      </motion.header>

      {/* Mobile / Portrait Full-Screen Vertically Scrollable Menu Drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[60] h-[100dvh] w-full bg-background/96 backdrop-blur-2xl flex flex-col xl:hidden"
          >
            <div className="shrink-0 flex items-center justify-between px-4 py-3.5 border-b border-border/70 bg-card/85">
              <NateeLogo
                to="/"
                size="sm"
                showSubtitle={false}
                showSwitcher={false}
                interactive={false}
              />
              <Button
                variant="outline"
                size="icon"
                className="rounded-full min-h-[44px] min-w-[44px] border-border/80 bg-card cursor-pointer"
                onClick={() => setMobileOpen(false)}
                aria-label="ปิดเมนูหลัก"
              >
                <X className="h-5 w-5" />
              </Button>
            </div>

            <nav
              className="flex-1 min-h-0 overflow-y-auto overscroll-contain px-4 py-5 pb-[max(2.5rem,env(safe-area-inset-bottom))]"
              style={{ WebkitOverflowScrolling: 'touch' }}
              aria-label="เมนูหลักแนวตั้ง"
            >
              <div className="max-w-md mx-auto flex flex-col gap-2.5">
                {mobileNavItems.map((item) => {
                  const Icon = item.icon;
                  return (
                    <button
                      key={item.label}
                      type="button"
                      onClick={item.onClick}
                      className="bento-card w-full min-h-[52px] px-4 py-3 text-base font-semibold text-foreground flex items-center justify-between cursor-pointer"
                    >
                      <span className="inline-flex items-center gap-2.5">
                        <Icon className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
                        <span>{item.label}</span>
                      </span>
                      <span className="text-xs text-muted-foreground">→</span>
                    </button>
                  );
                })}

                <button
                  type="button"
                  onClick={handleEnterBackendMode}
                  className={`bento-card w-full min-h-[52px] px-4 py-3 text-base font-semibold flex items-center justify-between cursor-pointer transition-all ${
                    isBackendMode
                      ? 'border-indigo-500/70 bg-indigo-500/10 text-indigo-700 dark:text-indigo-300'
                      : 'text-foreground'
                  }`}
                >
                  <span className="inline-flex items-center gap-2.5">
                    <ServerCog className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
                    <span>โหมดหลังบ้าน (Gateway / Script / Pipeline)</span>
                  </span>
                  <span className="text-xs text-muted-foreground">
                    {isBackendMode ? 'กำลังใช้งาน' : '→'}
                  </span>
                </button>

                <div className="my-2 border-t border-border/70" />

                <button
                  type="button"
                  onClick={() => {
                    setMobileOpen(false);
                    reopenIntroPortal('tilted-grid');
                  }}
                  className="bento-pill-btn w-full min-h-[50px] px-4 text-sm font-semibold text-foreground inline-flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Compass className="h-4 w-4 text-cyan-500" />
                  <span>เปิดหน้า Intro 3D ก่อนเข้าแอพ</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setMobileOpen(false);
                    dispatchCrdJob(CRD_JOB_ACTIONS.OPEN_AI_COPILOT, {
                      source: 'navbar-mobile',
                    });
                  }}
                  className="bento-pill-primary w-full min-h-[50px] px-4 text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Sparkles className="h-4 w-4" />
                  <span>เปิด Gemini AI Copilot</span>
                </button>

                <Link
                  to="/about"
                  onClick={() => setMobileOpen(false)}
                  className="bento-pill-btn w-full min-h-[48px] px-4 text-sm font-medium text-muted-foreground inline-flex items-center justify-center"
                >
                  เกี่ยวกับระบบ CRD WEB
                </Link>
              </div>
            </nav>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
