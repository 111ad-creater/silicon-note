import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  BookOpenText,
  ChevronDown,
  ChevronUp,
  Cpu,
  ExternalLink,
  FlaskConical,
  HelpCircle,
  Infinity as InfinityIcon,
} from 'lucide-react';
import { CURRICULUM_STAGES } from '../../data/curriculum';
import { LAB_TABS } from '../../data/labCatalog';
import { normalizeSafeUrl } from '../../utils/resourcesStorage';

function Quad({ icon: Icon, label, tone = 'neutral', children }) {
  return (
    <div className="bg-surface/95 dark:bg-surface/90 p-4 sm:p-5 space-y-2.5">
      <div
        className={`flex items-center gap-1.5 text-[11.5px] font-semibold ${
          tone === 'danger' ? 'text-danger-fg' : 'text-fg-muted'
        }`}
      >
        <Icon className="w-3.5 h-3.5 shrink-0" />
        <span>{label}</span>
      </div>
      <div className="text-[13px] leading-6 text-fg">{children}</div>
    </div>
  );
}

export default function PrincipalDeepDivePanel({
  id = 'principal-deep-dive',
  pillar,
  currentLessonId,
  readingLens = 'principal',
  onChangeReadingLens,
  onVerticalJump,
  onNavigateLab,
}) {
  const [openHints, setOpenHints] = useState({});

  useEffect(() => {
    setOpenHints({});
  }, [pillar?.id, currentLessonId]);

  const lessonTitleMap = useMemo(() => {
    const map = {};
    CURRICULUM_STAGES.forEach((stage) => {
      (stage.lessons || []).forEach((lesson) => {
        map[lesson.id] = lesson.title.replace(/^\d+\.\d+\s*/, '');
      });
    });
    return map;
  }, []);

  const labMap = useMemo(() => {
    const map = {};
    LAB_TABS.forEach((lab) => {
      map[lab.id] = {
        ...lab,
        numShort: lab.number.replace('Lab ', 'L'),
      };
    });
    return map;
  }, []);

  if (!pillar?.principalDeepDive) return null;

  const dd = pillar.principalDeepDive;
  const openQuestions = Array.isArray(dd.openQuestions) ? dd.openQuestions : [];
  const entryPoints = Array.isArray(dd.entryPoints) ? dd.entryPoints : [];
  const principalLessonIds = (pillar.layers?.principal?.lessonIds || []).filter(
    (lid) => lid !== currentLessonId
  );
  const principalLabId = pillar.layers?.principal?.coreLabId;
  const principalLab = principalLabId ? labMap[principalLabId] : null;

  if (readingLens !== 'principal') {
    return (
      <button
        type="button"
        onClick={() => onChangeReadingLens?.('principal')}
        className="max-w-wide-zh w-full flex flex-wrap items-center justify-between gap-3 min-h-[3rem] px-4 py-2.5 rounded-xl border border-dashed border-depth-3/35 bg-depth-3/[0.04] text-[13px] text-fg-muted hover:text-fg hover:border-depth-3/55 transition-colors text-left"
      >
        <span className="inline-flex items-center gap-2 min-w-0">
          <InfinityIcon className="w-4 h-4 text-depth-3-fg shrink-0" />
          <span className="truncate">
            顶尖深潜 · 本支柱「{pillar.shortTitle}」含微架构极限、生产反例与{' '}
            {openQuestions.length} 个开放设计问题
          </span>
        </span>
        <span className="text-[12px] font-medium text-depth-3-fg shrink-0">
          切到顶尖视角 →
        </span>
      </button>
    );
  }

  return (
    <section
      id={id}
      aria-labelledby="pdd-title"
      className="max-w-wide-zh relative overflow-hidden rounded-2xl border border-depth-3/30 bg-gradient-to-b from-depth-3/[0.09] via-depth-3/[0.03] to-transparent scroll-mt-24"
    >
      <span
        aria-hidden="true"
        className="absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-depth-2/0 via-depth-3 to-depth-2/0"
      />

      {/* Header */}
      <header className="flex items-start justify-between gap-4 px-5 sm:px-6 pt-5">
        <div className="space-y-1">
          <div className="sn-eyebrow text-depth-3-fg inline-flex items-center gap-1.5">
            <InfinityIcon className="w-3.5 h-3.5 shrink-0" />
            <span>
              PRINCIPAL DEEP DIVE · {pillar.code} {pillar.title} · 顶尖深水区纵向延伸
            </span>
          </div>
          <h3 id="pdd-title" className="text-[17px] font-bold text-fg leading-snug">
            {dd.title}
          </h3>
        </div>
        <span className="shrink-0 text-[11px] font-mono text-fg-subtle">
          {pillar.code}
        </span>
      </header>

      {/* Hairline 2×2 Quad Grid */}
      <div className="grid sm:grid-cols-2 gap-px mt-4 bg-depth-3/15 border-t border-depth-3/15">
        {/* Quad 1: Hardware Limit */}
        <Quad icon={Cpu} label="微架构与物理极限">
          <p className="text-fg-muted leading-6">{dd.hardwareLimit}</p>
        </Quad>

        {/* Quad 2: Production Counter-Example */}
        <Quad icon={AlertTriangle} label="真实生产反例与隐蔽陷阱" tone="danger">
          {dd.counterExample && (
            <div className="space-y-2">
              <div className="font-semibold text-fg">{dd.counterExample.title}</div>
              <div className="space-y-1 text-[12.5px] leading-5 text-fg-muted">
                <p>
                  <strong className="text-fg font-medium">现象（Scenario）：</strong>
                  {dd.counterExample.scenario}
                </p>
                <p>
                  <strong className="text-danger-fg font-medium">底层根因（Mechanism）：</strong>
                  {dd.counterExample.mechanism}
                </p>
              </div>
            </div>
          )}
        </Quad>

        {/* Quad 3: Papers & Repos */}
        <Quad icon={BookOpenText} label="论文与源码入口">
          <ul className="space-y-2.5">
            {entryPoints.map((ep, idx) => {
              const urlRes = normalizeSafeUrl(ep.url, { allowEmpty: true });
              const safeUrl = urlRes.ok ? urlRes.url : '';
              return (
                <li key={idx} className="space-y-0.5">
                  <div className="flex items-start gap-2">
                    <span className="mt-0.5 px-1.5 py-0.5 rounded bg-surface-2 border border-line-soft font-mono text-[10px] uppercase text-fg-subtle shrink-0">
                      {ep.kind || 'REF'}
                    </span>
                    {safeUrl ? (
                      <a
                        href={safeUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 font-medium text-[12.5px] text-accent-fg hover:underline break-words"
                      >
                        <span>{ep.label}</span>
                        <ExternalLink className="w-3 h-3 shrink-0" />
                      </a>
                    ) : (
                      <span className="font-medium text-[12.5px] text-fg">{ep.label}</span>
                    )}
                  </div>
                  {ep.focus && (
                    <p className="text-[12px] leading-5 text-fg-muted pl-1">
                      {ep.focus}
                    </p>
                  )}
                </li>
              );
            })}
          </ul>
        </Quad>

        {/* Quad 4: Open Design Questions */}
        <Quad icon={HelpCircle} label="首席架构师开放设计题">
          <ol className="space-y-3">
            {openQuestions.map((q, i) => {
              const isHintOpen = Boolean(openHints[i]);
              return (
                <li key={i} className="space-y-1.5">
                  <div className="grid grid-cols-[1.6rem_1fr] gap-1 text-[12.5px] leading-6 text-fg">
                    <span className="font-mono text-[11px] font-semibold text-depth-3-fg pt-0.5">
                      Q{i + 1}
                    </span>
                    <span>{q.question}</span>
                  </div>
                  {q.architectHint && (
                    <div className="pl-7 space-y-1.5">
                      <button
                        type="button"
                        onClick={() =>
                          setOpenHints((prev) => ({ ...prev, [i]: !prev[i] }))
                        }
                        aria-expanded={isHintOpen}
                        className="inline-flex items-center gap-1 text-[11.5px] font-medium text-depth-3-fg hover:underline"
                      >
                        <span>{isHintOpen ? '收起架构师思考线索' : '查看架构师思考线索'}</span>
                        {isHintOpen ? (
                          <ChevronUp className="w-3 h-3" />
                        ) : (
                          <ChevronDown className="w-3 h-3" />
                        )}
                      </button>
                      {isHintOpen && (
                        <div className="rounded-lg border border-depth-3/25 bg-depth-3/[0.06] px-3 py-2 text-[12px] leading-5 text-fg-muted">
                          {q.architectHint}
                        </div>
                      )}
                    </div>
                  )}
                </li>
              );
            })}
          </ol>
        </Quad>
      </div>

      {/* Footer Strip */}
      {(principalLessonIds.length > 0 || principalLab) && (
        <div className="px-5 sm:px-6 py-3 border-t border-depth-3/15 bg-surface/80 flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex flex-wrap items-center gap-1.5">
            {principalLessonIds.length > 0 && (
              <>
                <span className="text-[11px] font-mono text-fg-subtle mr-1">
                  本支柱其余顶尖课：
                </span>
                {principalLessonIds.map((lid) => (
                  <button
                    key={lid}
                    type="button"
                    onClick={() => onVerticalJump?.(lid, 'principal')}
                    className="inline-flex items-center gap-1 h-7 px-2.5 rounded-lg border border-line-soft bg-well text-[12px] text-fg hover:border-depth-3/40 hover:text-depth-3-fg transition-colors"
                  >
                    <span className="font-mono text-[11px]">{lid}</span>
                    <span className="truncate max-w-[11rem]">
                      {lessonTitleMap[lid] || lid}
                    </span>
                    <ArrowRight className="w-3 h-3 shrink-0" />
                  </button>
                ))}
              </>
            )}
          </div>

          {principalLab && (
            <button
              type="button"
              onClick={() => onNavigateLab?.(principalLab.id)}
              className="inline-flex items-center gap-1.5 h-7 px-2.5 rounded-lg border border-depth-3/30 bg-depth-3/10 text-[11.5px] font-medium text-depth-3-fg hover:bg-depth-3/15 transition-colors ml-auto"
            >
              <FlaskConical className="w-3.5 h-3.5" />
              <span>{principalLab.numShort} · {principalLab.shortTitle} ↗</span>
            </button>
          )}
        </div>
      )}
    </section>
  );
}
