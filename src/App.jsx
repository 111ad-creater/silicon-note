import React, { useState, useEffect, useCallback } from 'react';
import { PanelLeftOpen } from 'lucide-react';
import Navbar from './components/Navbar';
import FieldGuideSidebar from './components/fieldguide/FieldGuideSidebar';
import HomePage from './pages/HomePage';
import DocsPage from './pages/DocsPage';
import LabPage from './pages/LabPage';
import BenchmarksPage from './pages/BenchmarksPage';
import GlossaryPage from './pages/GlossaryPage';
import ResourcesPage from './pages/ResourcesPage';
import CampusPage from './pages/CampusPage';
import AiRadarPage from './pages/AiRadarPage';
import PortfolioView from './components/PortfolioView';
import SpotlightSearch from './components/SpotlightSearch';
import FormulaQuickRefModal from './components/FormulaQuickRefModal';
import WrongQuestionsModal from './components/WrongQuestionsModal';
import CodeVerifyQueueModal from './components/CodeVerifyQueueModal';
import DataBackupModal from './components/DataBackupModal';
import OwnerAuthModal from './components/OwnerAuthModal';
import { OwnerModeProvider, useOwnerMode } from './context/OwnerModeContext';
import { CLOUD_HYDRATED_EVENT, notifySyncedStorageChanged } from './utils/ownerSync';
import {
  getCodeVerifyCounts,
  CODE_VERIFY_UPDATED_EVENT,
} from './utils/codeVerifyQueue';
import { CURRICULUM_STAGES } from './data/curriculum';
import { loadWrongBook, recordDailyActivity } from './utils/activityStore';
import { getTrackEntryLesson, DEPTH_FILTERS } from './utils/depth';
import { normalizeSafeUrl } from './utils/resourcesStorage';
import {
  normalizeLabId,
  parseInitialRouteFromUrl,
  syncLabUrl,
} from './data/labCatalog';

const STORAGE_THEME_KEY = 'silicon-note-theme';
const STORAGE_PROGRESS_KEY = 'silicon-note-completed-lessons-v4';
const LEGACY_STORAGE_PROGRESS_KEY = 'silicon-note-completed-lessons-v3';
const LEGACY_V3_ALL_COUNT = 51;
const TOTAL_LESSON_COUNT = CURRICULUM_STAGES.reduce((acc, s) => acc + s.lessons.length, 0);

