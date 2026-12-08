import React, { useState, useEffect, useCallback } from 'react';
import Navbar from './components/Navbar';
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
import DataBackupModal from './components/DataBackupModal';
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

export default function App() {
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
  const [backupOpen, setBackupOpen] = useState(false);
  const [wrongCount, setWrongCount] = useState(() => loadWrongBook().length);
  const [benchmarksInitTab, setBenchmarksInitTab] = useState(null);
  const [benchmarksTabNonce, setBenchmarksTabNonce] = useState(0);
  const [focusedResourceId, setFocusedResourceId] = useState(null);
  const [docsLensReq, setDocsLensReq] = useState(null);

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
    try {
      localStorage.setItem(STORAGE_PROGRESS_KEY, JSON.stringify(completedLessons));
    } catch {
      // ignore storage errors
    }
  }, [completedLessons]);

  useEffect(() => {
    syncLabUrl(activePage, activeLab, labPreset);
  }, [activePage, activeLab, labPreset]);

  useEffect(() => {
    const refreshWrong = () => setWrongCount(loadWrongBook().length);
    window.addEventListener('silicon-note-wrongbook-updated', refreshWrong);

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
      window.removeEventListener('keydown', onKeyDown);
    };
  }, []);

  const handleNavigate = (pageId) => {
    setPortfolioMode(false);
    if (pageId !== 'resources') {
      setFocusedResourceId(null);
    }
    setActivePage(pageId);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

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
    setCompletedLessons((prev) => {
      const adding = !prev.includes(lessonId);
      if (adding) recordDailyActivity(2);
      return adding ? [...prev, lessonId] : prev.filter((id) => id !== lessonId);
    });
  };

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
        onOpenBackup={() => setBackupOpen(true)}
      />

      <main className="flex-1 max-w-[1160px] w-full mx-auto px-5 sm:px-6">
        {portfolioMode ? (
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
      <DataBackupModal
        isOpen={backupOpen}
        onClose={() => setBackupOpen(false)}
      />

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
