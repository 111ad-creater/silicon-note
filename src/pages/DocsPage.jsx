import React, { useState, useMemo, useEffect, useRef } from 'react';
import {
  ChevronDown,
  ChevronUp,
  ChevronRight,
  CheckCircle2,
  Circle,
  Clock,
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Lightbulb,
  Calculator,
  AlertTriangle,
  Sparkles,
  FlaskConical,
  ListTree,
  Search,
  X,
  Lock,
  Target,
  Star,
  BookOpen,
  HelpCircle,
  ClipboardCheck,
  Check,
  Copy,
  Radar,
  Compass,
  Layers,
  Route,
  Trophy,
  Infinity as InfinityIcon,
  PanelLeftClose,
  PanelLeftOpen,
  ChevronsDownUp,
  ChevronsUpDown,
} from 'lucide-react';
import { CURRICULUM_STAGES } from '../data/curriculum';
import LessonLabCard from '../components/LessonLabCard';
import { LESSON_LAB_WIDGETS } from '../data/labCatalog';
import CodeBlock, { copyTextToClipboard } from '../components/CodeBlock';
import { getCurriculumCodeGuide } from '../data/codeGuides';
import { getCodeWalkthrough } from '../data/codeWalkthroughs';
import {
  loadCodeVerifyMap,
  cycleCodeVerifyStatus,
  CODE_VERIFY_UPDATED_EVENT,
} from '../utils/codeVerifyQueue';
import { CLOUD_HYDRATED_EVENT } from '../utils/ownerSync';
import {
  upsertWrongQuestion,
  recordDailyActivity,
  loadWrongBook,
} from '../utils/activityStore';
import {
  getLessonDepth,
  getDepthStats,
  SPIRAL_STAGES,
  SPIRAL_STAGE_MAP,
  getSpiralSequence,
  getSpiralLocation,
  getSpiralNeighbors,
  getSpiralStageProgress,
  getLessonSpiralContrast,
} from '../utils/depth';
import { getLessonPillar } from '../data/depthTracks';
import { getDepthStyle } from '../components/depth/depthStyles';
import { DepthBadge, DepthMeter, STABILITY_META } from '../components/depth/DepthBadge';
import { DepthBar } from '../components/depth/DepthProgress';
import VerticalPillarBar from '../components/depth/VerticalPillarBar';
import PrincipalDeepDivePanel from '../components/depth/PrincipalDeepDivePanel';

const CALLOUT_STYLES = {
  engineer: {
    icon: Calculator,
    label: '算账视角',
    boxClass:
      'border border-line border-l-[3px] border-l-sky-500 bg-well text-slate-700 dark:text-slate-300',
    titleClass: 'text-sky-700 dark:text-sky-400',
  },
  analogy: {
    icon: Lightbulb,
    label: '大白话直觉',
    boxClass:
      'border border-line border-l-[3px] border-l-teal-500 bg-well text-slate-700 dark:text-slate-300',
    titleClass: 'text-teal-700 dark:text-teal-300',
  },
  formula: {
    icon: Calculator,
    label: '硬核算账',
    boxClass:
      'border border-line border-l-[3px] border-l-emerald-500 bg-well text-slate-700 dark:text-slate-300',
    titleClass: 'text-emerald-700 dark:text-emerald-300',
  },
  warning: {
    icon: AlertTriangle,
    label: '瓶颈警报',
    boxClass:
      'border border-line border-l-[3px] border-l-rose-500 bg-well text-slate-700 dark:text-slate-300',
    titleClass: 'text-rose-700 dark:text-rose-300',
  },
  tip: {
    icon: Sparkles,
    label: '系统贴士',
    boxClass:
      'border border-line border-l-[3px] border-l-amber-500 bg-well text-slate-700 dark:text-slate-300',
    titleClass: 'text-amber-700 dark:text-amber-300',
  },
};

function renderInlineText(text) {
  if (!text || typeof text !== 'string') return text;
  const tokens = text.split(/(\*\*[^*]+\*\*|`[^`]+`)/g);
  return tokens.map((part, idx) => {
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return (
        <strong key={idx} className="font-semibold text-fg">
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith('`') && part.endsWith('`') && part.length > 2) {
      return (
        <code
          key={idx}
          className="px-1.5 py-0.5 mx-0.5 rounded bg-surface-2 text-sky-700 dark:text-sky-300 font-mono text-[0.87em] border border-line break-words [overflow-wrap:anywhere]"
        >
          {part.slice(1, -1)}
        </code>
      );
    }
    return part;
  });
}

function estimateCellVisualLen(val) {
  if (val == null) return 0;
  const stripped = String(val).replace(/\*\*|`/g, '');
  let len = 0;
  for (let i = 0; i < stripped.length; i += 1) {
    len += stripped.charCodeAt(i) > 127 ? 1.65 : 1;
  }
  return len;
}

function computeTableColWidths(headers = [], rows = []) {
  const colCount = headers.length;
  if (colCount === 0) return [];
  const weights = headers.map((header, cIdx) => {
    const samples = [
      estimateCellVisualLen(header),
      ...rows.map((row) => estimateCellVisualLen(row?.[cIdx])),
    ];
    const avgLen = samples.reduce((sum, n) => sum + n, 0) / samples.length;
    const baseWeight = Math.max(8, Math.min(36, avgLen + 4));
    return cIdx === 0 ? Math.max(10, Math.min(36, baseWeight * 1.12)) : baseWeight;
  });
  const total = weights.reduce((sum, w) => sum + w, 0) || colCount;
  let used = 0;
  return weights.map((w, idx) => {
    if (idx === colCount - 1) {
      return `${Math.max(0, +(100 - used).toFixed(2))}%`;
    }
    const pct = +((w / total) * 100).toFixed(2);
    used += pct;
    return `${pct}%`;
  });
}

function getBlockSearchText(block) {
  if (!block) return '';
  if (block.text) return block.text;
  if (block.content) return `${block.title || ''} ${block.content}`;
  if (block.type === 'list' && Array.isArray(block.items)) {
    return block.items
      .map((item) => (typeof item === 'string' ? item : `${item.lead || ''} ${item.body || ''}`))
      .join(' ');
  }
  if (block.type === 'table') {
    return [
      block.title || '',
      ...(block.headers || []),
      ...(block.rows || []).flat(),
    ].join(' ');
  }
  if (block.type === 'quiz') {
    return `${block.question || ''} ${block.answer || ''}`;
  }
  if (block.type === 'jd_radar' && Array.isArray(block.items)) {
    return `${block.title || ''} ${block.items
      .map((i) => `${i.role} ${i.snippet} ${i.reason}`)
      .join(' ')}`;
  }
  if (block.type === 'exercises' && Array.isArray(block.items)) {
    return block.items
      .map((item) => {
        const opts = (item.options || []).map((o) => o.text).join(' ');
        return `${item.tag || ''} ${item.question || ''} ${opts} ${item.answer || ''}`;
      })
      .join(' ');
  }
  if (block.type === 'vocab') {
    return `${block.title || ''} ${(block.items || []).map((i) => `${i.term} ${i.brief}`).join(' ')}`;
  }
  if (block.type === 'decision_card') {
    return `${block.title || ''} ${block.problem || ''} ${block.why || ''} ${block.fix || ''} ${block.tradeoffs || ''}`;
  }
  if (block.type === 'code') {
    return `${block.title || ''} ${block.filename || ''} ${block.code || ''}`;
  }
  return '';
}

function ExerciseItem({ item, lessonId }) {
  const uid = `ai-${lessonId}-ex-${item.index}`;
  const [selectedKey, setSelectedKey] = useState(null);
  const [isOpen, setIsOpen] = useState(false);
  const [starred, setStarred] = useState(() =>
    loadWrongBook().some((w) => w.uid === uid && w.starred)
  );

  const hasOptions = Array.isArray(item.options) && item.options.length > 0;
  const isAnswered = selectedKey !== null;
  const isCorrect = isAnswered && selectedKey === item.correctKey;

  const handleSelectOption = (optKey) => {
    setSelectedKey(optKey);
    setIsOpen(true);
    recordDailyActivity(1);
    if (item.correctKey && optKey !== item.correctKey) {
      upsertWrongQuestion({
        uid,
        lessonId,
        category: 'AI芯片',
        question: item.question,
        options: item.options,
        correctKey: item.correctKey,
        answer: item.answer,
        starred,
      });
    }
  };

  const handleToggleStar = () => {
    const nextStar = !starred;
    setStarred(nextStar);
    upsertWrongQuestion({
      uid,
      lessonId,
      category: 'AI芯片',
      question: item.question,
      options: item.options || [],
      correctKey: item.correctKey || '',
      answer: item.answer,
      starred: nextStar,
    });
  };

  return (
    <div className="rounded-xl border border-line bg-surface p-4 sm:p-5 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-mono font-semibold bg-amber-500/12 text-amber-800 dark:text-amber-300 border border-amber-500/25">
            习题 {item.index} · {item.tag}
          </span>
          {isAnswered && (
            <span
              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-mono font-semibold border ${
                isCorrect
                  ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/35'
                  : 'bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-500/35'
              }`}
            >
              {isCorrect ? <Check className="w-3 h-3" /> : <X className="w-3 h-3" />}
              <span>{isCorrect ? '回答正确' : `已选 ${selectedKey === 'T' ? '正确' : selectedKey === 'F' ? '错误' : selectedKey} · 请看解析`}</span>
            </span>
          )}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleToggleStar}
            title="加入错题本 / 星标收藏"
            className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg text-xs border transition-colors ${
              starred
                ? 'bg-amber-500/20 border-amber-500/45 text-amber-600 dark:text-amber-300'
                : 'bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-400 hover:text-amber-500'
            }`}
          >
            <Star className={`w-3.5 h-3.5 ${starred ? 'fill-current' : ''}`} />
          </button>
          <button
            type="button"
            onClick={() => setIsOpen((v) => !v)}
            aria-expanded={isOpen}
          className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-medium border transition-colors ${
            isOpen
              ? 'bg-amber-500/15 border-amber-500/40 text-amber-800 dark:text-amber-200'
              : 'bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-amber-500/60 hover:text-amber-700 dark:hover:text-amber-300'
          }`}
        >
          <span>{isOpen ? '收起答案与解析' : '查看答案与解析'}</span>
          {isOpen ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
        </button>
        </div>
      </div>

      <p className="text-[14.5px] leading-7 font-medium text-slate-900 dark:text-slate-100">
        {renderInlineText(item.question)}
      </p>

      {hasOptions && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-0.5">
          {item.options.map((opt) => {
            const isSelected = selectedKey === opt.key;
            const isRightOption = opt.key === item.correctKey;

            let btnStyle =
              'border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/60 text-slate-700 dark:text-slate-200 hover:border-amber-500/60 hover:bg-amber-500/[0.06]';

            if (isAnswered) {
              if (isRightOption) {
                btnStyle =
                  'border-emerald-500/60 bg-emerald-500/12 text-emerald-800 dark:text-emerald-200 font-medium';
              } else if (isSelected) {
                btnStyle =
                  'border-rose-500/60 bg-rose-500/12 text-rose-800 dark:text-rose-200';
              } else {
                btnStyle =
                  'border-slate-200/70 dark:border-slate-800/70 bg-slate-50/40 dark:bg-slate-900/30 text-slate-500 dark:text-slate-400 opacity-70';
              }
            }

            return (
              <button
                key={opt.key}
                type="button"
                onClick={() => handleSelectOption(opt.key)}
                className={`flex items-center gap-2.5 text-left px-3.5 py-2.5 rounded-lg border text-xs sm:text-[13px] transition-all ${btnStyle}`}
              >
                {item.kind === 'choice' && (
                  <span
                    className={`w-5 h-5 rounded-md font-mono text-[11px] font-bold flex items-center justify-center shrink-0 border ${
                      isAnswered && isRightOption
                        ? 'bg-emerald-500 text-slate-950 border-emerald-400'
                        : isAnswered && isSelected
                          ? 'bg-rose-500 text-white border-rose-400'
                          : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-300 dark:border-slate-700'
                    }`}
                  >
                    {opt.key}
                  </span>
                )}
                <span className="flex-1 leading-snug">{renderInlineText(opt.text)}</span>
                {isAnswered && isRightOption && (
                  <Check className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                )}
                {isAnswered && isSelected && !isRightOption && (
                  <X className="w-3.5 h-3.5 text-rose-500 shrink-0" />
                )}
              </button>
            );
          })}
        </div>
      )}

      <div
        className={`grid transition-all duration-300 ease-out ${
          isOpen ? 'grid-rows-[1fr] opacity-100 pt-1' : 'grid-rows-[0fr] opacity-0'
        }`}
      >
        <div className="overflow-hidden">
          <div className="rounded-lg border border-amber-500/25 bg-amber-500/[0.06] dark:bg-amber-500/10 p-3.5 space-y-1">
            <div className="text-[11px] font-mono font-semibold text-amber-800 dark:text-amber-300">
              答案与解析
            </div>
            <p className="text-sm leading-7 text-slate-700 dark:text-slate-200">
              {renderInlineText(item.answer)}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

function ExerciseGroup({ lessonId, items }) {
  return (
    <section
      aria-label="随堂基础自测"
      className="rounded-2xl border border-line border-l-[3px] border-l-amber-500 bg-well p-5 space-y-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-xs font-mono font-semibold text-[#B45309] dark:text-amber-400 uppercase tracking-wider">
          <ClipboardCheck className="w-4 h-4 text-[#D97706] shrink-0" />
          <span>随堂基础自测 · BASIC CHECK</span>
        </div>
        <span className="text-[11px] font-mono px-2 py-0.5 rounded-full bg-amber-500/12 text-amber-800 dark:text-amber-300 border border-amber-500/25">
          共 {items.length} 道巩固习题
        </span>
      </div>

      <div className="space-y-3.5">
        {items.map((item) => (
          <ExerciseItem key={`${lessonId}-ex-${item.index}`} item={item} lessonId={lessonId} />
        ))}
      </div>
    </section>
  );
}

function CalloutBlock({ block }) {
  const [copied, setCopied] = useState(false);
  const style = CALLOUT_STYLES[block.variant] || CALLOUT_STYLES.tip;
  const Icon = style.icon;

  const handleCopy = async () => {
    const textToCopy = block.copyText || block.content;
    const ok = await copyTextToClipboard(textToCopy);
    if (ok) {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <div className={`rounded-xl p-4 sm:p-5 space-y-2 ${style.boxClass}`}>
      <div className={`flex flex-wrap items-center gap-2 font-semibold text-sm ${style.titleClass}`}>
        <Icon className="w-4 h-4 shrink-0" />
        <span>{block.title}</span>
        <div className="ml-auto flex items-center gap-2">
          {block.copyText && (
            <button
              type="button"
              onClick={handleCopy}
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-mono border transition-colors ${
                copied
                  ? 'bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 border-emerald-500/40'
                  : 'bg-surface text-sky-700 dark:text-sky-300 border-line hover:border-sky-400'
              }`}
            >
              {copied ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
              <span>{copied ? '已复制' : '一键复制命令/Prompt'}</span>
            </button>
          )}
          <span className="text-[10px] font-mono uppercase opacity-75">
            {style.label}
          </span>
        </div>
      </div>
      <p className="text-[14.5px] leading-[1.8] whitespace-pre-line">
        {renderInlineText(block.content)}
      </p>
    </div>
  );
}

