import React, { useState, useEffect } from 'react';
import { X, Download, Upload, CheckCircle2, AlertTriangle, Database, Bookmark, Lock } from 'lucide-react';
import {
  exportAllSiliconNoteData,
  importAllSiliconNoteData,
} from '../utils/activityStore';
import {
  STORAGE_RESOURCES_KEY,
  STORAGE_DISMISSED_SEEDS_KEY,
  RESOURCES_UPDATED_EVENT,
  getResourcesBackupStats,
} from '../utils/resourcesStorage';
import { useOwnerMode } from '../context/OwnerModeContext';
import { notifySyncedStorageChanged } from '../utils/ownerSync';

export default function DataBackupModal({ isOpen, onClose }) {
  const { isOwner, syncApiUrl, requireOwnerAction, pushNow } = useOwnerMode();
  const [status, setStatus] = useState(null); // { ok: boolean, msg: string }
  const [resStats, setResStats] = useState(null);

  useEffect(() => {
    if (!isOpen) return undefined;
    setResStats(getResourcesBackupStats());
    const handleKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    const refreshStats = () => setResStats(getResourcesBackupStats());
    window.addEventListener('keydown', handleKey);
    window.addEventListener(RESOURCES_UPDATED_EVENT, refreshStats);
    return () => {
      window.removeEventListener('keydown', handleKey);
      window.removeEventListener(RESOURCES_UPDATED_EVENT, refreshStats);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleExport = () => {
    const payload = exportAllSiliconNoteData();
    // Explicitly ensure resources & dismissed-seeds keys are included if present in localStorage
    [STORAGE_RESOURCES_KEY, STORAGE_DISMISSED_SEEDS_KEY].forEach((key) => {
      try {
        const val = localStorage.getItem(key);
        if (val !== null && !(key in payload.data)) {
          payload.data[key] = val;
        }
      } catch {
        // ignore storage errors
      }
    });

    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `silicon-note-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setStatus({
      ok: true,
      msg: `已导出 ${Object.keys(payload.data).length} 项本地学习进度、好站笔记与错题记录！`,
    });
  };

  const handleImport = (e) => {
    if (!requireOwnerAction('导入 JSON 恢复覆盖数据')) {
      if (e?.target) e.target.value = '';
      return;
    }
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async () => {
      try {
        const json = JSON.parse(String(reader.result || ''));
        const count = importAllSiliconNoteData(json);

        // Explicitly restore & broadcast resources updates when present in backup
        const hasResourceKeys = [STORAGE_RESOURCES_KEY, STORAGE_DISMISSED_SEEDS_KEY].some(
          (k) => typeof json?.data?.[k] === 'string'
        );
        if (hasResourceKeys) {
          [STORAGE_RESOURCES_KEY, STORAGE_DISMISSED_SEEDS_KEY].forEach((key) => {
            if (typeof json.data[key] === 'string') {
              localStorage.setItem(key, json.data[key]);
            }
          });
        }
        window.dispatchEvent(new Event(RESOURCES_UPDATED_EVENT));
        setResStats(getResourcesBackupStats());
        notifySyncedStorageChanged();

        if (syncApiUrl) {
          await pushNow();
        }

        setStatus({
          ok: true,
          msg: `成功恢复 ${count} 项本地学习与好站笔记数据！1 秒后自动刷新页面生效。`,
        });
        setTimeout(() => window.location.reload(), 1000);
      } catch (err) {
        setStatus({
          ok: false,
          msg: err?.message || '备份文件解析失败，请确认选择正确的 JSON 文件。',
        });
      }
    };
    reader.readAsText(file);
  };

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/35 dark:bg-black/60 backdrop-blur-md"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        className="w-full max-w-lg rounded-panel border border-line/80 sn-glass-modal p-6 space-y-5 animate-fade-in-up"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Database className="w-5 h-5 text-accent-fg" />
            <h3 className="font-bold text-base text-fg">
              跨设备学习数据备份与同步（PC ↔ iPad）
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="关闭备份弹窗"
            className="sn-icon-btn"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <p className="text-xs text-fg-muted leading-relaxed">
          将当前浏览器保存的 69 课掌握进度、简历蓝图、好站与个人笔记收藏（含自建链接、备注与置顶状态）、训练营 L0~L6 打卡记录、校内 CMOS/806 进度、学习热力图与智能错题本打包为一个 JSON 文件，实现本地导出备份或跨设备恢复同步。
        </p>

        {resStats && (
          <div className="sn-well p-3 space-y-1">
            <div className="flex items-center gap-1.5 text-[11.5px] font-mono text-fg">
              <Bookmark className="w-3.5 h-3.5 text-ok-fg shrink-0" />
              <span>
                当前已收录 {resStats.totalActive} 条好站笔记（自建 {resStats.customCount} · 已改备注/置顶 {resStats.editedSeedCount}
                {resStats.dismissedCount > 0 ? ` · 已隐藏默认 ${resStats.dismissedCount}` : ''}）
              </span>
            </div>
            <div className="text-[10.5px] font-mono text-fg-subtle pl-5">
              备份自动同步 {STORAGE_RESOURCES_KEY} 与 {STORAGE_DISMISSED_SEEDS_KEY}
            </div>
          </div>
        )}

        <div className="grid sm:grid-cols-2 gap-3">
          <button
            type="button"
            onClick={handleExport}
            className="flex items-center justify-center gap-2 px-4 py-3 rounded-xl text-xs font-bold bg-sky-500 hover:bg-sky-400 text-slate-950 transition-colors"
          >
            <Download className="w-4 h-4" />
            <span>导出学习数据 JSON</span>
          </button>

          {isOwner ? (
            <label className="flex items-center justify-center gap-2 px-4 py-3 rounded-xl text-xs font-bold border border-ok/40 bg-ok/15 hover:bg-ok/25 text-ok-fg cursor-pointer transition-colors">
              <Upload className="w-4 h-4" />
              <span>导入 JSON 恢复同步</span>
              <input type="file" accept=".json" onChange={handleImport} className="hidden" />
            </label>
          ) : (
            <button
              type="button"
              onClick={() => requireOwnerAction('导入 JSON 恢复覆盖数据')}
              className="flex items-center justify-center gap-2 px-4 py-3 rounded-xl text-xs font-bold border border-line bg-well text-fg-subtle hover:border-line-strong transition-colors"
            >
              <Lock className="w-4 h-4" />
              <span>仅站长可导入恢复</span>
            </button>
          )}
        </div>

        {status && (
          <div
            className={`rounded-xl border p-3 flex items-center gap-2 text-xs ${
              status.ok
                ? 'border-ok/40 bg-ok/10 text-ok-fg'
                : 'border-danger/40 bg-danger/10 text-danger-fg'
            }`}
          >
            {status.ok ? (
              <CheckCircle2 className="w-4 h-4 shrink-0" />
            ) : (
              <AlertTriangle className="w-4 h-4 shrink-0" />
            )}
            <span>{status.msg}</span>
          </div>
        )}
      </div>
    </div>
  );
}
