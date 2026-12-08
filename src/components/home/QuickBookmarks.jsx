import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowUpRight,
  Code2,
  FileText,
  Globe,
  Star,
  StickyNote,
  Wrench,
} from 'lucide-react';
import {
  RESOURCES_UPDATED_EVENT,
  getDisplayHost,
  loadResources,
  normalizeSafeUrl,
  sortResources,
} from '../../utils/resourcesStorage';
import { RESOURCE_KIND_MAP } from '../../data/seedResources';

const KIND_ICONS = {
  site: Globe,
  note: StickyNote,
  paper: FileText,
  repo: Code2,
  tool: Wrench,
};

export default function QuickBookmarks({ onNavigate }) {
  const [items, setItems] = useState(() => loadResources());

  useEffect(() => {
    const sync = () => setItems(loadResources());
    window.addEventListener(RESOURCES_UPDATED_EVENT, sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener(RESOURCES_UPDATED_EVENT, sync);
      window.removeEventListener('storage', sync);
    };
  }, []);

  const { visibleItems, isPinnedMode, pinnedCount } = useMemo(() => {
    const sorted = sortResources(items, 'pinned_updated');
    const pinned = sorted.filter((r) => r.pinned);
    if (pinned.length > 0) {
      return {
        visibleItems: pinned.slice(0, 4),
        isPinnedMode: true,
        pinnedCount: pinned.length,
      };
    }
    return {
      visibleItems: sorted.slice(0, 4),
      isPinnedMode: false,
      pinnedCount: 0,
    };
  }, [items]);

  return (
    <div className="sn-card p-5 space-y-3">
      <div className="flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 sn-eyebrow text-warn-fg">
          <Star className="w-3 h-3 fill-current" />
          <span>
            {isPinnedMode
              ? `好站速达 · 置顶 (${pinnedCount})`
              : '好站速达 · 最近收藏'}
          </span>
        </span>
        <button
          type="button"
          onClick={() => onNavigate?.('resources')}
          className="text-[12px] font-medium text-accent-fg hover:underline shrink-0"
        >
          管理全部好站笔记 →
        </button>
      </div>

      {visibleItems.length > 0 ? (
        <div className="rounded-2xl border border-line-soft bg-well divide-y divide-line-soft overflow-hidden">
          {visibleItems.map((r) => {
            const Icon = KIND_ICONS[r.kind] || Globe;
            const kindLabel = RESOURCE_KIND_MAP[r.kind]?.shortLabel || '网站';
            const safeCheck = normalizeSafeUrl(r.url, { allowEmpty: true });
            const safeUrl = safeCheck.ok ? safeCheck.url : '';
            const subtitle = safeUrl
              ? getDisplayHost(safeUrl)
              : `${kindLabel} · 本地个人笔记`;

            if (safeUrl) {
              return (
                <a
                  key={r.id}
                  href={safeUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  title={r.note || r.title}
                  className="group flex items-center gap-3 h-12 px-3.5 hover:bg-surface-2/70 transition-colors active:bg-surface-2"
                >
                  <span className="w-7 h-7 rounded-lg bg-surface border border-line-soft grid place-items-center text-fg-subtle group-hover:text-accent-fg transition-colors shrink-0">
                    <Icon className="w-3.5 h-3.5" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-[13px] font-medium text-fg truncate">
                      {r.title}
                    </span>
                    <span className="block text-[11px] font-mono text-fg-subtle truncate">
                      {subtitle}
                    </span>
                  </span>
                  <ArrowUpRight className="w-3.5 h-3.5 text-fg-subtle opacity-50 group-hover:opacity-100 group-hover:text-accent-fg transition-all shrink-0" />
                </a>
              );
            }

            return (
              <button
                key={r.id}
                type="button"
                onClick={() => onNavigate?.('resources')}
                title={r.note || r.title}
                className="group w-full flex items-center gap-3 h-12 px-3.5 hover:bg-surface-2/70 text-left transition-colors active:bg-surface-2"
              >
                <span className="w-7 h-7 rounded-lg bg-surface border border-line-soft grid place-items-center text-fg-subtle group-hover:text-warn-fg transition-colors shrink-0">
                  <Icon className="w-3.5 h-3.5" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-[13px] font-medium text-fg truncate">
                    {r.title}
                  </span>
                  <span className="block text-[11px] font-mono text-fg-subtle truncate">
                    {subtitle}
                  </span>
                </span>
                <ArrowUpRight className="w-3.5 h-3.5 text-fg-subtle opacity-50 group-hover:opacity-100 group-hover:text-warn-fg transition-all shrink-0" />
              </button>
            );
          })}
        </div>
      ) : (
        <div className="rounded-xl border border-dashed border-line-soft bg-well/60 px-4 py-5 text-center text-xs text-fg-subtle">
          还没有收藏好站或笔记 — 点击右上角「管理全部好站笔记」添加或恢复推荐
        </div>
      )}
    </div>
  );
}