function JdRadarQuiz({ block }) {
  const [answers, setAnswers] = useState({});
  const items = block.items || [];
  const answeredCount = Object.keys(answers).length;
  const correctCount = items.filter((item) => answers[item.id] === item.verdict).length;

  return (
    <section
      aria-label="JD 关键词避坑雷达"
      className="rounded-2xl border border-sky-500/30 bg-gradient-to-br from-sky-500/[0.05] via-surface to-emerald-500/[0.04] dark:from-surface dark:via-surface dark:to-emerald-950/20 p-5 sm:p-6 space-y-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="space-y-0.5">
          <div className="flex items-center gap-2 text-xs font-mono font-bold text-sky-600 dark:text-sky-400 uppercase tracking-wider">
            <Radar className="w-4 h-4 shrink-0" />
            <span>{block.title}</span>
          </div>
          {block.subtitle && (
            <p className="text-xs text-slate-600 dark:text-slate-400">{block.subtitle}</p>
          )}
        </div>
        <span className="px-2.5 py-1 rounded-full text-xs font-mono font-bold border border-sky-500/30 bg-sky-500/10 text-sky-700 dark:text-sky-300">
          得分：{correctCount} / {items.length}（已判 {answeredCount}/{items.length}）
        </span>
      </div>

      <div className="grid md:grid-cols-2 gap-3.5">
        {items.map((item, idx) => {
          const picked = answers[item.id];
          const isAnswered = Boolean(picked);
          const isRight = picked === item.verdict;
          return (
            <div
              key={item.id}
              className={`rounded-xl border p-4 space-y-3 transition-all ${
                !isAnswered
                  ? 'border-slate-200 dark:border-slate-800 bg-white/90 dark:bg-slate-900/60'
                  : isRight
                    ? 'border-emerald-500/45 bg-emerald-500/[0.06]'
                    : 'border-rose-500/45 bg-rose-500/[0.06]'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-mono font-bold text-slate-900 dark:text-white">
                  #{idx + 1} · {item.role}
                </span>
                {isAnswered && (
                  <span
                    className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold ${
                      isRight
                        ? 'bg-emerald-500/20 text-emerald-700 dark:text-emerald-300'
                        : 'bg-rose-500/20 text-rose-700 dark:text-rose-300'
                    }`}
                  >
                    {isRight ? '判断精准' : '踩坑了'}
                  </span>
                )}
              </div>

              <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                {item.snippet}
              </p>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setAnswers((prev) => ({ ...prev, [item.id]: 'go' }))}
                  className={`flex-1 py-1.5 rounded-lg text-xs font-mono font-bold border transition-colors ${
                    picked === 'go'
                      ? item.verdict === 'go'
                        ? 'bg-emerald-500 text-slate-950 border-emerald-400'
                        : 'bg-rose-500 text-white border-rose-400'
                      : 'bg-slate-50 dark:bg-slate-800/80 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:border-emerald-400'
                  }`}
                >
                  冲 ✅
                </button>
                <button
                  type="button"
                  onClick={() => setAnswers((prev) => ({ ...prev, [item.id]: 'run' }))}
                  className={`flex-1 py-1.5 rounded-lg text-xs font-mono font-bold border transition-colors ${
                    picked === 'run'
                      ? item.verdict === 'run'
                        ? 'bg-emerald-500 text-slate-950 border-emerald-400'
                        : 'bg-rose-500 text-white border-rose-400'
                      : 'bg-slate-50 dark:bg-slate-800/80 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:border-rose-400'
                  }`}
                >
                  逃 ❌
                </button>
              </div>

              {isAnswered && (
                <p className="text-xs leading-relaxed text-slate-700 dark:text-slate-200 pt-1 border-t border-slate-200/70 dark:border-slate-800/80">
                  {item.reason}
                </p>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}

function QuizCard({ question, answer }) {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <div className="sn-well p-5 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-xs font-mono font-semibold text-amber-600 dark:text-amber-400 uppercase tracking-wider">
          <HelpCircle className="w-4 h-4 shrink-0" />
          <span>课后思考题 · SELF-CHECK</span>
        </div>
        <button
          type="button"
          onClick={() => setIsOpen((v) => !v)}
          aria-expanded={isOpen}
          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
            isOpen
              ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-700 dark:text-emerald-300'
              : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-sky-400/60 hover:text-sky-600 dark:hover:text-sky-300'
          }`}
        >
          <span>{isOpen ? '收起参考解析' : '查看参考解析'}</span>
          {isOpen ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
        </button>
      </div>

      <p className="text-[15px] leading-7 font-medium text-slate-900 dark:text-slate-100">
        {renderInlineText(question)}
      </p>

      <div
        className={`grid transition-all duration-300 ease-out ${
          isOpen ? 'grid-rows-[1fr] opacity-100 pt-1' : 'grid-rows-[0fr] opacity-0'
        }`}
      >
        <div className="overflow-hidden">
          <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/[0.06] dark:bg-emerald-500/10 p-4 space-y-1.5">
            <div className="text-xs font-mono font-semibold text-emerald-700 dark:text-emerald-400">
              参考解析
            </div>
            <p className="text-sm leading-7 text-slate-700 dark:text-slate-200">
              {renderInlineText(answer)}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

const DEFAULT_EXPANDED_IDS = ['module-0', 'module-1', 'module-5'];
const STORAGE_NAV_MODE_KEY = 'silicon-note-docs-nav-mode-v1';
const VALID_NAV_MODES = ['spiral', 'module'];
const STORAGE_READING_LENS_KEY = 'silicon-note-reading-lens-v1';
const VALID_LENSES = ['all', 'intro', 'advanced', 'principal'];

const LENS_OPTIONS = [
  { id: 'all', label: '全景' },
  { id: 'intro', label: '入门直觉' },
  { id: 'advanced', label: '进阶实战' },
  { id: 'principal', label: '顶尖深潜' },
];

function ReadingLensTabs({ value, onChange, className = '' }) {
  const tabRefs = useRef({});

  const onKeyDown = (e) => {
    const idx = LENS_OPTIONS.findIndex((o) => o.id === value);
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
      e.preventDefault();
      const next =
        LENS_OPTIONS[
          (idx + (e.key === 'ArrowRight' ? 1 : LENS_OPTIONS.length - 1)) %
            LENS_OPTIONS.length
        ];
      onChange?.(next.id);
      tabRefs.current[next.id]?.focus();
    }
  };

  return (
    <div
      role="tablist"
      aria-label="阅读纵深视角"
      onKeyDown={onKeyDown}
      className={`flex items-center gap-4 sm:gap-5 h-12 overflow-x-auto scrollbar-none ${className}`}
    >
      {LENS_OPTIONS.map((opt) => {
        const sel = value === opt.id;
        const s = opt.id !== 'all' ? getDepthStyle(opt.id) : null;
        return (
          <button
            key={opt.id}
            ref={(el) => {
              tabRefs.current[opt.id] = el;
            }}
            type="button"
            role="tab"
            aria-selected={sel}
            tabIndex={sel ? 0 : -1}
            onClick={() => onChange?.(opt.id)}
            className="sn-tab shrink-0"
          >
            {s ? (
              <DepthMeter depth={opt.id} className={sel ? '' : 'opacity-60'} />
            ) : (
              <Layers className="w-3.5 h-3.5 text-fg-subtle shrink-0" />
            )}
            <span>{opt.label}</span>
            {sel && (
              <span
                aria-hidden="true"
                className={`sn-tab-ink ${s ? s.ink : 'bg-accent'}`}
              />
            )}
          </button>
        );
      })}
    </div>
  );
}

function FoldedBlockStub({ items, onExpand }) {
  const codeItems = items.filter((it) => it.block.type === 'code');
  const cardItems = items.filter((it) => it.block.type === 'decision_card');
  const parts = [];
  if (codeItems.length > 0) {
    parts.push(`${codeItems.length} 段代码`);
  }
  if (cardItems.length > 0) {
    parts.push(`${cardItems.length} 张权衡卡`);
  }
  const firstLabel =
    items.length === 1
      ? items[0].block.title || items[0].block.filename || ''
      : '';
  const summary = firstLabel
    ? `${parts.join(' · ')}（${firstLabel}）`
    : parts.join(' · ');

  return (
    <button
      type="button"
      onClick={onExpand}
      aria-expanded={false}
      className="group max-w-wide-zh w-full flex items-center justify-between gap-3 min-h-[2.5rem] px-3.5 py-2 rounded-lg border border-dashed border-line-strong/70 bg-well text-[12.5px] text-fg-subtle hover:text-fg hover:border-depth-2/50 transition-colors text-left"
    >
      <span className="flex items-center gap-2 min-w-0">
        <ChevronRight className="w-3.5 h-3.5 shrink-0" />
        <DepthMeter depth="advanced" />
        <span className="truncate">
          进阶内容已按入门视角折叠 · {summary}
        </span>
      </span>
      <span className="font-mono text-[11px] text-depth-1-fg shrink-0">
        展开 ↓
      </span>
    </button>
  );
}

function SpiralContrastCallout({ contrast, lessonByIdMap, onJump }) {
  if (!contrast) return null;
  const isPrincipal = contrast.depth === 'principal';
  const borderAccent = isPrincipal ? 'border-l-depth-3' : 'border-l-depth-2';
  const titleTone = isPrincipal ? 'text-depth-3-fg' : 'text-depth-2-fg';

  return (
    <div
      className={`max-w-wide-zh rounded-xl bg-well border border-line-soft border-l-[3px] ${borderAccent} px-3.5 py-2.5 space-y-1.5`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className={`inline-flex items-center gap-1.5 text-[11px] font-mono font-semibold uppercase tracking-wider ${titleTone}`}>
          <Route className="w-3.5 h-3.5 shrink-0" />
          <span>螺旋纵深跃迁</span>
        </span>
        <div className="flex flex-wrap items-center gap-1.5">
          {contrast.spiralFrom.map((refId) => {
            const refLesson = lessonByIdMap[refId];
            const refDepth = getLessonDepth(refId);
            return (
              <button
                key={refId}
                type="button"
                onClick={() => onJump?.(refId, refDepth)}
                title={refLesson ? `回看前置基础：${refLesson.title}` : `回看 ${refId}`}
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-mono font-medium bg-surface border border-line hover:border-line-strong text-fg-muted hover:text-fg transition-colors"
              >
                <span>回看 {refId}</span>
                <ArrowUpRight className="w-3 h-3 text-fg-subtle" />
              </button>
            );
          })}
        </div>
      </div>
      {contrast.spiralNote && (
        <p className="text-xs leading-relaxed text-fg-muted">
          {renderInlineText(contrast.spiralNote)}
        </p>
      )}
    </div>
  );
}

export default function DocsPage({
  activeLessonId,
  onSelectLesson,
  completedLessons,
  onToggleComplete,
  onNavigateLab,
  activeDepthFilter = 'all',
  onChangeDepthFilter,
  requestedLens = null,
}) {
  const [localDepth, setLocalDepth] = useState('all');
  const depthFilter = onChangeDepthFilter ? activeDepthFilter : localDepth;
  const setDepthFilter = onChangeDepthFilter || setLocalDepth;
  const activeRowRef = useRef(null);

  const [readingLens, setReadingLens] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_READING_LENS_KEY);
      return VALID_LENSES.includes(saved) ? saved : 'all';
    } catch {
      return 'all';
    }
  });
  const [expandedCollapsedBlocks, setExpandedCollapsedBlocks] = useState({});
  const [codeVerifyMap, setCodeVerifyMap] = useState(() => loadCodeVerifyMap());

  useEffect(() => {
    const refreshVerifyMap = () => setCodeVerifyMap(loadCodeVerifyMap());
    window.addEventListener(CODE_VERIFY_UPDATED_EVENT, refreshVerifyMap);
    window.addEventListener(CLOUD_HYDRATED_EVENT, refreshVerifyMap);
    return () => {
      window.removeEventListener(CODE_VERIFY_UPDATED_EVENT, refreshVerifyMap);
      window.removeEventListener(CLOUD_HYDRATED_EVENT, refreshVerifyMap);
    };
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_READING_LENS_KEY, readingLens);
    } catch {
      // ignore storage errors
    }
  }, [readingLens]);

  useEffect(() => {
    if (requestedLens?.lens && VALID_LENSES.includes(requestedLens.lens)) {
      setReadingLens(requestedLens.lens);
    }
  }, [requestedLens]);

  useEffect(() => {
    setExpandedCollapsedBlocks({});
  }, [activeLessonId, readingLens]);

  const [sidebarMode, setSidebarMode] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_NAV_MODE_KEY);
      return VALID_NAV_MODES.includes(saved) ? saved : 'spiral';
    } catch {
      return 'spiral';
    }
  });
  const [expandedSpiralStages, setExpandedSpiralStages] = useState({
    intro: true,
    advanced: false,
    principal: false,
  });
  const [collapsedSpiralChapters, setCollapsedSpiralChapters] = useState({});
  const [desktopSidebarCollapsed, setDesktopSidebarCollapsed] = useState(false);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_NAV_MODE_KEY, sidebarMode);
    } catch {
      // ignore storage errors
    }
  }, [sidebarMode]);

  const [expandedStages, setExpandedStages] = useState(() => {
    const init = {};
    CURRICULUM_STAGES.forEach((s) => {
      init[s.id] = DEFAULT_EXPANDED_IDS.includes(s.id);
    });
    return init;
  });
  const [searchQuery, setSearchQuery] = useState('');
  const [mobileTocOpen, setMobileTocOpen] = useState(false);

  const flatLessons = useMemo(
    () =>
      CURRICULUM_STAGES.flatMap((stage) =>
        stage.lessons.map((lesson) => ({ ...lesson, stage }))
      ),
    []
  );

  const lessonByIdMap = useMemo(() => {
    const map = {};
    flatLessons.forEach((l) => {
      map[l.id] = l;
    });
    return map;
  }, [flatLessons]);

  const depthStats = useMemo(
    () => getDepthStats(completedLessons),
    [completedLessons]
  );

  // Ensure the module & spiral stage containing the active lesson are expanded when navigating from outside
  useEffect(() => {
    const activeStage = CURRICULUM_STAGES.find((s) =>
      s.lessons.some((l) => l.id === activeLessonId)
    );
    if (activeStage) {
      setExpandedStages((prev) =>
        prev[activeStage.id] ? prev : { ...prev, [activeStage.id]: true }
      );
    }
    const loc = getSpiralLocation(activeLessonId);
    if (loc?.stage?.id) {
      setExpandedSpiralStages((prev) =>
        prev[loc.stage.id] ? prev : { ...prev, [loc.stage.id]: true }
      );
    }
  }, [activeLessonId]);

  // Auto-expand matching stages when depth filter or search changes (without locking manual collapse!)
  useEffect(() => {
    const q = searchQuery.trim();
    if (depthFilter !== 'all') {
      setExpandedSpiralStages((prev) =>
        prev[depthFilter] ? prev : { ...prev, [depthFilter]: true }
      );
      setExpandedStages((prev) => {
        const next = { ...prev };
        CURRICULUM_STAGES.forEach((s) => {
          if (s.lessons.some((l) => getLessonDepth(l.id) === depthFilter)) {
            next[s.id] = true;
          }
        });
        return next;
      });
    }
    if (q) {
      setExpandedSpiralStages({ intro: true, advanced: true, principal: true });
      setExpandedStages((prev) => {
        const next = { ...prev };
        CURRICULUM_STAGES.forEach((s) => {
          next[s.id] = true;
        });
        return next;
      });
      setCollapsedSpiralChapters({});
    }
  }, [depthFilter, searchQuery]);

  useEffect(() => {
    activeRowRef.current?.scrollIntoView({ block: 'nearest' });
  }, [activeLessonId, depthFilter, sidebarMode]);

  const matchesLessonSearch = (l, q) =>
    l.title.toLowerCase().includes(q) ||
    l.id.toLowerCase().includes(q) ||
    (l.goal || '').toLowerCase().includes(q) ||
    (l.summary || '').toLowerCase().includes(q) ||
    (l.articleTitle || '').toLowerCase().includes(q) ||
    (l.tags || []).some((t) => t.toLowerCase().includes(q)) ||
    (l.blocks || []).some((b) => getBlockSearchText(b).toLowerCase().includes(q));

  const filteredSpiralStages = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const targetStages =
      depthFilter === 'all'
        ? SPIRAL_STAGES
        : SPIRAL_STAGES.filter((s) => s.id === depthFilter);

    return targetStages
      .map((stage) => {
        const stageMatch =
          !q ||
          stage.title.toLowerCase().includes(q) ||
          stage.shortTitle.toLowerCase().includes(q) ||
          (stage.layerName || '').toLowerCase().includes(q);

        const chapters = stage.chapters
          .map((ch) => {
            const chLessons = ch.lessonIds
              .map((id) => lessonByIdMap[id])
              .filter(Boolean);
            const chMatch =
              !q ||
              stageMatch ||
              ch.code.toLowerCase().includes(q) ||
              ch.title.toLowerCase().includes(q);
            const matchedLessons = chMatch
              ? chLessons
              : chLessons.filter((l) => matchesLessonSearch(l, q));
            return { ...ch, lessons: matchedLessons };
          })
          .filter((ch) => ch.lessons.length > 0);

        return { ...stage, chapters };
      })
      .filter((stage) => stage.chapters.length > 0);
  }, [searchQuery, depthFilter, lessonByIdMap]);

  const filteredStages = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return CURRICULUM_STAGES.map((stage) => {
      const depthLessons =
        depthFilter === 'all'
          ? stage.lessons
          : stage.lessons.filter((l) => getLessonDepth(l.id) === depthFilter);
      if (!q) {
        return { ...stage, lessons: depthLessons };
      }
      const stageMatch =
        stage.title.toLowerCase().includes(q) ||
        (stage.perspectiveTag || '').toLowerCase().includes(q);
      const matchedLessons = stageMatch
        ? depthLessons
        : depthLessons.filter((l) => matchesLessonSearch(l, q));
      return { ...stage, lessons: matchedLessons };
    }).filter((stage) => stage.lessons.length > 0);
  }, [searchQuery, depthFilter]);

  const foundIdx = flatLessons.findIndex((item) => item.id === activeLessonId);
  const currentIdx = foundIdx >= 0 ? foundIdx : 0;
  const currentItem = flatLessons[currentIdx] || flatLessons[0];

  const spiralLoc = useMemo(
    () => getSpiralLocation(currentItem.id),
    [currentItem.id]
  );
  const spiralContrast = useMemo(
    () => getLessonSpiralContrast(currentItem.id),
    [currentItem.id]
  );

  const navList = useMemo(
    () =>
      depthFilter === 'all'
        ? flatLessons
        : flatLessons.filter((l) => getLessonDepth(l.id) === depthFilter),
    [flatLessons, depthFilter]
  );
  const navIdx = navList.findIndex((item) => item.id === currentItem.id);
  const moduleNavList = navIdx >= 0 ? navList : flatLessons;
  const moduleNavIdx = navIdx >= 0 ? navIdx : currentIdx;

  const spiralNeighbors = useMemo(() => {
    const primary = getSpiralNeighbors(currentItem.id, depthFilter);
    return primary.index >= 0 ? primary : getSpiralNeighbors(currentItem.id, 'all');
  }, [currentItem.id, depthFilter]);

  const spiralNavList = useMemo(() => {
    const primary = getSpiralNeighbors(currentItem.id, depthFilter);
    const effectiveFilter = primary.index >= 0 ? depthFilter : 'all';
    return getSpiralSequence(effectiveFilter)
      .map((id) => lessonByIdMap[id])
      .filter(Boolean);
  }, [currentItem.id, depthFilter, lessonByIdMap]);

  const activeNavList = sidebarMode === 'spiral' ? spiralNavList : moduleNavList;
  const activeNavIdx =
    sidebarMode === 'spiral' ? spiralNeighbors.index : moduleNavIdx;
  const prevLesson =
    sidebarMode === 'spiral'
      ? spiralNeighbors.prevId
        ? lessonByIdMap[spiralNeighbors.prevId]
        : null
      : activeNavIdx > 0
        ? activeNavList[activeNavIdx - 1]
        : null;
  const nextLesson =
    sidebarMode === 'spiral'
      ? spiralNeighbors.nextId
        ? lessonByIdMap[spiralNeighbors.nextId]
        : null
      : activeNavIdx < activeNavList.length - 1
        ? activeNavList[activeNavIdx + 1]
        : null;

  const hasContent = Boolean(currentItem.blocks && currentItem.blocks.length > 0);
  const firstTableIdx = hasContent
    ? currentItem.blocks.findIndex((b) => b.type === 'table')
    : -1;
  const firstAssessmentIdx = hasContent
    ? currentItem.blocks.findIndex((b) => b.type === 'exercises' || b.type === 'quiz')
    : -1;
  const currentPillar = useMemo(
    () => getLessonPillar(currentItem.id),
    [currentItem.id]
  );
  const currentDepth = getLessonDepth(currentItem.id);
  const isCompleted = completedLessons.includes(currentItem.id);
  const isSearching = searchQuery.trim().length > 0;

  const {
    renderItems,
    foldedCodeCount,
    foldedCardCount,
    foldedGroupKeys,
    advancedHighlightCount,
  } = useMemo(() => {
    if (!hasContent) {
      return {
        renderItems: [],
        foldedCodeCount: 0,
        foldedCardCount: 0,
        foldedGroupKeys: [],
        advancedHighlightCount: 0,
      };
    }
    const blocks = currentItem.blocks;
    const items = [];
    const groupKeys = [];
    let codeCnt = 0;
    let cardCnt = 0;
    let advCnt = LESSON_LAB_WIDGETS[currentItem.id] ? 1 : 0;

    blocks.forEach((b) => {
      if (
        b.type === 'decision_card' ||
        b.type === 'code' ||
        b.type === 'table' ||
        b.type === 'jd_radar' ||
        (b.type === 'callout' && (b.variant === 'engineer' || b.variant === 'warning'))
      ) {
        advCnt += 1;
      }
    });

    let i = 0;
    while (i < blocks.length) {
      const b = blocks[i];
      if (readingLens === 'intro' && (b.type === 'code' || b.type === 'decision_card')) {
        const group = [];
        const startIdx = i;
        while (
          i < blocks.length &&
          (blocks[i].type === 'code' || blocks[i].type === 'decision_card')
        ) {
          if (blocks[i].type === 'code') codeCnt += 1;
          if (blocks[i].type === 'decision_card') cardCnt += 1;
          group.push({ block: blocks[i], idx: i });
          i += 1;
        }
        const key = `fg-${startIdx}`;
        groupKeys.push(key);
        items.push({ kind: 'folded-group', key, firstIdx: startIdx, items: group });
      } else {
        items.push({ kind: 'block', block: b, idx: i });
        i += 1;
      }
    }

    return {
      renderItems: items,
      foldedCodeCount: codeCnt,
      foldedCardCount: cardCnt,
      foldedGroupKeys: groupKeys,
      advancedHighlightCount: advCnt,
    };
  }, [hasContent, currentItem, readingLens]);

  const unexpandedCount = foldedGroupKeys.filter(
    (k) => !expandedCollapsedBlocks[k]
  ).length;

  const toggleStage = (stageId) => {
    setExpandedStages((prev) => ({ ...prev, [stageId]: !prev[stageId] }));
  };

  const toggleSpiralStage = (stageId) => {
    setExpandedSpiralStages((prev) => ({ ...prev, [stageId]: !prev[stageId] }));
  };

  const toggleSpiralChapter = (chapterId) => {
    setCollapsedSpiralChapters((prev) => ({ ...prev, [chapterId]: !prev[chapterId] }));
  };

  const anyVisibleStageOpen =
    sidebarMode === 'spiral'
      ? filteredSpiralStages.some((s) => Boolean(expandedSpiralStages[s.id]))
      : filteredStages.some((s) => Boolean(expandedStages[s.id]));

  const handleToggleAllStages = () => {
    const targetOpen = !anyVisibleStageOpen;
    if (sidebarMode === 'spiral') {
      setExpandedSpiralStages((prev) => {
        const next = { ...prev };
        filteredSpiralStages.forEach((s) => {
          next[s.id] = targetOpen;
        });
        return next;
      });
      if (targetOpen) {
        setCollapsedSpiralChapters({});
      }
    } else {
      setExpandedStages((prev) => {
        const next = { ...prev };
        filteredStages.forEach((s) => {
          next[s.id] = targetOpen;
        });
        return next;
      });
    }
  };

  const handleLessonClick = (lessonId) => {
    onSelectLesson(lessonId);
    setMobileTocOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleVerticalJump = (targetLessonId, targetDepth) => {
    if (!targetLessonId) return;
    if (depthFilter !== 'all' && depthFilter !== targetDepth) {
      setDepthFilter('all');
    }
    handleLessonClick(targetLessonId);
  };

  const wrapGutterRail = (key, content, tone = 'advanced', eyebrow = null, fullWidth = false) => {
    const railCls =
      tone === 'intro'
        ? 'before:bg-depth-1/55'
        : 'before:bg-depth-2/55';
    return (
      <div
        key={key}
        className={`relative ${fullWidth ? 'w-full' : 'max-w-wide-zh'} before:absolute before:-left-3.5 sm:before:-left-5 before:top-1 before:bottom-1 before:w-[2px] before:rounded-full ${railCls}`}
      >
        {eyebrow && (
          <div className="sn-eyebrow text-depth-2-fg mb-1.5">{eyebrow}</div>
        )}
        {content}
      </div>
    );
  };

  const renderDeepDiveSection = () => (
    <PrincipalDeepDivePanel
      id="principal-deep-dive"
      pillar={currentPillar}
      currentLessonId={currentItem.id}
      readingLens={readingLens}
      onChangeReadingLens={setReadingLens}
      onVerticalJump={handleVerticalJump}
      onNavigateLab={onNavigateLab}
    />
  );

  const renderSingleBlock = (block, idx) => {
    if (block.type === 'heading') {
      return (
        <h2
          key={idx}
          className="max-w-prose-zh text-[1.25rem] font-bold tracking-tight text-fg pt-6 first:pt-0 flex items-center gap-2.5"
        >
          <span className="w-1 h-5 rounded-full bg-accent shrink-0" />
          <span>{block.text}</span>
        </h2>
      );
    }

    if (block.type === 'paragraph') {
      return (
        <p key={idx} className="prose-zh">
          {renderInlineText(block.text)}
        </p>
      );
    }

    if (block.type === 'list') {
      const ListTag = block.ordered !== false ? 'ol' : 'ul';
      return (
        <ListTag key={idx} className="max-w-prose-zh space-y-3">
          {block.items.map((item, itemIdx) => {
            const isObj = item && typeof item === 'object';
            const lead = isObj ? item.lead : null;
            const body = isObj ? item.body : item;
            return (
              <li key={itemIdx} className="flex items-start gap-3">
                <span className="mt-1 w-6 h-6 rounded-md bg-surface-2 text-accent-fg font-mono text-xs font-semibold flex items-center justify-center shrink-0">
                  {block.ordered !== false ? itemIdx + 1 : '•'}
                </span>
                <div className="prose-zh flex-1 min-w-0">
                  {lead && (
                    <strong className="font-semibold text-fg">
                      {renderInlineText(lead)}
                    </strong>
                  )}
                  {renderInlineText(body)}
                </div>
              </li>
            );
          })}
        </ListTag>
      );
    }

    if (block.type === 'callout') {
      const calloutEl = (
        <div className="max-w-wide-zh">
          <CalloutBlock block={block} />
        </div>
      );
      if (
        readingLens === 'intro' &&
        (block.variant === 'analogy' || block.variant === 'formula')
      ) {
        return wrapGutterRail(idx, calloutEl, 'intro');
      }
      if (
        readingLens === 'advanced' &&
        (block.variant === 'engineer' || block.variant === 'warning')
      ) {
        return wrapGutterRail(idx, calloutEl, 'advanced');
      }
      return (
        <div key={idx} className="max-w-wide-zh">
          <CalloutBlock block={block} />
        </div>
      );
    }

    if (block.type === 'jd_radar') {
      const radarEl = (
        <div className="max-w-wide-zh">
          <JdRadarQuiz block={block} />
        </div>
      );
      if (readingLens === 'advanced') {
        return wrapGutterRail(idx, radarEl, 'advanced');
      }
      return (
        <div key={idx} className="max-w-wide-zh">
          <JdRadarQuiz block={block} />
        </div>
      );
    }

    if (block.type === 'vocab') {
      return (
        <div key={idx} className="max-w-wide-zh sn-well p-4 sm:p-5 space-y-3">
          <div className="flex items-center gap-2 text-xs font-mono font-semibold text-accent-fg">
            <BookOpen className="w-3.5 h-3.5 shrink-0" />
            <span>{block.title || '读前先懂这几个词'}</span>
          </div>
          <div className="grid sm:grid-cols-2 gap-2.5">
            {(block.items || []).map((item, vIdx) => (
              <div
                key={vIdx}
                className="rounded-lg border border-line-soft bg-surface p-3 space-y-1"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono font-bold text-xs text-fg">
                    {item.term}
                  </span>
                  {item.refLessonId && (
                    <button
                      type="button"
                      onClick={() => handleLessonClick(item.refLessonId)}
                      className="px-1.5 py-0.5 rounded text-[10px] font-mono font-semibold bg-accent/10 text-accent-fg border border-accent/25 hover:bg-accent/20 transition-colors shrink-0"
                    >
                      复习 {item.refLessonId} ↗
                    </button>
                  )}
                </div>
                <p className="text-xs leading-relaxed text-fg-muted">
                  {renderInlineText(item.brief)}
                </p>
              </div>
            ))}
          </div>
        </div>
      );
    }

    if (block.type === 'decision_card') {
      const quadrants = [
        {
          label: '痛点 (Problem)',
          text: block.problem,
          boxCls: 'border-t-rose-500',
          labelCls: 'text-rose-700 dark:text-rose-300',
        },
        {
          label: '根因 (Why)',
          text: block.why,
          boxCls: 'border-t-amber-500',
          labelCls: 'text-amber-700 dark:text-amber-300',
        },
        {
          label: '解法 (Fix)',
          text: block.fix,
          boxCls: 'border-t-emerald-500',
          labelCls: 'text-emerald-700 dark:text-emerald-300',
        },
        {
          label: '代价 (Trade-offs)',
          text: block.tradeoffs,
          boxCls: 'border-t-sky-500',
          labelCls: 'text-sky-700 dark:text-sky-300',
        },
      ];
      const cardEl = (
        <div className="max-w-wide-zh sn-well p-5 space-y-3.5">
          <div className="flex items-center gap-2 text-sm font-bold text-fg">
            <Compass className="w-4 h-4 text-accent-fg shrink-0" />
            <span>{block.title}</span>
          </div>
          <div className="grid sm:grid-cols-2 gap-3">
            {quadrants.map((q) => (
              <div
                key={q.label}
                className={`rounded-xl border border-line border-t-2 bg-surface p-3.5 space-y-1.5 ${q.boxCls}`}
              >
                <div className={`text-xs font-mono font-bold ${q.labelCls}`}>
                  {q.label}
                </div>
                <p className="text-xs leading-relaxed text-fg-muted">
                  {renderInlineText(q.text)}
                </p>
              </div>
            ))}
          </div>
          {(block.whenToUse || block.whenNotToUse) && (
            <div className="rounded-xl border border-line-soft bg-surface px-3.5 py-2.5 text-xs text-fg-muted space-y-1">
              {block.whenToUse && (
                <div>✅ 何时用：{renderInlineText(block.whenToUse)}</div>
              )}
              {block.whenNotToUse && (
                <div>⛔ 何时别用：{renderInlineText(block.whenNotToUse)}</div>
              )}
            </div>
          )}
        </div>
      );
      if (readingLens === 'advanced') {
        return wrapGutterRail(idx, cardEl, 'advanced', '进阶 · 生产权衡');
      }
      return React.cloneElement(cardEl, { key: idx });
    }

    if (block.type === 'code') {
      const codeOrdinal =
        (currentItem.blocks || [])
          .slice(0, idx + 1)
          .filter((b) => b && b.type === 'code').length || 1;
      const codeKey = `${currentItem.id}#${codeOrdinal}`;
      const codeGuide = block.guide || getCurriculumCodeGuide(currentItem.id, codeOrdinal);
      const codeWalkthrough = getCodeWalkthrough(codeKey);
      const codeVerifyStatus = codeVerifyMap[codeKey]?.status || 'none';
      const envJumpHandler =
        currentItem.id !== '0.1' ? () => handleVerticalJump('0.1', 'intro') : null;

      const codeEl = (
        <div className="max-w-wide-zh">
          <CodeBlock
            title={block.title}
            filename={block.filename}
            language={block.language || 'bash'}
            code={block.code}
            defaultExpanded={block.defaultExpanded !== false}
            guide={codeGuide}
            defaultGuideOpen={true}
            onOpenEnvGuide={envJumpHandler}
            codeKey={codeKey}
            walkthrough={codeWalkthrough}
            verifyStatus={codeVerifyStatus}
            onCycleVerifyStatus={(k) => setCodeVerifyMap({ ...cycleCodeVerifyStatus(k) })}
          />
          {!codeGuide && envJumpHandler && (
            <div className="mt-1.5 flex justify-end">
              <button
                type="button"
                onClick={envJumpHandler}
                className="text-[11px] text-accent-fg hover:underline"
              >
                不会运行？看 0.1 环境指南 →
              </button>
            </div>
          )}
        </div>
      );
      if (readingLens === 'advanced') {
        return wrapGutterRail(idx, codeEl, 'advanced', '进阶 · 实操代码');
      }
      return React.cloneElement(codeEl, { key: idx });
    }

    if (block.type === 'table') {
      const headers = Array.isArray(block.headers) ? block.headers : [];
      const rows = Array.isArray(block.rows) ? block.rows : [];
      const colCount = headers.length;
      const isWideTable = colCount >= 4;
      const colWidths = computeTableColWidths(headers, rows);
      const cellPadCls = isWideTable ? 'py-2.5 px-2.5 lg:px-3' : 'py-2.5 px-3.5';

      const tableEl = (
        <div className={`${isWideTable ? 'w-full' : 'max-w-wide-zh'} space-y-2.5`}>
          {block.title && (
            <div className="text-xs font-mono font-semibold text-fg-subtle uppercase tracking-wider">
              {block.title}
            </div>
          )}

          {/* Desktop (>= md): fixed-layout full-width table, zero horizontal scroll */}
          <div className="hidden md:block rounded-xl border border-line shadow-card dark:shadow-none overflow-hidden">
            <table className="w-full table-fixed text-left border-collapse text-[13px]">
              {colWidths.length > 0 && (
                <colgroup>
                  {colWidths.map((width, cIdx) => (
                    <col key={cIdx} style={{ width }} />
                  ))}
                </colgroup>
              )}
              <thead>
                <tr className="bg-surface-2 border-b border-line">
                  {headers.map((h, hIdx) => (
                    <th
                      key={hIdx}
                      className={`${cellPadCls} align-top text-xs font-semibold text-fg leading-snug break-words [overflow-wrap:anywhere]`}
                    >
                      {renderInlineText(h)}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-line-soft">
                {rows.map((row, rIdx) => (
                  <tr
                    key={rIdx}
                    className="odd:bg-surface even:bg-well/70 hover:bg-accent/[0.05] transition-colors"
                  >
                    {row.map((cell, cIdx) => (
                      <td
                        key={cIdx}
                        className={`${cellPadCls} align-top text-[13px] leading-relaxed whitespace-pre-line break-words [overflow-wrap:anywhere] ${
                          cIdx === 0 ? 'font-medium text-fg' : 'text-fg-muted'
                        }`}
                      >
                        {renderInlineText(cell)}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Mobile (< md): stacked row cards, zero horizontal scroll */}
          <div className="md:hidden space-y-2.5">
            {rows.map((row, rIdx) => (
              <div
                key={rIdx}
                className="rounded-xl border border-line bg-surface p-3.5 space-y-2"
              >
                <div className="text-[13.5px] font-semibold text-fg leading-snug whitespace-pre-line break-words [overflow-wrap:anywhere] pb-1.5 border-b border-line-soft">
                  {renderInlineText(row[0])}
                </div>
                <div className="space-y-1.5">
                  {headers.slice(1).map((headerLabel, offset) => {
                    const cellVal = row[offset + 1];
                    if (cellVal === undefined || cellVal === null || cellVal === '') {
                      return null;
                    }
                    return (
                      <div key={offset} className="space-y-0.5">
                        <div className="text-[11px] font-mono text-fg-subtle break-words [overflow-wrap:anywhere]">
                          {renderInlineText(headerLabel)}
                        </div>
                        <div className="text-[13px] text-fg-muted leading-relaxed whitespace-pre-line break-words [overflow-wrap:anywhere]">
                          {renderInlineText(cellVal)}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </div>
      );
      const labEl =
        idx === firstTableIdx && LESSON_LAB_WIDGETS[currentItem.id] ? (
          <div className="max-w-wide-zh">
            <LessonLabCard
              lessonId={currentItem.id}
              onOpenLabWithPreset={onNavigateLab}
            />
          </div>
        ) : null;

      return (
        <React.Fragment key={idx}>
          {readingLens === 'advanced'
            ? wrapGutterRail(`${idx}-tbl`, tableEl, 'advanced', null, isWideTable)
            : tableEl}
          {labEl &&
            (readingLens === 'advanced'
              ? wrapGutterRail(`${idx}-lab`, labEl, 'advanced')
              : labEl)}
        </React.Fragment>
      );
    }

    if (block.type === 'exercises') {
      return (
        <div key={`${currentItem.id}-exercises-${idx}`} className="max-w-wide-zh">
          <ExerciseGroup
            lessonId={currentItem.id}
            items={block.items}
          />
        </div>
      );
    }

    if (block.type === 'quiz') {
      return (
        <div key={`${currentItem.id}-quiz-${idx}`} className="max-w-wide-zh">
          <QuizCard
            question={block.question}
            answer={block.answer}
          />
        </div>
      );
    }

    if (block.type === 'flowchart') {
      return (
        <div key={idx} className="max-w-wide-zh sn-well p-5 space-y-3.5">
          <div className="text-xs font-mono font-semibold text-accent-fg uppercase tracking-wider">
            流程图 · {block.title}
          </div>
          <div className="grid sm:grid-cols-2 xl:grid-cols-4 gap-3">
            {block.steps.map((step, sIdx) => (
              <div
                key={sIdx}
                className="rounded-xl border border-line-soft bg-surface p-3.5 space-y-2"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="w-6 h-6 rounded-full bg-accent/15 text-accent-fg font-mono text-xs font-bold flex items-center justify-center border border-accent/30">
                    {sIdx + 1}
                  </span>
                  <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-ok/10 text-ok-fg border border-ok/20">
                    {step.badge}
                  </span>
                </div>
                <div className="font-semibold text-sm text-fg">
                  {step.label}
                </div>
                <div className="text-xs text-fg-muted leading-relaxed">
                  {step.sub}
                </div>
              </div>
            ))}
          </div>
        </div>
      );
    }

    return null;
  };

  return (
    <div className="py-5 sm:py-8">
      {/* Sticky Mobile TOC Bar */}
      <div className="lg:hidden sticky top-[54px] z-30 -mx-4 sm:-mx-6 px-4 sm:px-6 py-2.5 sn-glass-bar border-b border-line/70 mb-4">
        <button
          type="button"
          onClick={() => setMobileTocOpen((v) => !v)}
          className="w-full flex items-center justify-between px-3.5 py-2 rounded-full border border-line/80 bg-surface shadow-card text-sm font-medium text-fg"
        >
          <span className="flex items-center gap-2 min-w-0">
            <ListTree className="w-4 h-4 text-accent-fg shrink-0" />
            <span className="truncate">{currentItem.title}</span>
          </span>
          <span className="flex items-center gap-2 shrink-0 text-xs font-mono text-fg-subtle">
            <span>{completedLessons.length}/{flatLessons.length}</span>
            {mobileTocOpen ? <ChevronDown className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
          </span>
        </button>
      </div>

      <div
        className={
          desktopSidebarCollapsed
            ? 'block'
            : 'lg:grid lg:grid-cols-[17.5rem_minmax(0,1fr)] xl:grid-cols-[18.5rem_minmax(0,1fr)] gap-6 xl:gap-8 items-start'
        }
      >
        {/* Left Collapsible Directory Tree */}
        <aside
          className={`lg:sticky lg:top-[4.5rem] lg:max-h-[calc(100vh-5.5rem)] flex-col sn-card overflow-hidden mb-5 lg:mb-0 ${
            desktopSidebarCollapsed
              ? mobileTocOpen
                ? 'flex lg:hidden'
                : 'hidden'
              : mobileTocOpen
              ? 'flex'
              : 'hidden lg:flex'
          }`}
        >
          {/* Fixed Top Header Zone */}
          <div className="p-3 border-b border-line-soft space-y-2.5 shrink-0">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-mono font-semibold uppercase tracking-wider text-fg-subtle truncate">
                {sidebarMode === 'spiral'
                  ? `${SPIRAL_STAGES.length} 阶螺旋 · ${flatLessons.length} 课`
                  : `${CURRICULUM_STAGES.length} 模块 · ${flatLessons.length} 课`}
              </span>
              <div className="flex items-center gap-1 shrink-0">
                <span className="font-mono text-xs text-ok-fg tabular-nums mr-1">
                  {completedLessons.length}/{flatLessons.length}
                </span>
                <button
                  type="button"
                  onClick={handleToggleAllStages}
                  title={anyVisibleStageOpen ? '全部收起目录分组' : '全部展开目录分组'}
                  aria-label={anyVisibleStageOpen ? '全部收起目录分组' : '全部展开目录分组'}
                  className="p-1 rounded-md text-fg-subtle hover:text-fg hover:bg-surface-2 transition-colors"
                >
                  {anyVisibleStageOpen ? (
                    <ChevronsDownUp className="w-3.5 h-3.5" />
                  ) : (
                    <ChevronsUpDown className="w-3.5 h-3.5" />
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => setDesktopSidebarCollapsed(true)}
                  title="收起左侧目录栏（宽屏阅读）"
                  aria-label="收起左侧目录栏"
                  className="hidden lg:inline-flex p-1 rounded-md text-fg-subtle hover:text-fg hover:bg-surface-2 transition-colors"
                >
                  <PanelLeftClose className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* 2-Tab Sidebar Mode Switcher (Default: Strict 3-Stage Spiral) */}
            <div role="tablist" aria-label="目录组织模式" className="sn-segmented w-full flex">
              <button
                type="button"
                role="tab"
                aria-selected={sidebarMode === 'spiral'}
                onClick={() => setSidebarMode('spiral')}
                title="按严格三阶段螺旋顺序：入门所有 (23) → 进阶所有 (27) → 顶尖所有 (14)"
                className={`sn-seg-btn flex-1 min-w-0 px-1.5 text-[11px] whitespace-nowrap ${
                  sidebarMode === 'spiral' ? 'sn-seg-btn-active text-fg' : ''
                }`}
              >
                <span className="truncate">按进度 (入门→进阶→顶尖)</span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={sidebarMode === 'module'}
                onClick={() => setSidebarMode('module')}
                title="按 10 大技术模块（M0–M9）参考视图浏览"
                className={`sn-seg-btn shrink-0 px-2 text-[11px] whitespace-nowrap ${
                  sidebarMode === 'module' ? 'sn-seg-btn-active text-fg' : ''
                }`}
              >
                <span>按模块 (M0–M9)</span>
              </button>
            </div>

            {/* 4-Way Depth Filter Segmented Control (with 2px depth progress hairline) */}
            <div role="tablist" aria-label="按深度筛选课程" className="sn-segmented w-full grid grid-cols-4">
              {[
                { id: 'all', label: '全部', title: '显示全部深度课程' },
                { id: 'intro', label: '入门', title: '入门总览（1-3个月）' },
                { id: 'advanced', label: '进阶', title: '进阶实战（6个月-1年）' },
                { id: 'principal', label: '顶尖', title: '顶尖深水区（无上限）' },
              ].map((opt) => {
                const active = depthFilter === opt.id;
                const tone = opt.id !== 'all' ? getDepthStyle(opt.id) : null;
                const st = tone ? depthStats[opt.id] : null;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    title={st ? `${opt.title} · ${st.done}/${st.total}` : opt.title}
                    onClick={() => setDepthFilter(opt.id)}
                    className={`sn-seg-btn relative overflow-hidden px-1 text-[11px] ${
                      active ? `sn-seg-btn-active ${tone ? tone.text : 'text-fg'}` : ''
                    }`}
                  >
                    {tone && <DepthMeter depth={opt.id} />}
                    <span>{opt.label}</span>
                    {tone && st && (
                      <span
                        aria-hidden="true"
                        className="absolute left-1.5 right-1.5 bottom-[2px] h-[2px] rounded-full bg-line-soft"
                      >
                        <span
                          className={`block h-full rounded-full ${tone.solid}`}
                          style={{ width: `${st.pct}%` }}
                        />
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            {/* Concise Course Search */}
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-fg-subtle absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="搜索课程编号或关键词..."
                className="w-full h-8 pl-8 pr-7 rounded-lg text-xs border border-line bg-well text-fg placeholder:text-fg-subtle focus:border-accent transition-colors"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="清空搜索"
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-fg-subtle hover:text-fg transition-colors"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>

          {/* Scrollable Tree Zone */}
          <div className="flex-1 overflow-y-auto p-2 space-y-1.5">
            {sidebarMode === 'spiral' ? (
              filteredSpiralStages.length === 0 ? (
                <div className="py-8 px-3 text-center text-xs text-fg-muted space-y-2">
                  <p>{isSearching ? `未找到匹配 “${searchQuery}” 的课程` : '当前筛选条件下暂无课程'}</p>
                  <button
                    type="button"
                    onClick={() => {
                      setSearchQuery('');
                      setDepthFilter('all');
                    }}
                    className="text-accent-fg hover:underline"
                  >
                    重置筛选与搜索
                  </button>
                </div>
              ) : (
                filteredSpiralStages.map((stage) => {
                  const isOpen = Boolean(expandedSpiralStages[stage.id]);
                  const ds = getDepthStyle(stage.id);
                  const stageProg = getSpiralStageProgress(stage.id, completedLessons);

                  return (
                    <div key={stage.id} className="rounded-xl overflow-hidden">
                      <button
                        type="button"
                        aria-expanded={isOpen}
                        onClick={() => toggleSpiralStage(stage.id)}
                        className="w-full px-2.5 py-2 text-left hover:bg-surface-2/70 rounded-lg transition-colors space-y-1.5"
                      >
                        <div className="flex items-center justify-between gap-1.5">
                          <span className="flex items-center gap-1.5 min-w-0">
                            {isOpen ? (
                              <ChevronDown className="w-3.5 h-3.5 text-fg-subtle shrink-0" />
                            ) : (
                              <ChevronRight className="w-3.5 h-3.5 text-fg-subtle shrink-0" />
                            )}
                            <DepthMeter depth={stage.id} />
                            <span className={`text-xs font-bold truncate ${ds.text}`}>
                              {stage.shortTitle}
                            </span>
                            <span className="px-1.5 py-0.5 rounded text-[10px] font-mono bg-surface-2 text-fg-subtle shrink-0">
                              {ds.durationShort}
                            </span>
                          </span>
                          <span className="font-mono text-[11px] text-fg-subtle shrink-0 tabular-nums">
                            {stageProg.done}/{stageProg.total}
                          </span>
                        </div>
                        <DepthBar depth={stage.id} pct={stageProg.pct} />
                      </button>

                      {isOpen && (
                        <div className="mt-1 ml-2.5 pl-2.5 border-l border-line-soft space-y-2.5 pb-1">
                          {stage.chapters.map((ch) => {
                            const chTotal = ch.lessonIds.length;
                            const chDone = ch.lessonIds.filter((id) =>
                              completedLessons.includes(id)
                            ).length;
                            const chOpen = !collapsedSpiralChapters[ch.id];
                            return (
                              <div key={ch.id} className="space-y-0.5">
                                <button
                                  type="button"
                                  aria-expanded={chOpen}
                                  onClick={() => toggleSpiralChapter(ch.id)}
                                  className="w-full flex items-center justify-between gap-2 px-1.5 py-1 rounded-md text-[10.5px] font-mono text-fg-subtle hover:text-fg hover:bg-surface-2/60 tracking-wide transition-colors"
                                >
                                  <span className="flex items-center gap-1 min-w-0 truncate">
                                    {chOpen ? (
                                      <ChevronDown className="w-3 h-3 shrink-0 opacity-75" />
                                    ) : (
                                      <ChevronRight className="w-3 h-3 shrink-0 opacity-75" />
                                    )}
                                    <span className="truncate">
                                      {ch.code} · {ch.title}
                                    </span>
                                  </span>
                                  <span className="shrink-0 tabular-nums">
                                    {chDone}/{chTotal}
                                  </span>
                                </button>
                                {chOpen && ch.lessons.map((lesson) => {
                                  const active = lesson.id === currentItem.id;
                                  const done = completedLessons.includes(lesson.id);
                                  const ready = Boolean(lesson.blocks && lesson.blocks.length > 0);
                                  const cleanTitle = lesson.title.replace(/^\d+\.\d+\s*/, '');

                                  return (
                                    <button
                                      ref={active ? activeRowRef : null}
                                      key={lesson.id}
                                      type="button"
                                      onClick={() => handleLessonClick(lesson.id)}
                                      className={`w-full flex items-start gap-2 px-2 py-1.5 rounded-lg text-left transition-colors ${
                                        active
                                          ? 'bg-accent/10 text-accent-fg font-medium ring-1 ring-inset ring-accent/25'
                                          : 'text-fg-muted hover:bg-surface-2/70 hover:text-fg'
                                      }`}
                                    >
                                      {done ? (
                                        <CheckCircle2 className="w-3.5 h-3.5 text-ok-fg shrink-0 mt-[3px]" />
                                      ) : (
                                        <Circle
                                          className={`w-3.5 h-3.5 shrink-0 mt-[3px] ${
                                            ready ? 'text-fg-subtle/50' : 'text-line-strong'
                                          }`}
                                        />
                                      )}
                                      <span className="w-6 shrink-0 font-mono text-[11px] text-fg-subtle tabular-nums mt-[2px]">
                                        {lesson.id}
                                      </span>
                                      <span className="flex-1 min-w-0 text-[12.5px] leading-[1.45] line-clamp-2">
                                        {cleanTitle}
                                      </span>
                                      <span className="flex items-center gap-1 shrink-0 mt-[3px]">
                                        {lesson.isCore && (
                                          <Star className="w-3 h-3 text-warn fill-current" title="核心主线" />
                                        )}
                                        {LESSON_LAB_WIDGETS[lesson.id] && (
                                          <FlaskConical className="w-3 h-3 text-fg-subtle" title="含随堂交互沙盒" />
                                        )}
                                      </span>
                                    </button>
                                  );
                                })}
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  );
                })
              )
            ) : filteredStages.length === 0 ? (
              <div className="py-8 px-3 text-center text-xs text-fg-muted space-y-2">
                <p>{isSearching ? `未找到匹配 “${searchQuery}” 的课程` : '当前筛选条件下暂无课程'}</p>
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('');
                    setDepthFilter('all');
                  }}
                  className="text-accent-fg hover:underline"
                >
                  重置筛选与搜索
                </button>
              </div>
            ) : (
              filteredStages.map((stage) => {
                const isOpen = Boolean(expandedStages[stage.id]);
                const stageDone = stage.lessons.filter((l) =>
                  completedLessons.includes(l.id)
                ).length;

                return (
                  <div key={stage.id} className="rounded-xl overflow-hidden">
                    <button
                      type="button"
                      aria-expanded={isOpen}
                      onClick={() => toggleStage(stage.id)}
                      className="w-full flex items-center justify-between px-2.5 py-2 text-left text-xs font-semibold text-fg hover:bg-surface-2/70 rounded-lg transition-colors"
                    >
                      <span className="flex items-center gap-1.5 truncate">
                        {isOpen ? (
                          <ChevronDown className="w-3.5 h-3.5 text-fg-subtle shrink-0" />
                        ) : (
                          <ChevronRight className="w-3.5 h-3.5 text-fg-subtle shrink-0" />
                        )}
                        <span className="truncate">{stage.title}</span>
                      </span>
                      <span className="ml-2 font-mono text-[11px] text-fg-subtle shrink-0 tabular-nums">
                        {stageDone}/{stage.lessons.length}
                      </span>
                    </button>

                    {isOpen && (
                      <div className="mt-1 ml-3 pl-2.5 border-l border-line-soft space-y-0.5">
                        {stage.lessons.map((lesson) => {
                          const active = lesson.id === currentItem.id;
                          const done = completedLessons.includes(lesson.id);
                          const ready = Boolean(lesson.blocks && lesson.blocks.length > 0);
                          const cleanTitle = lesson.title.replace(/^\d+\.\d+\s*/, '');

                          return (
                            <button
                              ref={active ? activeRowRef : null}
                              key={lesson.id}
                              type="button"
                              onClick={() => handleLessonClick(lesson.id)}
                              className={`w-full flex items-start gap-2 px-2 py-1.5 rounded-lg text-left transition-colors ${
                                active
                                  ? 'bg-accent/10 text-accent-fg font-medium ring-1 ring-inset ring-accent/25'
                                  : 'text-fg-muted hover:bg-surface-2/70 hover:text-fg'
                              }`}
                            >
                              {done ? (
                                <CheckCircle2 className="w-3.5 h-3.5 text-ok-fg shrink-0 mt-[3px]" />
                              ) : (
                                <Circle className={`w-3.5 h-3.5 shrink-0 mt-[3px] ${ready ? 'text-fg-subtle/50' : 'text-line-strong'}`} />
                              )}
                              <span className="w-6 shrink-0 font-mono text-[11px] text-fg-subtle tabular-nums mt-[2px]">
                                {lesson.id}
                              </span>
                              <span className="flex-1 min-w-0 text-[12.5px] leading-[1.45] line-clamp-2">
                                {cleanTitle}
                              </span>
                              <span className="flex items-center gap-1 shrink-0 mt-[3px]">
                                {lesson.isCore && (
                                  <Star className="w-3 h-3 text-warn fill-current" title="核心主线" />
                                )}
                                {LESSON_LAB_WIDGETS[lesson.id] && (
                                  <FlaskConical className="w-3 h-3 text-fg-subtle" title="含随堂交互沙盒" />
                                )}
                                {depthFilter === 'all' && (
                                  <DepthBadge depth={getLessonDepth(lesson.id)} size="xs" />
                                )}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </aside>

        {/* Right Reader or Placeholder Unlock Card */}
        <article className="sn-card p-5 sm:p-8 xl:p-10 min-w-0">
          {/* Sticky Reading Toolbar (Liquid Glass overlapping bar) */}
          <div className="lg:sticky top-[54px] z-20 -mx-5 sm:-mx-8 xl:-mx-10 -mt-5 sm:-mt-8 xl:-mt-10 mb-6 sm:mb-8 px-5 sm:px-8 xl:px-10 h-12 flex items-center gap-3 rounded-t-[20px] sn-glass-bar border-b border-line-soft">
            {desktopSidebarCollapsed && (
              <button
                type="button"
                onClick={() => setDesktopSidebarCollapsed(false)}
                title="展开左侧课程目录"
                className="hidden lg:inline-flex items-center gap-1.5 h-8 px-3 rounded-full text-xs font-medium text-fg-muted hover:text-fg bg-surface-2/80 hover:bg-surface-2 border border-line-soft transition-all active:scale-[0.97] shrink-0"
              >
                <PanelLeftOpen className="w-3.5 h-3.5 text-accent-fg" />
                <span>展开目录</span>
              </button>
            )}
            <div className="hidden md:flex items-center gap-2 min-w-0 text-[12px] font-mono text-fg-subtle">
              {sidebarMode === 'spiral' && spiralLoc ? (
                <>
                  <span className={`shrink-0 font-semibold ${getDepthStyle(spiralLoc.stage.id).text}`}>
                    {spiralLoc.stage.shortTitle} · {currentItem.id}
                  </span>
                  <span aria-hidden="true" className="text-line-strong">·</span>
                  <span className="shrink-0">M{currentItem.stage.number}</span>
                </>
              ) : (
                <span className="shrink-0">M{currentItem.stage.number} / {currentItem.id}</span>
              )}
              {currentPillar && (
                <>
                  <span aria-hidden="true">·</span>
                  <a
                    href="#pillar-dock"
                    className="truncate hover:text-fg transition-colors"
                    title={`跳转到底部纵向钻井导航：${currentPillar.title}`}
                  >
                    <span className="text-fg-subtle/70">◆</span> {currentPillar.shortTitle}
                  </a>
                </>
              )}
            </div>

            <ReadingLensTabs
              value={readingLens}
              onChange={setReadingLens}
              className="md:ml-auto"
            />

            <button
              type="button"
              onClick={() => onToggleComplete(currentItem.id)}
              aria-pressed={isCompleted}
              title={isCompleted ? '已学完（点击撤销）' : '标记学完'}
              className={`shrink-0 inline-flex items-center gap-1.5 h-8 px-2.5 rounded-full text-[12px] font-medium transition-colors ${
                isCompleted
                  ? 'bg-ok/12 text-ok-fg ring-1 ring-inset ring-ok/30'
                  : 'text-fg-muted hover:text-fg hover:bg-surface-2'
              }`}
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">{isCompleted ? '已学完' : '学完'}</span>
            </button>
          </div>

          <div className="space-y-8">
            {hasContent ? (
              <>
                {/* Full Article Header (De-pilled single-line metadata) */}
                <header className="max-w-wide-zh space-y-3.5 border-b border-line-soft pb-6">
                  <h1 className="max-w-prose-zh text-2xl sm:text-[30px] font-extrabold tracking-tight text-fg leading-[1.25]">
                    {currentItem.articleTitle || currentItem.title}
                  </h1>
                  {(currentItem.summary || currentItem.goal) && (
                    <p className="prose-zh text-[15.5px] text-fg-muted">
                      {renderInlineText(currentItem.summary || currentItem.goal)}
                    </p>
                  )}

                  {/* De-pilled one-line metadata */}
                  {(() => {
                    const tierMeta = currentItem.tier ? STABILITY_META[currentItem.tier] : null;
                    const TierIcon = tierMeta?.icon;
                    const displayTags = (currentItem.tags || [])
                      .filter((t) => !(currentItem.isCore && t === '核心主线'))
                      .slice(0, 4);
                    return (
                      <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1.5 pt-1 text-[12px] text-fg-subtle">
                        <DepthBadge depth={currentDepth} size="md" />
                        {tierMeta && TierIcon && (
                          <span
                            title={`知识稳定度：${tierMeta.hint}`}
                            className="inline-flex items-center gap-1"
                          >
                            <TierIcon className="w-3 h-3" />
                            <span>{tierMeta.label}</span>
                          </span>
                        )}
                        {currentItem.isCore && (
                          <>
                            <span aria-hidden="true" className="text-line-strong">·</span>
                            <span className="inline-flex items-center gap-1 text-warn-fg font-medium">
                              <Star className="w-3 h-3 fill-current" />
                              <span>核心主线</span>
                            </span>
                          </>
                        )}
                        {currentItem.readTime && (
                          <>
                            <span aria-hidden="true" className="text-line-strong">·</span>
                            <span className="font-mono inline-flex items-center gap-1">
                              <Clock className="w-3 h-3" />
                              <span>{currentItem.readTime}</span>
                            </span>
                          </>
                        )}
                        {displayTags.length > 0 && (
                          <>
                            <span aria-hidden="true" className="text-line-strong">·</span>
                            {displayTags.map((tag) => (
                              <span key={tag} className="font-mono">
                                #{tag}
                              </span>
                            ))}
                          </>
                        )}
                      </div>
                    );
                  })()}

                  {/* Spiral Contrast Callout (when recurring topic leaps to deeper tier) */}
                  {spiralContrast && (
                    <div className="pt-1">
                      <SpiralContrastCallout
                        contrast={spiralContrast}
                        lessonByIdMap={lessonByIdMap}
                        onJump={handleVerticalJump}
                      />
                    </div>
                  )}

                  {/* Inline Vertical Pillar Orientation Bar */}
                  <div className="pt-1">
                    <VerticalPillarBar
                      variant="inline"
                      lessonId={currentItem.id}
                      completedLessons={completedLessons}
                      readingLens={readingLens}
                      onChangeReadingLens={setReadingLens}
                      onVerticalJump={handleVerticalJump}
                      onNavigateLab={onNavigateLab}
                    />
                  </div>
                </header>

                {/* Dynamic Reading Lens Hint Line */}
                {readingLens !== 'all' && (
                  <div className="max-w-wide-zh flex flex-wrap items-center gap-x-3 gap-y-1.5 text-[12px] text-fg-subtle">
                    <span className="inline-flex items-center gap-2">
                      <span
                        className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                          getDepthStyle(readingLens).solid
                        }`}
                      />
                      <span>
                        {readingLens === 'intro' && (
                          <>
                            入门视角：聚焦前置词表、物理直觉、算账公式与核心表；已自动折叠本课{' '}
                            {foldedCodeCount + foldedCardCount} 处进阶代码/工程权衡卡片
                            {foldedCodeCount + foldedCardCount > 0
                              ? `（${foldedCodeCount} 段代码 · ${foldedCardCount} 张权衡卡）`
                              : ''}
                            。
                          </>
                        )}
                        {readingLens === 'advanced' && (
                          <>
                            进阶视角：已在左侧标注本课 {advancedHighlightCount} 处工程权衡卡、代码片段、核心表、瓶颈警报与随堂实验。
                          </>
                        )}
                        {readingLens === 'principal' && (
                          <>
                            顶尖深潜视角：完整正文 + 文末已自动展开本支柱「微架构物理极限 · 生产反例 · 论文/源码入口 · 开放设计题」。
                          </>
                        )}
                      </span>
                    </span>

                    <span className="inline-flex items-center gap-2.5 shrink-0">
                      {readingLens === 'intro' && unexpandedCount > 0 && (
                        <button
                          type="button"
                          onClick={() => {
                            const next = {};
                            foldedGroupKeys.forEach((k) => {
                              next[k] = true;
                            });
                            setExpandedCollapsedBlocks(next);
                          }}
                          className="text-depth-1-fg hover:underline font-medium"
                        >
                          全部展开
                        </button>
                      )}
                      {readingLens === 'principal' && currentPillar?.principalDeepDive && (
                        <button
                          type="button"
                          onClick={() =>
                            document
                              .getElementById('principal-deep-dive')
                              ?.scrollIntoView({ behavior: 'smooth', block: 'start' })
                          }
                          className="text-depth-3-fg hover:underline font-medium"
                        >
                          直达深水区卡片 ↓
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => setReadingLens('all')}
                        className="text-accent-fg hover:underline"
                      >
                        恢复全景
                      </button>
                    </span>
                  </div>
                )}

                {/* Article Body Blocks */}
                <div className="space-y-6">
                  {renderItems.map((item) => {
                    if (item.kind === 'folded-group') {
                      const isExpanded = Boolean(expandedCollapsedBlocks[item.key]);
                      return (
                        <React.Fragment key={item.key}>
                          {!isExpanded ? (
                            <FoldedBlockStub
                              items={item.items}
                              onExpand={() =>
                                setExpandedCollapsedBlocks((p) => ({
                                  ...p,
                                  [item.key]: true,
                                }))
                              }
                            />
                          ) : (
                            <div className="space-y-3">
                              <div className="max-w-wide-zh flex items-center justify-end">
                                <button
                                  type="button"
                                  onClick={() =>
                                    setExpandedCollapsedBlocks((p) => ({
                                      ...p,
                                      [item.key]: false,
                                    }))
                                  }
                                  className="text-[11px] font-mono text-fg-subtle hover:text-fg transition-colors"
                                >
                                  收起进阶片段 ↑
                                </button>
                              </div>
                              {item.items.map((sub) =>
                                renderSingleBlock(sub.block, sub.idx)
                              )}
                            </div>
                          )}
                        </React.Fragment>
                      );
                    }

                    const shouldMountDeepDiveBefore =
                      firstAssessmentIdx !== -1 && item.idx === firstAssessmentIdx;

                    return (
                      <React.Fragment key={`item-${item.idx}`}>
                        {shouldMountDeepDiveBefore && renderDeepDiveSection()}
                        {renderSingleBlock(item.block, item.idx)}
                      </React.Fragment>
                    );
                  })}

                  {firstTableIdx === -1 && LESSON_LAB_WIDGETS[currentItem.id] && (() => {
                    const labEl = (
                      <div className="max-w-wide-zh">
                        <LessonLabCard
                          lessonId={currentItem.id}
                          onOpenLabWithPreset={onNavigateLab}
                        />
                      </div>
                    );
                    return readingLens === 'advanced'
                      ? wrapGutterRail('tail-lab', labEl, 'advanced')
                      : labEl;
                  })()}

                  {firstAssessmentIdx === -1 && renderDeepDiveSection()}

                  {/* Interactive Lab CTA Banner inside Lesson 5.2 */}
                  {currentItem.id === '5.2' && (
                    <div className="max-w-wide-zh rounded-2xl border border-ok/35 bg-gradient-to-r from-accent/10 via-ok/10 to-transparent p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                      <div className="space-y-1">
                        <div className="text-sm font-bold text-fg">
                          动手把刚刚学到的「大书柜」拉到 80GB 红线！
                        </div>
                        <p className="text-xs text-fg-muted">
                          在交互实验室里切换 MHA / GQA / DeepSeek MLA，亲眼见证 KV Cache 何时把显卡炸到 OOM。
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => onNavigateLab('lab1')}
                        className="shrink-0 inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold bg-emerald-500 hover:bg-emerald-400 text-slate-950 transition-colors"
                      >
                        <FlaskConical className="w-4 h-4" />
                        <span>打开 KV Cache 模拟器</span>
                      </button>
                    </div>
                  )}
                </div>
              </>
            ) : (
              /* Placeholder Unlock Card for Pending Lessons */
              <div className="max-w-wide-zh py-4 sm:py-6 space-y-5">
                <div className="relative overflow-hidden rounded-2xl border border-line bg-well p-6 sm:p-8 space-y-6">
                  {/* Badges Row */}
                  <div className="relative flex flex-wrap items-center justify-between gap-3">
                    <div className="flex flex-wrap items-center gap-2 text-xs font-mono">
                      <span className="px-2.5 py-1 rounded-md bg-accent/10 text-accent-fg border border-accent/25">
                        {currentItem.stage.title}
                      </span>
                      <DepthBadge depth={currentDepth} size="md" />
                      {currentItem.isCore ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-warn/15 text-warn-fg border border-warn/35 font-semibold">
                          <Star className="w-3 h-3 fill-current" />
                          <span>核心主线 · 优先掌握</span>
                        </span>
                      ) : (
                        <span className="px-2.5 py-1 rounded-md bg-surface-2 text-fg-muted border border-line">
                          专题拓展课
                        </span>
                      )}
                    </div>

                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-mono bg-surface-2 text-fg-subtle border border-line">
                      <Lock className="w-3 h-3" />
                      <span>课程待解锁</span>
                    </span>
                  </div>

                  {/* Lesson Title */}
                  <div className="relative space-y-2">
                    <div className="text-xs font-mono text-fg-subtle">
                      {currentItem.stage.perspectiveTag} · LESSON {currentItem.id}
                    </div>
                    <h1 className="text-2xl sm:text-3xl font-extrabold text-fg leading-tight">
                      {currentItem.title}
                    </h1>
                  </div>

                  {/* Spiral Contrast Callout (Placeholder card) */}
                  <SpiralContrastCallout
                    contrast={spiralContrast}
                    lessonByIdMap={lessonByIdMap}
                    onJump={handleVerticalJump}
                  />

                  {/* Inline Vertical Pillar Orientation Bar */}
                  <VerticalPillarBar
                    variant="inline"
                    lessonId={currentItem.id}
                    completedLessons={completedLessons}
                    readingLens={readingLens}
                    onChangeReadingLens={setReadingLens}
                    onVerticalJump={handleVerticalJump}
                    onNavigateLab={onNavigateLab}
                  />

                  {/* One-sentence Core Learning Objective */}
                  <div className="relative rounded-xl border border-line border-l-[3px] border-l-accent bg-surface p-4 sm:p-5 space-y-1.5">
                    <div className="flex items-center gap-2 text-xs font-mono font-semibold text-accent-fg uppercase tracking-wider">
                      <Target className="w-4 h-4 shrink-0" />
                      <span>本节核心学习目标</span>
                    </div>
                    <p className="text-sm sm:text-base text-fg-muted leading-relaxed">
                      {currentItem.goal}
                    </p>
                  </div>

                  {/* Action Strip */}
                  <div className="relative pt-2 flex flex-wrap items-center justify-between gap-4 border-t border-line-soft">
                    <p className="text-xs text-fg-subtle">
                      本节图鉴正文正在打磨中，可先阅读已完成挂载的旗舰示例长文或进入实验室互动。
                    </p>
                    <div className="flex flex-wrap items-center gap-2.5">
                      <button
                        type="button"
                        onClick={() => handleLessonClick('5.2')}
                        className="sn-btn-sm bg-sky-500 hover:bg-sky-400 text-slate-950 shadow-sm"
                      >
                        <BookOpen className="w-4 h-4" />
                        <span>跳转至已完成示例课（5.2）</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onNavigateLab('lab1')}
                        className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-lg text-[13px] font-medium border border-line bg-surface hover:border-line-strong text-fg transition-colors"
                      >
                        <FlaskConical className="w-3.5 h-3.5 text-fg-subtle" />
                        <span>交互实验室</span>
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Vertical Pillar Drilling Dock */}
            <VerticalPillarBar
              variant="dock"
              lessonId={currentItem.id}
              completedLessons={completedLessons}
              readingLens={readingLens}
              onChangeReadingLens={setReadingLens}
              onVerticalJump={handleVerticalJump}
              onNavigateLab={onNavigateLab}
            />

            {/* Prev / Next Navigation Footer */}
            <footer className="max-w-wide-zh pt-4 border-t border-line-soft space-y-3">
              {/* Stage Gate Celebration Banner (at Intro→Advanced, Advanced→Principal, or Final Principal completion) */}
              {sidebarMode === 'spiral' &&
                spiralLoc &&
                (spiralNeighbors?.crossesIntoNextStage || spiralLoc.isStageLast) &&
                (() => {
                  const stageId = spiralLoc.stage.id;
                  const stageProg = getSpiralStageProgress(stageId, completedLessons);
                  const nextStage = spiralLoc.stage.nextStageId
                    ? SPIRAL_STAGE_MAP[spiralLoc.stage.nextStageId]
                    : null;
                  const nextStageFirstId = nextStage?.chapters?.[0]?.lessonIds?.[0] || null;
                  const nextStageFirstLesson = nextStageFirstId
                    ? lessonByIdMap[nextStageFirstId]
                    : null;
                  const nextStageStyle = nextStage ? getDepthStyle(nextStage.id) : null;
                  const curStageStyle = getDepthStyle(stageId);

                  return (
                    <div
                      className={`rounded-2xl border p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${curStageStyle.border} ${curStageStyle.tint}`}
                    >
                      <div className="space-y-1">
                        <div className={`inline-flex items-center gap-1.5 text-xs font-mono font-semibold ${curStageStyle.text}`}>
                          <Trophy className="w-4 h-4 shrink-0" />
                          <span>
                            {stageId === 'intro' &&
                              `🎉 已抵达「入门所有」最后一课（已完成 ${stageProg.done}/${stageProg.total}）`}
                            {stageId === 'advanced' &&
                              `🚀 已抵达「进阶所有」最后一课（已完成 ${stageProg.done}/${stageProg.total}）`}
                            {stageId === 'principal' &&
                              `🏆 已抵达「顶尖所有」收官课 · ${flatLessons.length} 课全栈螺旋路线达成（总计已掌握 ${completedLessons.length}/${flatLessons.length} 课）`}
                          </span>
                        </div>
                        <p className="text-xs text-fg-muted leading-relaxed">
                          {stageId === 'intro' &&
                            '所有入门物理直觉与算账主线已走通，下一步进入「阶段二 · 进阶所有」掀起生产引擎黑盒。'}
                          {stageId === 'advanced' &&
                            '生产引擎、分布式训练与 OOM 排障已打通，下一步跃升「阶段三 · 顶尖所有」直面微架构极限与万卡控制面。'}
                          {stageId === 'principal' &&
                            '从物理直觉到生产系统调优，再到 Hopper/Blackwell 内核与多区容灾架构——你已走完完整三阶螺旋体系。'}
                        </p>
                      </div>

                      {nextStage && nextStageFirstLesson && nextStageStyle && (
                        <button
                          type="button"
                          onClick={() => {
                            if (depthFilter !== 'all') {
                              setDepthFilter('all');
                            }
                            handleLessonClick(nextStageFirstLesson.id);
                          }}
                          className={`shrink-0 inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold transition active:scale-[0.99] ${nextStageStyle.cta}`}
                        >
                          <span>
                            进入「{nextStage.title}」第一课：{nextStageFirstLesson.title}
                          </span>
                          <ArrowRight className="w-4 h-4 shrink-0" />
                        </button>
                      )}
                    </div>
                  );
                })()}

              {sidebarMode === 'spiral' && spiralLoc ? (
                <div className="text-center text-[11px] font-mono text-fg-subtle tabular-nums">
                  螺旋学习进度 · {spiralLoc.stage.title}（本阶段 {spiralLoc.stageIndex + 1}/{spiralLoc.stageTotal} · 总 {activeNavIdx + 1}/{activeNavList.length}）
                </div>
              ) : (
                depthFilter !== 'all' &&
                navIdx >= 0 && (
                  <div className="text-center text-[11px] font-mono text-fg-subtle">
                    按「{getDepthStyle(depthFilter).label}」顺序翻页 ({activeNavIdx + 1}/{activeNavList.length})
                  </div>
                )
              )}
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
                {prevLesson ? (
                  <button
                    type="button"
                    onClick={() => handleLessonClick(prevLesson.id)}
                    className="flex items-center gap-3 px-4 py-3 rounded-xl border border-line bg-surface hover:border-line-strong text-left transition-colors"
                  >
                    <ArrowLeft className="w-4 h-4 text-fg-subtle shrink-0" />
                    <div>
                      <div className="text-[11px] font-mono text-fg-subtle">上一课</div>
                      <div className="text-xs font-semibold text-fg line-clamp-1">
                        {prevLesson.title}
                      </div>
                    </div>
                  </button>
                ) : (
                  <div />
                )}

                {nextLesson && (
                  <button
                    type="button"
                    onClick={() => handleLessonClick(nextLesson.id)}
                    className="flex items-center justify-end gap-3 px-4 py-3 rounded-xl border border-line bg-surface hover:border-line-strong text-right transition-colors"
                  >
                    <div>
                      <div className="text-[11px] font-mono text-fg-subtle">下一课</div>
                      <div className="text-xs font-semibold text-fg line-clamp-1">
                        {nextLesson.title}
                      </div>
                    </div>
                    <ArrowRight className="w-4 h-4 text-accent-fg shrink-0" />
                  </button>
                )}
              </div>
            </footer>
          </div>
        </article>
      </div>
    </div>
  );
}
