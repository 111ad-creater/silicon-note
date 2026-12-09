import React, { useState, useEffect, useMemo } from 'react';
import {
  X,
  Terminal,
  Copy,
  Check,
  ArrowRight,
  Filter,
  Target,
  Clock,
  CheckCircle2,
  BookmarkPlus,
  RotateCcw,
  Lock,
} from 'lucide-react';
import { CURRICULUM_STAGES } from '../data/curriculum';
import { getCurriculumCodeGuide } from '../data/codeGuides';
import { getCodeWalkthrough } from '../data/codeWalkthroughs';
import { copyTextToClipboard, renderInlineCode } from './CodeBlock';
import {
  loadCodeVerifyMap,
  setCodeVerifyStatus,
  CODE_VERIFY_UPDATED_EVENT,
} from '../utils/codeVerifyQueue';
import { CLOUD_HYDRATED_EVENT } from '../utils/ownerSync';
import { useOwnerMode } from '../context/OwnerModeContext';

const ENV_FILTERS = [
  { id: 'all', label: '全部环境' },
  { id: 'python', label: 'Python / PyTorch' },
  { id: 'bash', label: 'Linux / Bash' },
  { id: 'cpp_cuda', label: 'C++ / CUDA / 昇腾' },
];

function matchesEnvFilter(item, envId) {
  if (envId === 'all') return true;
  const lang = (item.language || '').toLowerCase();
  const envTag = item.guide?.envTag || '';
  if (envId === 'python') return lang === 'python';
  if (envId === 'bash') return lang === 'bash';
  if (envId === 'cpp_cuda') {
    return (
      lang === 'cpp' ||
      lang === 'cuda' ||
      /c\+\+|cuda|昇腾|ascend/i.test(envTag)
    );
  }
  return true;
}

function getLangLabel(language) {
  if (language === 'python') return 'PYTHON';
  if (language === 'cpp') return 'C++17';
  if (language === 'cuda') return 'CUDA C++';
  if (language === 'markdown') return 'MARKDOWN';
  return 'BASH';
}

