import React, { useState, useEffect } from 'react';
import {
  Copy,
  Check,
  ChevronDown,
  ChevronRight,
  Terminal,
  FileCode2,
  BookOpen,
  Cpu,
  ListOrdered,
  Sparkles,
  Target,
  BookmarkPlus,
  Clock,
  CheckCircle2,
  Eye,
} from 'lucide-react';

/**
 * Copy text to clipboard with fallback for non-secure / legacy browser contexts.
 */
export async function copyTextToClipboard(text) {
  if (!text) return false;
  try {
    if (navigator?.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // fallback below
  }
  try {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    textarea.style.pointerEvents = 'none';
    document.body.appendChild(textarea);
    textarea.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}

const PY_KEYWORDS = new Set([
  'def',
  'return',
  'if',
  'elif',
  'else',
  'for',
  'in',
  'range',
  'import',
  'from',
  'as',
  'lambda',
  'True',
  'False',
  'None',
  'and',
  'or',
  'not',
  'print',
  'class',
  'async',
  'await',
  'with',
  'yield',
  'try',
  'except',
  'finally',
  'raise',
  'while',
  'pass',
  'break',
  'continue',
  'assert',
  'is',
  'del',
  'global',
]);

const BASH_KEYWORDS = new Set([
  'pip',
  'export',
  'vllm',
  'serve',
  'bench',
  'nvidia-smi',
  'curl',
  'watch',
  'nsys',
  'profile',
  'python',
  'python3',
  'awk',
  'sed',
  'grep',
  'jq',
  'tmux',
  'numactl',
  'torchrun',
  'ncu',
  'msprof',
  'g++',
  'nvcc',
  'docker',
  'kubectl',
  'for',
  'do',
  'done',
  'if',
  'then',
  'fi',
  'set',
  'echo',
  'local',
  'nohup',
  'ssh',
  'rsync',
  'ss',
  'dmesg',
  'kill',
  'ps',
]);

const CPP_KEYWORDS = new Set([
  'struct',
  'class',
  'public',
  'private',
  'const',
  'constexpr',
  'auto',
  'void',
  'int',
  'size_t',
  'uint8_t',
  'bool',
  'return',
  'if',
  'else',
  'for',
  'while',
  'new',
  'delete',
  'nullptr',
  'true',
  'false',
  'explicit',
  'noexcept',
  'using',
  'namespace',
  'std',
  'template',
  'typename',
  'float',
  'double',
  'uint32_t',
  'uint64_t',
  'int64_t',
  'int32_t',
  'char',
  'unsigned',
  'static',
  'inline',
  'virtual',
  'override',
  'sizeof',
  'alignas',
  'reinterpret_cast',
  'static_cast',
  '__global__',
  '__device__',
  '__host__',
  '__shared__',
  '__aicore__',
  '__syncthreads',
  'float4',
  'dim3',
]);

function highlightLine(line, language, lineIdx) {
  if (language === 'markdown') {
    if (/^#{1,3}\s/.test(line)) {
      return <span className="text-sky-300 font-bold">{line}</span>;
    }
    if (/^\|.*\|$/.test(line.trim())) {
      return <span className="text-emerald-300/90">{line}</span>;
    }
    if (/^\s*-\s+\*\*/.test(line)) {
      return <span className="text-slate-200">{line}</span>;
    }
    return <span className="text-slate-300">{line}</span>;
  }

  const isCppLike = language === 'cpp' || language === 'cuda';
  const trimmed = line.trim();
  if (isCppLike) {
    if (trimmed.startsWith('//')) {
      return <span className="text-slate-500 italic">{line}</span>;
    }
    if (trimmed.startsWith('#')) {
      return <span className="text-violet-300">{line}</span>;
    }
  } else if (trimmed.startsWith('#')) {
    return <span className="text-slate-500 italic">{line}</span>;
  }

  // Decorator in Python
  if (language === 'python' && trimmed.startsWith('@')) {
    return <span className="text-amber-300">{line}</span>;
  }

  // Split strings, comments, flags (--xxx), numbers, and words safely without HTML injection
  const tokenRegex =
    isCppLike
      ? /(\/\/.*$|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|\b\d+(?:\.\d+)?\b|\b[a-zA-Z_][a-zA-Z0-9_]*\b)/g
      : /(#.*$|f?"(?:\\.|[^"\\])*"|f?'(?:\\.|[^'\\])*'|--[a-zA-Z0-9_-]+|\b\d+(?:\.\d+)?\b|\b[a-zA-Z_][a-zA-Z0-9_-]*\b)/g;

  const parts = [];
  let lastIdx = 0;
  let match;
  let tokKey = 0;

  while ((match = tokenRegex.exec(line)) !== null) {
    if (match.index > lastIdx) {
      parts.push(line.slice(lastIdx, match.index));
    }
    const tok = match[0];
    let cls = 'text-slate-200';

    if (tok.startsWith('#') || (isCppLike && tok.startsWith('//'))) {
      cls = 'text-slate-500 italic';
    } else if (tok.startsWith('"') || tok.startsWith("'") || tok.startsWith('f"') || tok.startsWith("f'")) {
      cls = 'text-emerald-300';
    } else if (tok.startsWith('--')) {
      cls = 'text-cyan-300';
    } else if (/^\d/.test(tok)) {
      cls = 'text-amber-300';
    } else if (language === 'python' && PY_KEYWORDS.has(tok)) {
      cls = 'text-sky-400 font-semibold';
    } else if (language === 'bash' && BASH_KEYWORDS.has(tok)) {
      cls = 'text-sky-400 font-semibold';
    } else if (isCppLike && CPP_KEYWORDS.has(tok)) {
      cls = 'text-sky-400 font-semibold';
    } else if (language === 'python' && (tok === 'tl' || tok === 'torch' || tok === 'triton')) {
      cls = 'text-violet-300';
    }

    parts.push(
      <span key={`${lineIdx}-${tokKey++}`} className={cls}>
        {tok}
      </span>
    );
    lastIdx = match.index + tok.length;
  }

  if (lastIdx < line.length) {
    parts.push(line.slice(lastIdx));
  }

  return parts.length > 0 ? parts : ' ';
}

const ENV_TONE_STYLES = {
  ok: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/35',
  accent: 'bg-sky-500/15 text-sky-300 border-sky-500/35',
  warn: 'bg-amber-500/15 text-amber-300 border-amber-500/35',
  d3: 'bg-violet-500/15 text-violet-300 border-violet-500/35',
  neutral: 'bg-slate-700/70 text-slate-200 border-slate-600/80',
};

const ENV_TONE_LIGHT_BADGE = {
  ok: 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/30',
  accent: 'bg-sky-500/10 text-sky-700 dark:text-sky-300 border-sky-500/30',
  warn: 'bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-500/30',
  d3: 'bg-violet-500/10 text-violet-700 dark:text-violet-300 border-violet-500/30',
  neutral: 'bg-slate-200/80 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-300 dark:border-slate-700',
};

export function renderInlineCode(text) {
  if (!text || typeof text !== 'string') return text;
  const parts = text.split(/(`[^`]+`)/g);
  if (parts.length === 1) return text;
  return parts.map((part, idx) => {
    if (part.startsWith('`') && part.endsWith('`') && part.length >= 2) {
      return (
        <code
          key={idx}
          className="px-1.5 py-0.5 mx-0.5 rounded-md bg-surface-2 text-fg font-mono text-[11px] border border-line/80 [overflow-wrap:anywhere]"
        >
          {part.slice(1, -1)}
        </code>
      );
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}

export default function CodeBlock({
  title,
  filename,
  language = 'bash',
  code = '',
  defaultExpanded = false,
  collapsible = true,
  copyLabel = '复制代码',
  compact = false,
  guide = null,
  defaultGuideOpen = true,
  onOpenEnvGuide = null,
  codeKey = null,
  walkthrough = null,
  verifyStatus = 'none',
  onCycleVerifyStatus = null,
}) {
  const [expanded, setExpanded] = useState(defaultExpanded || !collapsible);
  const [guideOpen, setGuideOpen] = useState(defaultGuideOpen);
  const [guideTab, setGuideTab] = useState(walkthrough ? 'read' : 'run');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    setGuideTab(walkthrough ? 'read' : 'run');
  }, [codeKey, Boolean(walkthrough)]);

  const activeGuideTab = walkthrough ? guideTab : 'run';
  const hasGuidePanel = Boolean(guide || walkthrough);

  const lines = code.split('\n');

  const handleCopy = async (e) => {
    if (e) e.stopPropagation();
    const ok = await copyTextToClipboard(code);
    if (ok) {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleToggleGuide = (e) => {
    if (e) e.stopPropagation();
    setGuideOpen((prev) => !prev);
  };

  const langBadge =
    language === 'python'
      ? 'PYTHON'
      : language === 'cpp'
      ? 'C++17'
      : language === 'cuda'
      ? 'CUDA C++'
      : language === 'markdown'
      ? 'MARKDOWN'
      : 'BASH';
  const envTone = guide?.envTone || 'neutral';
  const headerToneCls = ENV_TONE_STYLES[envTone] || ENV_TONE_STYLES.neutral;
  const bodyToneCls = ENV_TONE_LIGHT_BADGE[envTone] || ENV_TONE_LIGHT_BADGE.neutral;

  return (
    <div className="rounded-[18px] border border-line/85 bg-surface overflow-hidden shadow-card">
      {/* Header Bar (Apple Graphite Window Chrome) */}
      <div
        onClick={() => collapsible && setExpanded((prev) => !prev)}
        role={collapsible ? 'button' : undefined}
        tabIndex={collapsible ? 0 : undefined}
        onKeyDown={(e) => {
          if (collapsible && (e.key === 'Enter' || e.key === ' ')) {
            e.preventDefault();
            setExpanded((prev) => !prev);
          }
        }}
        className={`flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 bg-[#1C1C1E] border-b border-white/[0.08] ${
          collapsible ? 'cursor-pointer hover:bg-[#232326] transition-colors select-none' : ''
        }`}
      >
        <div className="flex items-center gap-2 min-w-0 flex-1">
          {collapsible && (
            <span className="text-neutral-400 shrink-0">
              {expanded ? (
                <ChevronDown className="w-4 h-4 text-[#409CFF]" />
              ) : (
                <ChevronRight className="w-4 h-4 text-neutral-400" />
              )}
            </span>
          )}
          {language === 'bash' ? (
            <Terminal className="w-3.5 h-3.5 text-[#30D158] shrink-0" />
          ) : (
            <FileCode2 className="w-3.5 h-3.5 text-[#409CFF]" />
          )}
          <span className="text-xs font-mono font-medium text-neutral-100 truncate">
            {title || filename}
          </span>
          <span className="hidden sm:inline-flex px-2 py-0.5 rounded-full text-[10px] font-mono bg-white/[0.07] text-neutral-400 border border-white/[0.08] shrink-0">
            {langBadge} · {lines.length} 行
          </span>
          {guide?.envTag && (
            <span
              className={`hidden md:inline-flex px-2 py-0.5 rounded-full text-[10px] font-mono font-medium border shrink-0 ${headerToneCls}`}
            >
              {guide.envTag}
            </span>
          )}
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0 flex-wrap justify-end">
          {hasGuidePanel && (
            <button
              type="button"
              onClick={handleToggleGuide}
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-mono font-medium border transition-all active:scale-[0.96] ${
                guideOpen
                  ? 'bg-[#0A84FF]/20 text-[#64B5FF] border-[#0A84FF]/40 hover:bg-[#0A84FF]/30'
                  : 'bg-white/[0.07] text-neutral-300 border-white/[0.1] hover:bg-white/[0.12] hover:text-white'
              }`}
              title={
                guideOpen
                  ? '收起精读拆解与运行指南'
                  : walkthrough
                  ? '展开精读拆解 & 运行指南'
                  : '展开代码作用、使用条件与步骤'
              }
            >
              <BookOpen className="w-3 h-3 shrink-0" />
              <span>
                {guideOpen
                  ? '收起说明'
                  : walkthrough
                  ? '精读拆解 & 运行指南'
                  : '使用说明'}
              </span>
            </button>
          )}
          {collapsible && (
            <span className="text-[11px] font-mono text-neutral-400 hidden sm:inline">
              {expanded ? '收起代码' : '展开查看'}
            </span>
          )}
          {codeKey && onCycleVerifyStatus && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onCycleVerifyStatus(codeKey);
              }}
              title={
                verifyStatus === 'none'
                  ? '加入待上机验证清单（自动同步到电脑集中运行）'
                  : verifyStatus === 'queued'
                  ? '已在待上机清单中（点击标记为已实机跑通）'
                  : '已实机跑通（点击取消标记）'
              }
              className={`inline-flex items-center gap-1 text-[11px] font-medium px-2.5 py-1 rounded-full border transition-all active:scale-[0.97] ${
                verifyStatus === 'verified'
                  ? 'bg-emerald-500/20 border-emerald-400/40 text-emerald-300'
                  : verifyStatus === 'queued'
                  ? 'bg-amber-500/20 border-amber-400/45 text-amber-200'
                  : 'bg-white/[0.08] border-white/[0.12] text-slate-200 hover:bg-white/[0.15]'
              }`}
            >
              {verifyStatus === 'verified' ? (
                <>
                  <CheckCircle2 className="w-3 h-3" />
                  <span>已跑通</span>
                </>
              ) : verifyStatus === 'queued' ? (
                <>
                  <Clock className="w-3 h-3" />
                  <span>待上机</span>
                </>
              ) : (
                <>
                  <BookmarkPlus className="w-3 h-3" />
                  <span>加入待上机</span>
                </>
              )}
            </button>
          )}
          <button
            type="button"
            onClick={handleCopy}
            className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-mono font-medium border transition-all active:scale-[0.96] ${
              copied
                ? 'bg-[#30D158]/20 text-[#5CE17E] border-[#30D158]/40'
                : 'bg-white/[0.08] hover:bg-white/[0.14] text-neutral-100 border-white/[0.12]'
            }`}
          >
            {copied ? (
              <>
                <Check className="w-3.5 h-3.5 text-[#30D158]" />
                <span>已复制</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5 text-[#409CFF]" />
                <span>{copyLabel}</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Structured Usage Guide & Pure-Read Walkthrough Panel */}
      {hasGuidePanel && guideOpen && (
        <div
          className={`bg-well border-b border-line-soft text-fg-muted ${
            compact ? 'px-3.5 py-2.5 space-y-2.5 text-[11.5px]' : 'px-4 py-3.5 space-y-3 text-xs'
          } leading-relaxed`}
        >
          {walkthrough && (
            <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-line-soft/80">
              <div className="inline-flex items-center p-0.5 rounded-full bg-surface-2/85 border border-line/80">
                <button
                  type="button"
                  onClick={() => setGuideTab('read')}
                  className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-medium transition-all ${
                    activeGuideTab === 'read'
                      ? 'bg-surface text-accent-fg shadow-sm border border-line/70 font-semibold'
                      : 'text-fg-muted hover:text-fg'
                  }`}
                >
                  <Eye className="w-3 h-3 shrink-0" />
                  <span>先看懂代码（纯阅读拆解）</span>
                </button>
                {guide && (
                  <button
                    type="button"
                    onClick={() => setGuideTab('run')}
                    className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-medium transition-all ${
                      activeGuideTab === 'run'
                        ? 'bg-surface text-ok-fg shadow-sm border border-line/70 font-semibold'
                        : 'text-fg-muted hover:text-fg'
                    }`}
                  >
                    <Terminal className="w-3 h-3 shrink-0" />
                    <span>上机运行步骤</span>
                  </button>
                )}
              </div>
              {guide?.envTag && (
                <span
                  className={`inline-flex px-2 py-0.5 rounded-full text-[10px] font-mono font-medium border ${bodyToneCls}`}
                >
                  {guide.envTag}
                </span>
              )}
            </div>
          )}

          {activeGuideTab === 'read' && walkthrough ? (
            <div className="space-y-3">
              {/* 一句话看懂它在干嘛 */}
              {guide?.purpose && (
                <div className="flex items-start gap-2.5">
                  <span className="inline-flex items-center gap-1 shrink-0 mt-0.5 px-2 py-0.5 rounded-full bg-accent/10 text-accent-fg font-mono text-[10.5px] font-semibold border border-accent/20">
                    <Sparkles className="w-3 h-3 shrink-0" />
                    <span>一句话看懂</span>
                  </span>
                  <p className="min-w-0 flex-1 text-fg font-medium [overflow-wrap:anywhere]">
                    {renderInlineCode(guide.purpose)}
                  </p>
                </div>
              )}

              {/* 逐段执行拆解 */}
              {Array.isArray(walkthrough.steps) && walkthrough.steps.length > 0 && (
                <div className="space-y-1.5">
                  <div className="text-[11px] font-mono font-semibold text-fg-subtle flex items-center gap-1.5">
                    <ListOrdered className="w-3.5 h-3.5 text-accent-fg" />
                    <span>逐段执行拆解（不用运行也能顺着读懂）</span>
                  </div>
                  <ol className="space-y-1.5 list-none m-0 p-0">
                    {walkthrough.steps.map((step, sIdx) => (
                      <li
                        key={sIdx}
                        className="rounded-xl border border-line/75 bg-surface/80 px-3 py-2 flex flex-col sm:flex-row sm:items-start gap-1.5 sm:gap-2.5"
                      >
                        <span className="inline-flex items-center self-start shrink-0 px-2 py-0.5 rounded-md bg-accent/10 text-accent-fg border border-accent/20 font-mono text-[11px] font-semibold">
                          {step.part}
                        </span>
                        <span className="min-w-0 flex-1 text-fg [overflow-wrap:anywhere]">
                          {renderInlineCode(step.explain)}
                        </span>
                      </li>
                    ))}
                  </ol>
                </div>
              )}

              {/* 关键语法 / 变量翻译 */}
              {Array.isArray(walkthrough.terms) && walkthrough.terms.length > 0 && (
                <div className="space-y-1.5">
                  <div className="text-[11px] font-mono font-semibold text-fg-subtle flex items-center gap-1.5">
                    <BookOpen className="w-3.5 h-3.5 text-accent-fg" />
                    <span>关键语法 / 变量大白话翻译</span>
                  </div>
                  <div className="grid sm:grid-cols-2 gap-1.5">
                    {walkthrough.terms.map((t, tIdx) => (
                      <div
                        key={tIdx}
                        className="rounded-lg border border-line-soft bg-surface/65 px-2.5 py-1.5 flex items-start gap-2 min-w-0"
                      >
                        <code className="shrink-0 px-1.5 py-0.5 rounded bg-surface-2 text-sky-700 dark:text-sky-300 font-mono text-[10.5px] border border-line/70 [overflow-wrap:anywhere] max-w-[50%]">
                          {t.token}
                        </code>
                        <span className="text-fg-muted text-[11.5px] min-w-0 flex-1 [overflow-wrap:anywhere]">
                          → {t.meaning}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* 上机验证重点看什么 */}
              {walkthrough.watch && (
                <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/[0.08] px-3 py-2 flex items-start gap-2 text-fg">
                  <Target className="w-3.5 h-3.5 text-emerald-500 dark:text-emerald-400 shrink-0 mt-0.5" />
                  <div className="min-w-0 flex-1 text-[11.5px] [overflow-wrap:anywhere]">
                    <span className="font-mono font-semibold text-emerald-700 dark:text-emerald-300 mr-1.5">
                      上机验证重点看：
                    </span>
                    <span>{renderInlineCode(walkthrough.watch)}</span>
                  </div>
                </div>
              )}
            </div>
          ) : (
            guide && (
              <>
                {/* 1. 作用 */}
                <div className="flex items-start gap-2.5">
                  <span className="inline-flex items-center gap-1 shrink-0 mt-0.5 px-2 py-0.5 rounded-full bg-accent/10 text-accent-fg font-mono text-[10.5px] font-semibold border border-accent/20">
                    <Target className="w-3 h-3 shrink-0" />
                    <span>作用</span>
                  </span>
                  <p className="min-w-0 flex-1 text-fg [overflow-wrap:anywhere]">
                    {renderInlineCode(guide.purpose)}
                  </p>
                </div>

                {/* 2. 使用条件 */}
                <div className="flex items-start gap-2.5">
                  <span className="inline-flex items-center gap-1 shrink-0 mt-0.5 px-2 py-0.5 rounded-full bg-warn/10 text-warn-fg font-mono text-[10.5px] font-semibold border border-warn/25">
                    <Cpu className="w-3 h-3 shrink-0" />
                    <span>条件</span>
                  </span>
                  <div className="min-w-0 flex-1 space-y-1">
                    {guide.envTag && !walkthrough && (
                      <span
                        className={`inline-flex md:hidden mb-0.5 px-2 py-0.5 rounded-full text-[10px] font-mono font-medium border ${bodyToneCls}`}
                      >
                        {guide.envTag}
                      </span>
                    )}
                    <p className="text-fg-muted [overflow-wrap:anywhere]">
                      {renderInlineCode(guide.requirements)}
                    </p>
                  </div>
                </div>

                {/* 3. 具体步骤 */}
                {Array.isArray(guide.steps) && guide.steps.length > 0 && (
                  <div className="flex items-start gap-2.5">
                    <span className="inline-flex items-center gap-1 shrink-0 mt-0.5 px-2 py-0.5 rounded-full bg-ok/10 text-ok-fg font-mono text-[10.5px] font-semibold border border-ok/25">
                      <ListOrdered className="w-3 h-3 shrink-0" />
                      <span>步骤</span>
                    </span>
                    <ol className="min-w-0 flex-1 space-y-1.5 list-none m-0 p-0">
                      {guide.steps.map((step, sIdx) => (
                        <li key={sIdx} className="flex items-start gap-2 min-w-0">
                          <span className="shrink-0 w-4 h-4 mt-0.5 rounded-full bg-ok/15 text-ok-fg font-mono text-[10px] font-bold flex items-center justify-center border border-ok/30">
                            {sIdx + 1}
                          </span>
                          <span className="min-w-0 flex-1 text-fg [overflow-wrap:anywhere]">
                            {renderInlineCode(step)}
                          </span>
                        </li>
                      ))}
                    </ol>
                  </div>
                )}

                {/* Optional Verify Tip + Env Guide Jump */}
                {(guide.verifyTip || onOpenEnvGuide) && (
                  <div className="pt-2 mt-1 border-t border-line-soft flex flex-wrap items-center justify-between gap-2 text-[11px]">
                    {guide.verifyTip ? (
                      <div className="flex items-start gap-1.5 text-fg-subtle min-w-0 flex-1">
                        <Sparkles className="w-3.5 h-3.5 text-accent-fg shrink-0 mt-0.5" />
                        <span className="[overflow-wrap:anywhere]">{renderInlineCode(guide.verifyTip)}</span>
                      </div>
                    ) : (
                      <span />
                    )}
                    {onOpenEnvGuide && (
                      <button
                        type="button"
                        onClick={onOpenEnvGuide}
                        className="shrink-0 font-mono text-[11px] text-accent-fg hover:underline"
                      >
                        环境配置见 0.1 指南 →
                      </button>
                    )}
                  </div>
                )}
              </>
            )
          )}
        </div>
      )}

      {/* Code Content */}
      {expanded && (
        <div
          className={`bg-term overflow-x-auto font-mono text-xs leading-relaxed ${
            compact ? 'p-3.5' : 'p-4'
          }`}
        >
          <pre className="m-0 whitespace-pre">
            {lines.map((line, idx) => (
              <div key={idx} className="flex">
                {!compact && (
                  <span className="select-none w-8 pr-3 text-right text-slate-600 shrink-0 text-[11px]">
                    {idx + 1}
                  </span>
                )}
                <code className="flex-1">{highlightLine(line, language, idx)}</code>
              </div>
            ))}
          </pre>
        </div>
      )}
    </div>
  );
}
