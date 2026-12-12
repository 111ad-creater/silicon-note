import React, { useState, useEffect, useRef } from 'react';
import {
  Cpu,
  Sun,
  Moon,
  Menu,
  X,
  Home,
  BookOpen,
  FlaskConical,
  Activity,
  BookMarked,
  Bookmark,
  GraduationCap,
  Radio,
  Search,
  Calculator,
  BookX,
  Database,
  Briefcase,
  ChevronDown,
  Lock,
  Unlock,
  Terminal,
} from 'lucide-react';
import { useOwnerMode } from '../context/OwnerModeContext';

const HOME_ITEM = { id: 'home', label: '总览 · Field Guide', icon: Home };

const PRIMARY_ITEMS = [
  { id: 'docs', label: '学习路线', icon: BookOpen, group: 'learn' },
  { id: 'lab', label: '交互实验室', icon: FlaskConical, group: 'learn' },
  { id: 'benchmarks', label: '实战训练营', icon: Activity, group: 'learn' },
  { id: 'glossary', label: '术语词典', icon: BookMarked, group: 'ref' },
  { id: 'resources', label: '好站笔记', icon: Bookmark, group: 'ref' },
];

const OVERFLOW_ITEMS = [
  { id: 'radar', label: 'AI 雷达', icon: Radio, hint: '前沿动态' },
  { id: 'campus', label: '校内课程', icon: GraduationCap, hint: '806 / 模拟 CMOS' },
];

const MOBILE_GROUPS = [
  ['KNOWLEDGE BASE · 知识底座', [
    { id: 'docs', label: '学习路线 (69课)', icon: BookOpen },
    { id: 'glossary', label: '术语词典', icon: BookMarked },
    { id: 'radar', label: 'AI 雷达', icon: Radio },
    { id: 'campus', label: '校内课程', icon: GraduationCap },
  ]],
  ['BUILD & SHIP · 实战与交付', [
    { id: 'lab', label: '交互实验室', icon: FlaskConical },
    { id: 'benchmarks', label: '实战训练营', icon: Activity },
    { id: 'resources', label: '好站与开源库', icon: Bookmark },
  ]],
];

function MoreMenu({ items, activePage, onNavigate, onOpenBackup }) {
  const [open, setOpen] = useState(false);
  const menuRef = useRef(null);

  const activeOverflow = items.find((it) => it.id === activePage) || null;

  useEffect(() => {
    if (!open) return undefined;
    const onPointerDown = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', onPointerDown);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  return (
    <div ref={menuRef} className="relative h-14 flex items-center">
      <button
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className={`h-8 inline-flex items-center gap-1 px-3 rounded-full text-[13px] font-medium transition-all duration-200 whitespace-nowrap active:scale-[0.97] ${
          activeOverflow || open
            ? 'bg-surface-2 text-fg font-semibold'
            : 'text-fg-muted hover:text-fg hover:bg-surface-2/60'
        }`}
      >
        <span>{activeOverflow ? activeOverflow.label : '更多'}</span>
        <ChevronDown
          className={`w-3.5 h-3.5 text-fg-subtle transition-transform duration-200 ${
            open ? 'rotate-180' : ''
          }`}
        />
      </button>

      {open && (
        <div
          role="menu"
          className="absolute left-0 top-[calc(100%-4px)] z-[55] w-60 sn-menu"
        >
          <div className="sn-menu-label">知识底座 · 扩展</div>
          {items.map((it) => {
            const Icon = it.icon;
            const selected = activePage === it.id;
            return (
              <button
                key={it.id}
                type="button"
                role="menuitem"
                onClick={() => {
                  setOpen(false);
                  onNavigate(it.id);
                }}
                className={`sn-menu-item ${
                  selected ? 'bg-accent/10 text-accent-fg font-semibold' : ''
                }`}
              >
                <Icon
                  className={`w-4 h-4 ${
                    selected ? 'text-accent-fg' : 'text-fg-subtle'
                  }`}
                />
                <span className="flex-1 text-left text-fg">{it.label}</span>
                <span className="text-[11px] font-mono text-fg-subtle">
                  {it.hint}
                </span>
              </button>
            );
          })}

          <div className="my-1 h-px bg-line-soft" />
          <div className="sn-menu-label">数据与交付</div>
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              setOpen(false);
              onOpenBackup?.();
            }}
            className="sn-menu-item"
          >
            <Database className="w-4 h-4 text-fg-subtle" />
            <span className="flex-1 text-left text-fg">备份与恢复 (JSON)</span>
          </button>
        </div>
      )}
    </div>
  );
}

function MobileNavTile({ item, active, onClick, wide = false }) {
  const Icon = item.icon;
  return (
    <button
      type="button"
      onClick={onClick}
      className={`${wide ? 'h-11' : 'h-11'} w-full flex items-center gap-2.5 px-3 rounded-lg text-[13.5px] transition-colors ${
        active
          ? 'bg-accent/10 text-accent-fg font-semibold ring-1 ring-inset ring-accent/25'
          : 'text-fg-muted hover:bg-surface-2 hover:text-fg'
      }`}
    >
      <Icon className="w-4 h-4 shrink-0" />
      <span className="truncate">{item.label}</span>
    </button>
  );
}

