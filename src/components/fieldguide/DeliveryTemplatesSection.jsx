import React, { useState } from 'react';
import { FileText, Copy, Check, ChevronDown, ChevronUp } from 'lucide-react';
import { DELIVERY_TEMPLATES } from '../../data/fieldGuideData';
import { copyTextToClipboard } from '../CodeBlock';

export default function DeliveryTemplatesSection() {
  const [expandedMap, setExpandedMap] = useState({});
  const [copiedId, setCopiedId] = useState(null);

  const toggleExpand = (id) => {
    setExpandedMap((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const handleCopy = async (tpl) => {
    const ok = await copyTextToClipboard(tpl.markdown);
    if (ok) {
      setCopiedId(tpl.id);
      setTimeout(() => {
        setCopiedId((cur) => (cur === tpl.id ? null : cur));
      }, 2000);
    }
  };

  return (
    <section id="fg-templates" className="scroll-mt-20 space-y-6">
      <div className="sn-section-head">
        <div>
          <div className="sn-eyebrow text-accent-fg mb-1">
            04 / DELIVERY DOCUMENTS · 工程交付报告模板
          </div>
          <h2 className="sn-h2">4 份大厂实战交付报告，直接把学习变成简历作品</h2>
          <p className="sn-lead">
            每学完一个阶段，直接复制下方 Markdown 模板填入你的真机实测数据，沉淀到 GitHub 与作品集
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {DELIVERY_TEMPLATES.map((tpl) => {
          const isExpanded = Boolean(expandedMap[tpl.id]);
          const isCopied = copiedId === tpl.id;

          return (
            <div
              key={tpl.id}
              className="sn-card p-5 flex flex-col justify-between gap-4"
            >
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="space-y-1.5 min-w-0">
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-accent/10 border border-accent/25 text-[10.5px] font-mono font-semibold text-accent-fg">
                      <FileText className="w-3 h-3 shrink-0" />
                      <span>{tpl.code}</span>
                    </span>
                    <h3 className="text-[16px] font-bold text-fg leading-snug">
                      {tpl.title}
                    </h3>
                  </div>
                </div>

                <p className="text-[12.5px] text-fg-muted leading-relaxed">
                  {tpl.answers}
                </p>

                {/* Monospace Outline Preview or Full Markdown */}
                {!isExpanded ? (
                  <div className="bg-well border border-line-soft rounded-xl p-3 font-mono text-[11.5px] text-fg-body space-y-1 leading-relaxed">
                    {tpl.preview.map((line, idx) => (
                      <div key={idx} className="truncate sm:whitespace-normal">
                        {line}
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="bg-well border border-line-soft rounded-xl p-3.5 max-h-80 overflow-auto">
                    <pre className="m-0 font-mono text-[11.5px] text-fg-body whitespace-pre-wrap break-words leading-relaxed">
                      {tpl.markdown}
                    </pre>
                  </div>
                )}
              </div>

              <div className="pt-3 border-t border-line-soft flex flex-wrap items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => toggleExpand(tpl.id)}
                  className="sn-btn-ghost text-[12px] font-mono px-2.5"
                >
                  {isExpanded ? (
                    <>
                      <ChevronUp className="w-3.5 h-3.5" />
                      <span>收起预览</span>
                    </>
                  ) : (
                    <>
                      <ChevronDown className="w-3.5 h-3.5" />
                      <span>展开完整 Markdown</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => handleCopy(tpl)}
                  className={`inline-flex items-center gap-1.5 h-8 px-3.5 rounded-full text-[12px] font-mono font-semibold border transition-all active:scale-[0.97] ${
                    isCopied
                      ? 'bg-ok/15 border-ok/40 text-ok-fg'
                      : 'bg-surface-2 hover:bg-well border-line text-fg'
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
                      <span>复制模板</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