function AppContent() {
  const { isOwner, requireOwnerAction } = useOwnerMode();
  const [initialRoute] = useState(() => parseInitialRouteFromUrl());
  const [activePage, setActivePage] = useState(initialRoute.page || 'home');
  const [activeLessonId, setActiveLessonId] = useState(initialRoute.lessonId || '0.1');
  const [activeDepthFilter, setActiveDepthFilter] = useState(() => {
    try {
      const d = new URLSearchParams(window.location.search).get('depth');
      return DEPTH_FILTERS.includes(d) ? d : 'all';
    } catch {
      return 'all';
    }
  });
  const [activeLab, setActiveLab] = useState(initialRoute.activeLab || 'lab1');
  const [labPreset, setLabPreset] = useState(initialRoute.preset || null);
  const [labPresetNonce, setLabPresetNonce] = useState(initialRoute.preset ? 1 : 0);

  const [portfolioMode, setPortfolioMode] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [quickRefOpen, setQuickRefOpen] = useState(false);
  const [wrongBookOpen, setWrongBookOpen] = useState(false);
  const [verifyQueueOpen, setVerifyQueueOpen] = useState(false);
  const [backupOpen, setBackupOpen] = useState(false);
  const [wrongCount, setWrongCount] = useState(() => loadWrongBook().length);
  const [verifyQueuedCount, setVerifyQueuedCount] = useState(() => getCodeVerifyCounts().queued);
  const [benchmarksInitTab, setBenchmarksInitTab] = useState(null);
  const [benchmarksTabNonce, setBenchmarksTabNonce] = useState(0);
  const [focusedResourceId, setFocusedResourceId] = useState(null);
  const [docsLensReq, setDocsLensReq] = useState(null);
  const [activeHomeAnchor, setActiveHomeAnchor] = useState('fg-top');
  const [fgSidebarCollapsed, setFgSidebarCollapsed] = useState(() => {
    try {
      return localStorage.getItem('silicon-note-fg-sidebar-collapsed-v1') === '1';
    } catch {
      return false;
    }
  });
  const [fgMobileOpen, setFgMobileOpen] = useState(false);

  const [isDark, setIsDark] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_THEME_KEY);
      return saved ? saved === 'dark' : true;
    } catch {
      return true;
    }
  });

  const [completedLessons, setCompletedLessons] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_PROGRESS_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      }
      const legacy = localStorage.getItem(LEGACY_STORAGE_PROGRESS_KEY);
      if (legacy) {
        const parsedLegacy = JSON.parse(legacy);
        if (
          Array.isArray(parsedLegacy) &&
          parsedLegacy.length > 0 &&
          parsedLegacy.length < LEGACY_V3_ALL_COUNT &&
          parsedLegacy.length < TOTAL_LESSON_COUNT
        ) {
          return parsedLegacy;
        }
      }
      return [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    const root = document.documentElement;
    if (isDark) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      localStorage.setItem(STORAGE_THEME_KEY, isDark ? 'dark' : 'light');
    } catch {
      // ignore storage errors
    }
  }, [isDark]);

  useEffect(() => {
    const onCloudHydrated = () => {
      try {
        const saved = localStorage.getItem(STORAGE_PROGRESS_KEY);
        if (saved) {
          const parsed = JSON.parse(saved);
          if (Array.isArray(parsed)) setCompletedLessons(parsed);
        }
      } catch {
        // ignore
      }
      setWrongCount(loadWrongBook().length);
      setVerifyQueuedCount(getCodeVerifyCounts().queued);
    };
    window.addEventListener(CLOUD_HYDRATED_EVENT, onCloudHydrated);
    return () => window.removeEventListener(CLOUD_HYDRATED_EVENT, onCloudHydrated);
  }, []);

  useEffect(() => {
    syncLabUrl(activePage, activeLab, labPreset);
  }, [activePage, activeLab, labPreset]);

  useEffect(() => {
    const refreshWrong = () => setWrongCount(loadWrongBook().length);
    const refreshVerify = () => setVerifyQueuedCount(getCodeVerifyCounts().queued);
    window.addEventListener('silicon-note-wrongbook-updated', refreshWrong);
    window.addEventListener(CODE_VERIFY_UPDATED_EVENT, refreshVerify);

    const onKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen((v) => !v);
      } else if (
        e.key === '?' &&
        e.shiftKey &&
        !['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName || '')
      ) {
        e.preventDefault();
        setQuickRefOpen((v) => !v);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('silicon-note-wrongbook-updated', refreshWrong);
      window.removeEventListener(CODE_VERIFY_UPDATED_EVENT, refreshVerify);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, []);

  const handleToggleFgSidebar = useCallback(() => {
    setFgSidebarCollapsed((prev) => {
      const next = !prev;
      try {
        localStorage.setItem('silicon-note-fg-sidebar-collapsed-v1', next ? '1' : '0');
      } catch {
        // ignore storage errors
      }
      return next;
    });
  }, []);

  const handleNavigate = (pageId) => {
    setPortfolioMode(false);
    setFgMobileOpen(false);
    if (pageId === 'home') {
      setActiveHomeAnchor('fg-top');
    }
    if (pageId !== 'resources') {
      setFocusedResourceId(null);
    }
    setActivePage(pageId);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleJumpHomeSection = useCallback(
    (anchorId = 'fg-top') => {
      setPortfolioMode(false);
      setFgMobileOpen(false);
      setActiveHomeAnchor(anchorId);
      const scrollToTarget = () => {
        if (anchorId === 'fg-top') {
          window.scrollTo({ top: 0, behavior: 'smooth' });
          return;
        }
        const el = document.getElementById(anchorId);
        if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      };
      if (activePage !== 'home') {
        setActivePage('home');
        setTimeout(scrollToTarget, 80);
      } else {
        scrollToTarget();
      }
    },
    [activePage]
  );

  const handleOpenLab = useCallback((labId = 'lab1', preset = null) => {
    setPortfolioMode(false);
    const targetLab = typeof labId === 'string' ? normalizeLabId(labId) : 'lab1';
    setActiveLab(targetLab);
    setLabPreset(preset && typeof preset === 'object' ? preset : null);
    setLabPresetNonce((n) => n + 1);
    setActivePage('lab');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleSendToChipLadder = useCallback(
    (modelConfigPayload) => {
      handleOpenLab('lab10', modelConfigPayload);
    },
    [handleOpenLab]
  );

  const handleSpotlightSelect = useCallback(
    (payload) => {
      if (!payload) return;
      if (payload.externalUrl && payload.openExternal) {
        const safe = normalizeSafeUrl(payload.externalUrl);
        if (safe.ok) {
          window.open(safe.url, '_blank', 'noopener,noreferrer');
        }
        return;
      }
      setPortfolioMode(false);
      if (payload.page === 'docs' && payload.lessonId) {
        setActiveDepthFilter('all');
        setActiveLessonId(payload.lessonId);
        if (payload.readingLens) {
          try {
            localStorage.setItem('silicon-note-reading-lens-v1', payload.readingLens);
          } catch {
            // ignore storage errors
          }
          setDocsLensReq({ lens: payload.readingLens, nonce: Date.now() });
        }
        setActivePage('docs');
      } else if (payload.page === 'lab' && payload.labId) {
        handleOpenLab(payload.labId, payload.preset || null);
        return;
      } else if (payload.page === 'benchmarks') {
        if (payload.tab) {
          setBenchmarksInitTab(payload.tab);
          setBenchmarksTabNonce((n) => n + 1);
        }
        setActivePage('benchmarks');
      } else if (payload.page === 'resources') {
        setFocusedResourceId(payload.resourceId || null);
        setActivePage('resources');
      } else if (payload.page) {
        setFocusedResourceId(null);
        setActivePage(payload.page);
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [handleOpenLab]
  );

  const handleSelectLabTab = useCallback((labId) => {
    setActiveLab(normalizeLabId(labId));
    setLabPreset(null);
  }, []);

  const handleOpenDepth = useCallback(
    (depthId = 'all', preferredLessonId = null, options = null) => {
      const safeDepth = DEPTH_FILTERS.includes(depthId) ? depthId : 'all';
      const keepAll = Boolean(options?.keepAllFilter);
      setPortfolioMode(false);
      setActiveDepthFilter(keepAll ? 'all' : safeDepth);
      const targetId =
        preferredLessonId ||
        (safeDepth === 'all' ? '0.1' : getTrackEntryLesson(safeDepth, completedLessons));
      setActiveLessonId(targetId);
      setActivePage('docs');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [completedLessons]
  );

  const handleStartLessonOne = () => {
    setActiveDepthFilter('all');
    setActiveLessonId('0.1');
    setActivePage('docs');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenStage = (stage, preferredLessonId) => {
    setActiveDepthFilter('all');
    if (preferredLessonId) {
      setActiveLessonId(preferredLessonId);
    } else if (stage.lessons && stage.lessons.length > 0) {
      setActiveLessonId(stage.lessons[0].id);
    }
    setActivePage('docs');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenLesson = useCallback((lessonId, options = null) => {
    setFgMobileOpen(false);
    setActiveDepthFilter('all');
    setActiveLessonId(lessonId);
    if (options?.readingLens) {
      try {
        localStorage.setItem('silicon-note-reading-lens-v1', options.readingLens);
      } catch {
        // ignore storage errors
      }
      setDocsLensReq({ lens: options.readingLens, nonce: Date.now() });
    }
    setActivePage('docs');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleToggleComplete = (lessonId) => {
    if (!requireOwnerAction('修改课程掌握进度')) return;
    setCompletedLessons((prev) => {
      const adding = !prev.includes(lessonId);
      const next = adding ? [...prev, lessonId] : prev.filter((id) => id !== lessonId);
      try {
        localStorage.setItem(STORAGE_PROGRESS_KEY, JSON.stringify(next));
      } catch {
        // ignore storage errors
      }
      if (adding) recordDailyActivity(2);
      notifySyncedStorageChanged();
      return next;
    });
  };

  const showFieldGuideSidebar = !portfolioMode && activePage !== 'docs';

  const activeContent = portfolioMode ? (
    <PortfolioView
      completedLessons={completedLessons}
      onOpenLab={(labId) => handleOpenLab(labId)}
      onNavigate={handleNavigate}
      onExitPortfolio={() => setPortfolioMode(false)}
      onOpenDepth={handleOpenDepth}
    />
  ) : (
    <>
      {activePage === 'home' && (
        <HomePage
          completedLessons={completedLessons}
          onStartLessonOne={handleStartLessonOne}
          onOpenStage={handleOpenStage}
          onOpenLesson={handleOpenLesson}
          onOpenDepth={handleOpenDepth}
          onOpenLab={handleOpenLab}
          onNavigate={handleNavigate}
        />
      )}

      {activePage === 'docs' && (
        <DocsPage
          activeLessonId={activeLessonId}
          onSelectLesson={setActiveLessonId}
          completedLessons={completedLessons}
          onToggleComplete={handleToggleComplete}
          onNavigateLab={handleOpenLab}
          activeDepthFilter={activeDepthFilter}
          onChangeDepthFilter={setActiveDepthFilter}
          requestedLens={docsLensReq}
        />
      )}

      {activePage === 'lab' && (
        <LabPage
          activeLab={activeLab}
          onSelectLab={handleSelectLabTab}
          preset={labPreset}
          presetNonce={labPresetNonce}
          onOpenLesson={handleOpenLesson}
          onOpenLab={handleOpenLab}
        />
      )}

      {activePage === 'benchmarks' && (
        <BenchmarksPage
          onOpenLesson={handleOpenLesson}
          requestedTab={benchmarksInitTab}
          requestedTabNonce={benchmarksTabNonce}
        />
      )}

      {activePage === 'glossary' && <GlossaryPage />}

      {activePage === 'resources' && (
        <ResourcesPage
          onOpenLesson={handleOpenLesson}
          onOpenDepth={handleOpenDepth}
          focusedResourceId={focusedResourceId}
          onClearFocus={() => setFocusedResourceId(null)}
        />
      )}

      {activePage === 'radar' && (
        <AiRadarPage onSendToChipLadder={handleSendToChipLadder} />
      )}

      {activePage === 'campus' && <CampusPage />}
    </>
  );

  return (
    <div className="min-h-screen flex flex-col relative">
      <div className="sn-backdrop" aria-hidden="true" />
      <Navbar
        activePage={activePage}
        onNavigate={handleNavigate}
        isDark={isDark}
        onToggleTheme={() => setIsDark((d) => !d)}
        portfolioMode={portfolioMode}
        onTogglePortfolio={setPortfolioMode}
        onOpenSearch={() => setSearchOpen(true)}
        onOpenQuickRef={() => setQuickRefOpen(true)}
        onOpenWrongBook={() => setWrongBookOpen(true)}
        wrongCount={wrongCount}
        onOpenVerifyQueue={() => setVerifyQueueOpen(true)}
        verifyQueueCount={verifyQueuedCount}
        onOpenBackup={() => setBackupOpen(true)}
      />

      <main
        className={`flex-1 w-full mx-auto px-5 sm:px-6 ${
          showFieldGuideSidebar ? 'max-w-[1400px]' : 'max-w-[1160px]'
        }`}
      >
        {showFieldGuideSidebar ? (
          <div className="flex items-start gap-6 xl:gap-7">
            <FieldGuideSidebar
              activePage={activePage}
              activeAnchor={activeHomeAnchor}
              completedLessons={completedLessons}
              verifyQueuedCount={verifyQueuedCount}
              collapsed={fgSidebarCollapsed}
              onToggleCollapse={handleToggleFgSidebar}
              onNavigate={handleNavigate}
              onJumpHomeSection={handleJumpHomeSection}
              onOpenLesson={handleOpenLesson}
              onOpenVerifyQueue={() => {
                setFgMobileOpen(false);
                setVerifyQueueOpen(true);
              }}
              mobileOpen={fgMobileOpen}
              onCloseMobile={() => setFgMobileOpen(false)}
            />
            <div className="flex-1 min-w-0">
              <div className="lg:hidden pt-3 pb-1 print:hidden">
                <button
                  type="button"
                  onClick={() => setFgMobileOpen(true)}
                  className="inline-flex items-center gap-2 h-8 px-3 rounded-full border border-line bg-surface/90 text-xs font-medium text-fg hover:bg-surface-2 hover:border-line-strong transition-all shadow-sm active:scale-[0.98]"
                >
                  <PanelLeftOpen className="w-3.5 h-3.5 text-fg-subtle" />
                  <span>全站目录（认识 → 理论 → 实践）</span>
                </button>
              </div>
              {activeContent}
            </div>
          </div>
        ) : (
          activeContent
        )}
      </main>

      <SpotlightSearch
        isOpen={searchOpen}
        onClose={() => setSearchOpen(false)}
        onSelectResult={handleSpotlightSelect}
      />
      <FormulaQuickRefModal
        isOpen={quickRefOpen}
        onClose={() => setQuickRefOpen(false)}
      />
      <WrongQuestionsModal
        isOpen={wrongBookOpen}
        onClose={() => setWrongBookOpen(false)}
      />
      <CodeVerifyQueueModal
        isOpen={verifyQueueOpen}
        onClose={() => setVerifyQueueOpen(false)}
        onJumpToLesson={(lessonId) => handleOpenLesson(lessonId)}
      />
      <DataBackupModal
        isOpen={backupOpen}
        onClose={() => setBackupOpen(false)}
      />
      <OwnerAuthModal />

      <footer className="print:hidden border-t border-line bg-surface/60 py-6 mt-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-fg-subtle">
          <div className="flex items-center gap-2 font-mono">
            <span className="w-2 h-2 rounded-full bg-emerald-500 dark:bg-emerald-400" />
            <span>SiliconNote · AI 芯片与系统直觉图鉴</span>
          </div>
          <div className="font-mono text-[11px]">
            用算账直觉看懂 GPU/TPU 架构、Roofline 与大模型推理瓶颈
          </div>
        </div>
      </footer>
    </div>
  );
}

export default function App() {
  return (
    <OwnerModeProvider>
      <AppContent />
    </OwnerModeProvider>
  );
}