export default function Navbar({
  activePage,
  onNavigate,
  isDark,
  onToggleTheme,
  portfolioMode,
  onTogglePortfolio,
  onOpenSearch,
  onOpenQuickRef,
  onOpenWrongBook,
  wrongCount = 0,
  onOpenVerifyQueue,
  verifyQueueCount = 0,
  onOpenBackup,
}) {
  const { isOwner, syncStatus, setAuthModalOpen } = useOwnerMode();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const handleNav = (pageId) => {
    if (portfolioMode && onTogglePortfolio) {
      onTogglePortfolio(false);
    }
    onNavigate(pageId);
    setMobileMenuOpen(false);
  };

  return (
    <header
      className={`print:hidden sticky top-0 z-50 sn-glass-bar ${
        scrolled || mobileMenuOpen ? 'sn-nav-scrolled' : 'sn-nav-flush'
      }`}
    >
      <div className="max-w-[1160px] mx-auto px-5 sm:px-6 h-[54px] flex items-center">
        {/* Z1: Brand (Apple monochrome emblem) */}
        <button
          type="button"
          onClick={() => handleNav('home')}
          className="flex items-center gap-2.5 group text-left shrink-0 rounded-full active:scale-[0.98] transition-transform"
        >
          <div className="w-7 h-7 rounded-lg bg-fg text-canvas flex items-center justify-center shadow-sm group-hover:scale-[1.04] transition-transform duration-200">
            <Cpu className="w-3.5 h-3.5" />
          </div>
          <span className="font-semibold tracking-[-0.02em] text-fg text-[15px]">
            SiliconNote
          </span>
        </button>

        {/* Z2: Primary Rail (Apple translucent pill navigation) */}
        {!portfolioMode && (
          <nav
            aria-label="主导航"
            className="hidden lg:flex items-center gap-0.5 h-14 ml-6 xl:ml-8"
          >
            {PRIMARY_ITEMS.map((item, idx) => {
              const isActive = activePage === item.id;
              return (
                <React.Fragment key={item.id}>
                  {idx === 3 && (
                    <span
                      aria-hidden="true"
                      className="mx-2 h-3.5 w-px bg-line"
                    />
                  )}
                  <button
                    type="button"
                    onClick={() => handleNav(item.id)}
                    aria-current={isActive ? 'page' : undefined}
                    className={`h-8 inline-flex items-center px-3 rounded-full text-[13px] font-medium transition-all duration-200 whitespace-nowrap active:scale-[0.97] ${
                      isActive
                        ? 'bg-surface-2 text-fg font-semibold'
                        : 'text-fg-muted hover:text-fg hover:bg-surface-2/60'
                    }`}
                  >
                    <span>{item.label}</span>
                  </button>
                </React.Fragment>
              );
            })}

            <span aria-hidden="true" className="mx-2 h-3.5 w-px bg-line" />
            <MoreMenu
              items={OVERFLOW_ITEMS}
              activePage={activePage}
              onNavigate={handleNav}
              onOpenBackup={onOpenBackup}
            />
          </nav>
        )}

        {/* Z3: Utilities (monochrome cluster + Apple Spotlight pill trigger + Portfolio pill) */}
        <div className="ml-auto flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={onOpenSearch}
            title="全局搜索 (Ctrl+K)"
            className="inline-flex items-center justify-center xl:justify-between gap-2 h-8 w-8 xl:w-52 xl:px-3 rounded-full border border-line/75 bg-surface-2/70 text-xs text-fg-muted hover:border-line-strong hover:bg-surface-2 hover:text-fg transition-all active:scale-[0.98]"
          >
            <span className="inline-flex items-center gap-1.5 min-w-0">
              <Search className="w-3.5 h-3.5 shrink-0" />
              <span className="hidden xl:inline truncate">搜索课程、术语、好站…</span>
            </span>
            <kbd className="sn-kbd hidden xl:inline-flex shrink-0">Ctrl K</kbd>
          </button>

          <div className="flex items-center gap-0.5">
            <button
              type="button"
              onClick={onOpenQuickRef}
              title="一屏公式速查 & Nsight 波形 (Shift+?)"
              aria-label="一屏公式速查"
              className="sn-icon-btn hidden sm:inline-flex"
            >
              <Calculator className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={onOpenWrongBook}
              title="智能错题本"
              aria-label="智能错题本"
              className="sn-icon-btn"
            >
              <BookX className="w-4 h-4" />
              {wrongCount > 0 && (
                <span className="absolute -top-0.5 -right-0.5 min-w-[15px] h-[15px] px-1 rounded-full bg-warn text-slate-950 font-mono text-[10px] font-bold grid place-items-center ring-2 ring-canvas">
                  {wrongCount}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={onOpenVerifyQueue}
              title="统一上机验证台（iPad 标记待跑 → 电脑集中验证）"
              aria-label="统一上机验证台"
              className="sn-icon-btn"
            >
              <Terminal className="w-4 h-4" />
              {verifyQueueCount > 0 && (
                <span className="absolute -top-0.5 -right-0.5 min-w-[15px] h-[15px] px-1 rounded-full bg-accent text-white font-mono text-[10px] font-bold grid place-items-center ring-2 ring-canvas">
                  {verifyQueueCount}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={onToggleTheme}
              aria-label="切换深浅色主题"
              title={isDark ? '切换到浅色模式' : '切换到深色模式'}
              className="sn-icon-btn"
            >
              {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
          </div>

          <span
            aria-hidden="true"
            className="hidden sm:block w-px h-4 bg-line mx-1"
          />

          <button
            type="button"
            onClick={() => onTogglePortfolio && onTogglePortfolio(!portfolioMode)}
            title="切换作品集总览模式"
            className={`hidden sm:inline-flex items-center gap-1.5 h-8 px-3 rounded-full text-xs font-medium border transition-all active:scale-[0.97] ${
              portfolioMode
                ? 'bg-ok/15 border-ok/40 text-ok-fg'
                : 'border-line/75 bg-surface text-fg-muted hover:text-fg hover:border-line-strong'
            }`}
          >
            <Briefcase className="w-3.5 h-3.5" />
            <span className="hidden xl:inline">
              {portfolioMode ? '退出总览' : '作品集'}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setAuthModalOpen(true)}
            title={
              isOwner
                ? '当前为站长编辑模式（点击管理同步或锁定）'
                : '当前为访客只读模式（点击输入密码切换编辑模式）'
            }
            className={`inline-flex items-center gap-1.5 h-8 px-2.5 sm:px-3 rounded-full text-xs font-medium border transition-all active:scale-[0.97] ${
              isOwner
                ? 'bg-ok/15 border-ok/40 text-ok-fg'
                : 'border-line/75 bg-surface text-fg-muted hover:text-fg hover:border-line-strong'
            }`}
          >
            {isOwner ? (
              <Unlock className="w-3.5 h-3.5 shrink-0" />
            ) : (
              <Lock className="w-3.5 h-3.5 shrink-0" />
            )}
            <span className="hidden sm:inline">{isOwner ? '站长' : '只读'}</span>
            {isOwner && (
              <span
                className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                  syncStatus === 'syncing'
                    ? 'bg-accent animate-pulse'
                    : syncStatus === 'error'
                    ? 'bg-danger'
                    : 'bg-ok'
                }`}
              />
            )}
          </button>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            aria-label="打开菜单"
            aria-expanded={mobileMenuOpen}
            className="lg:hidden sn-icon-btn"
          >
            {mobileMenuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="lg:hidden border-t border-line/70 sn-glass-modal max-h-[calc(100vh-3.5rem)] overflow-y-auto px-4 pt-3 pb-4 space-y-4 animate-fade-in-up">
          <div className="space-y-1.5">
            <div className="sn-eyebrow text-fg-subtle px-1">START HERE · 起点</div>
            <MobileNavTile
              item={HOME_ITEM}
              wide
              active={!portfolioMode && activePage === 'home'}
              onClick={() => handleNav('home')}
            />
          </div>

          {MOBILE_GROUPS.map(([title, list]) => (
            <div key={title} className="space-y-1.5">
              <div className="sn-eyebrow text-fg-subtle px-1">{title}</div>
              <div className="grid grid-cols-2 gap-1.5">
                {list.map((item) => (
                  <MobileNavTile
                    key={item.id}
                    item={item}
                    active={!portfolioMode && activePage === item.id}
                    onClick={() => handleNav(item.id)}
                  />
                ))}
              </div>
            </div>
          ))}

          <div className="pt-3 border-t border-line-soft grid grid-cols-2 gap-1.5">
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                onOpenQuickRef?.();
              }}
              className="h-10 rounded-lg border border-line-soft bg-well text-[12px] text-fg-muted hover:text-fg transition-colors"
            >
              公式速查
            </button>
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                onOpenVerifyQueue?.();
              }}
              className="h-10 rounded-lg border border-line-soft bg-well text-[12px] text-fg-muted hover:text-fg transition-colors inline-flex items-center justify-center gap-1.5"
            >
              <span>上机清单</span>
              {verifyQueueCount > 0 && (
                <span className="min-w-[16px] h-[16px] px-1 rounded-full bg-accent text-white font-mono text-[10px] font-bold inline-grid place-items-center">
                  {verifyQueueCount}
                </span>
              )}
            </button>
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                onOpenBackup?.();
              }}
              className="h-10 rounded-lg border border-line-soft bg-well text-[12px] text-fg-muted hover:text-fg transition-colors"
            >
              备份恢复
            </button>
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                onTogglePortfolio?.(!portfolioMode);
              }}
              className={`h-10 rounded-lg border text-[12px] transition-colors ${
                portfolioMode
                  ? 'border-ok/40 bg-ok/15 text-ok-fg font-semibold'
                  : 'border-line-soft bg-well text-fg-muted hover:text-fg'
              }`}
            >
              {portfolioMode ? '退出总览' : '作品集'}
            </button>
          </div>
        </div>
      )}
    </header>
  );
}