export default function CodeVerifyQueueModal({
  isOpen,
  onClose,
  onJumpToLesson,
}) {
  const { isOwner } = useOwnerMode();
  const [verifyMap, setVerifyMap] = useState(() => loadCodeVerifyMap());
  const [statusTab, setStatusTab] = useState('queued'); // 'queued' | 'verified' | 'all'
  const [envFilter, setEnvFilter] = useState('all');
  const [copiedKey, setCopiedKey] = useState(null);

  const allCodeItems = useMemo(() => {
    const list = [];
    for (const stage of CURRICULUM_STAGES) {
      for (const lesson of stage.lessons || []) {
        let ordinal = 0;
        for (const block of lesson.blocks || []) {
          if (block && block.type === 'code') {
            ordinal += 1;
            const codeKey = `${lesson.id}#${ordinal}`;
            const guide =
              block.guide || getCurriculumCodeGuide(lesson.id, ordinal);
            const walkthrough = getCodeWalkthrough(codeKey);
            list.push({
              codeKey,
              lessonId: lesson.id,
              lessonTitle: lesson.title,
              stageTitle: stage.title,
              title: block.title || block.filename || `代码片段 ${codeKey}`,
              filename: block.filename || '',
              language: block.language || 'bash',
              code: block.code || '',
              guide,
              walkthrough,
            });
          }
        }
      }
    }
    return list;
  }, []);

  useEffect(() => {
    if (isOpen) {
      setVerifyMap(loadCodeVerifyMap());
    }
    const refresh = () => setVerifyMap(loadCodeVerifyMap());
    window.addEventListener(CODE_VERIFY_UPDATED_EVENT, refresh);
    window.addEventListener(CLOUD_HYDRATED_EVENT, refresh);
    return () => {
      window.removeEventListener(CODE_VERIFY_UPDATED_EVENT, refresh);
      window.removeEventListener(CLOUD_HYDRATED_EVENT, refresh);
    };
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose?.();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  const counts = useMemo(() => {
    let queued = 0;
    let verified = 0;
    for (const item of allCodeItems) {
      const st = verifyMap[item.codeKey]?.status;
      if (st === 'queued') queued += 1;
      else if (st === 'verified') verified += 1;
    }
    return { queued, verified, total: allCodeItems.length };
  }, [allCodeItems, verifyMap]);

  const filteredItems = useMemo(() => {
    return allCodeItems.filter((item) => {
      const st = verifyMap[item.codeKey]?.status || 'none';
      if (statusTab === 'queued' && st !== 'queued') return false;
      if (statusTab === 'verified' && st !== 'verified') return false;
      if (!matchesEnvFilter(item, envFilter)) return false;
      return true;
    });
  }, [allCodeItems, verifyMap, statusTab, envFilter]);

  if (!isOpen) return null;

  const handleCopy = async (item) => {
    const ok = await copyTextToClipboard(item.code);
    if (ok) {
      setCopiedKey(item.codeKey);
      setTimeout(() => {
        setCopiedKey((cur) => (cur === item.codeKey ? null : cur));
      }, 2000);
    }
  };

  const handleSetStatus = (codeKey, nextStatus) => {
    const nextMap = setCodeVerifyStatus(codeKey, nextStatus);
    setVerifyMap({ ...nextMap });
  };

  const handleJump = (lessonId) => {
    onJumpToLesson?.(lessonId);
    onClose?.();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/35 dark:bg-black/60 backdrop-blur-md"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="统一上机验证台"
        className="w-full max-w-4xl max-h-[88vh] rounded-panel border border-line/80 sn-glass-modal flex flex-col overflow-hidden animate-fade-in-up"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-6 py-4 border-b border-line-soft flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-accent/15 border border-accent/25 text-accent-fg flex items-center justify-center shrink-0">
              <Terminal className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-bold text-base text-fg tracking-[-0.015em]">
                统一上机验证台
              </h3>
              <p className="text-xs text-fg-muted">
                iPad 纯读先看懂拆解并标记待上机 → 回到电脑按环境集中复制跑通
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {!isOwner && (
              <span className="inline-flex items-center gap-1 h-7 px-2.5 rounded-full text-[11px] font-mono border border-line bg-well text-fg-subtle">
                <Lock className="w-3 h-3" />
                <span>访客只读</span>
              </span>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="关闭"
              className="sn-icon-btn"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Status Tabs + Environment Filter Bar */}
        <div className="px-6 py-3 border-b border-line-soft space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2.5">
            <div className="sn-segmented flex-wrap">
              <button
                type="button"
                onClick={() => setStatusTab('queued')}
                className={`sn-seg-btn inline-flex items-center gap-1.5 ${
                  statusTab === 'queued' ? 'sn-seg-btn-active' : ''
                }`}
              >
                <Clock className="w-3.5 h-3.5" />
                <span>待上机验证 ({counts.queued})</span>
              </button>
              <button
                type="button"
                onClick={() => setStatusTab('verified')}
                className={`sn-seg-btn inline-flex items-center gap-1.5 ${
                  statusTab === 'verified' ? 'sn-seg-btn-active' : ''
                }`}
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>已实机跑通 ({counts.verified})</span>
              </button>
              <button
                type="button"
                onClick={() => setStatusTab('all')}
                className={`sn-seg-btn inline-flex items-center gap-1.5 ${
                  statusTab === 'all' ? 'sn-seg-btn-active' : ''
                }`}
              >
                <span>全部代码 ({counts.total})</span>
              </button>
            </div>

            <div className="flex items-center gap-1.5 text-[11px] font-mono text-fg-subtle">
              <Filter className="w-3.5 h-3.5" />
              <span>当前展示 {filteredItems.length} 段</span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {ENV_FILTERS.map((env) => {
              const active = envFilter === env.id;
              return (
                <button
                  key={env.id}
                  type="button"
                  onClick={() => setEnvFilter(env.id)}
                  className={`px-2.5 py-1 rounded-full text-[11px] font-mono border transition-colors ${
                    active
                      ? 'bg-accent/15 border-accent/40 text-accent-fg font-semibold'
                      : 'bg-well border-line-soft text-fg-muted hover:text-fg hover:border-line'
                  }`}
                >
                  {env.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Item List */}
        <div className="p-5 overflow-y-auto space-y-3.5 flex-1">
          {filteredItems.length === 0 ? (
            <div className="py-14 px-4 text-center space-y-2.5 max-w-lg mx-auto">
              {statusTab === 'queued' && envFilter === 'all' ? (
                <>
                  <div className="w-10 h-10 rounded-full bg-well border border-line mx-auto flex items-center justify-center text-fg-subtle">
                    <Clock className="w-5 h-5" />
                  </div>
                  <p className="text-sm font-semibold text-fg">
                    暂无待上机代码
                  </p>
                  <p className="text-xs text-fg-muted leading-relaxed">
                    暂无待上机代码：在 iPad 阅读任意课程时，先看「先看懂代码」拆解，点代码框右上角「加入待上机」，回到电脑打开这里就能按环境集中跑通验证！
                  </p>
                </>
              ) : (
                <>
                  <p className="text-sm font-semibold text-fg">
                    当前筛选条件下暂无代码片段
                  </p>
                  <p className="text-xs text-fg-muted">
                    可切换上方状态标签或环境筛选查看其余代码。
                  </p>
                </>
              )}
            </div>
          ) : (
            filteredItems.map((item) => {
              const status = verifyMap[item.codeKey]?.status || 'none';
              const isCopied = copiedKey === item.codeKey;
              const watchText =
                item.walkthrough?.watch || item.guide?.verifyTip || '';
              const firstStep = item.guide?.steps?.[0] || '';

              return (
                <div
                  key={item.codeKey}
                  className="rounded-xl border border-line/80 bg-surface/75 p-4 space-y-3"
                >
                  {/* Card Top Meta */}
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-mono">
                        <span className="px-2 py-0.5 rounded-full bg-accent/12 text-accent-fg border border-accent/25 font-semibold">
                          {item.codeKey}
                        </span>
                        <span className="px-2 py-0.5 rounded-full bg-surface-2 text-fg-muted border border-line">
                          {getLangLabel(item.language)}
                        </span>
                        {item.guide?.envTag && (
                          <span className="px-2 py-0.5 rounded-full bg-well text-fg-subtle border border-line-soft">
                            {item.guide.envTag}
                          </span>
                        )}
                        {status === 'verified' && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-300 border border-emerald-500/30">
                            <CheckCircle2 className="w-3 h-3" />
                            <span>已跑通</span>
                          </span>
                        )}
                        {status === 'queued' && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/30">
                            <Clock className="w-3 h-3" />
                            <span>待上机</span>
                          </span>
                        )}
                      </div>

                      <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-0.5">
                        <h4 className="text-sm font-semibold text-fg">
                          {item.title}
                        </h4>
                        {item.filename && (
                          <code className="text-[11px] font-mono text-fg-subtle">
                            {item.filename}
                          </code>
                        )}
                      </div>

                      <div className="text-[11.5px] text-fg-subtle">
                        所属课程：{item.lessonId} {item.lessonTitle}
                      </div>
                    </div>

                    {/* Card Action Buttons */}
                    <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleCopy(item)}
                        className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11.5px] font-mono font-medium border transition-all active:scale-[0.97] ${
                          isCopied
                            ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-600 dark:text-emerald-300'
                            : 'bg-well border-line text-fg hover:border-line-strong'
                        }`}
                      >
                        {isCopied ? (
                          <>
                            <Check className="w-3.5 h-3.5" />
                            <span>已复制 ✓</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-3.5 h-3.5 text-accent-fg" />
                            <span>复制代码</span>
                          </>
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={() => handleJump(item.lessonId)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11.5px] font-mono font-medium border border-line bg-well text-fg-muted hover:text-fg hover:border-line-strong transition-colors"
                      >
                        <span>去本课</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>

                      {status === 'queued' ? (
                        <button
                          type="button"
                          onClick={() =>
                            handleSetStatus(item.codeKey, 'verified')
                          }
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11.5px] font-mono font-semibold border border-emerald-500/40 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-500/25 transition-colors"
                        >
                          <Check className="w-3.5 h-3.5" />
                          <span>标记已跑通</span>
                        </button>
                      ) : status === 'verified' ? (
                        <button
                          type="button"
                          onClick={() =>
                            handleSetStatus(item.codeKey, 'queued')
                          }
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11.5px] font-mono font-medium border border-amber-500/35 bg-amber-500/12 text-amber-700 dark:text-amber-300 hover:bg-amber-500/20 transition-colors"
                        >
                          <RotateCcw className="w-3.5 h-3.5" />
                          <span>放回待上机</span>
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() =>
                            handleSetStatus(item.codeKey, 'queued')
                          }
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11.5px] font-mono font-medium border border-accent/35 bg-accent/12 text-accent-fg hover:bg-accent/20 transition-colors"
                        >
                          <BookmarkPlus className="w-3.5 h-3.5" />
                          <span>加入待上机</span>
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Watch / Verify Tip */}
                  {watchText && (
                    <div className="rounded-lg border border-emerald-500/25 bg-emerald-500/[0.07] px-3 py-2 text-xs flex items-start gap-2 text-fg">
                      <Target className="w-3.5 h-3.5 text-emerald-500 dark:text-emerald-400 shrink-0 mt-0.5" />
                      <div className="min-w-0 flex-1 [overflow-wrap:anywhere]">
                        <span className="font-mono font-semibold text-emerald-700 dark:text-emerald-300 mr-1">
                          上机重点观察：
                        </span>
                        <span>{renderInlineCode(watchText)}</span>
                      </div>
                    </div>
                  )}

                  {/* Quick Step Snippet */}
                  {firstStep && (
                    <div className="text-[11.5px] text-fg-muted flex items-start gap-2 px-1">
                      <span className="shrink-0 font-mono text-[10.5px] px-1.5 py-0.5 rounded bg-surface-2 border border-line text-fg-subtle">
                        运行首步
                      </span>
                      <span className="min-w-0 flex-1 [overflow-wrap:anywhere]">
                        {renderInlineCode(firstStep)}
                      </span>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
