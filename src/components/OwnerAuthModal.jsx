import React, { useState, useEffect } from 'react';
import {
  X,
  Lock,
  Unlock,
  Cloud,
  Upload,
  Download,
  CheckCircle2,
  AlertTriangle,
  Settings2,
  Loader2,
} from 'lucide-react';
import { useOwnerMode } from '../context/OwnerModeContext';
import { collectSyncedSnapshot } from '../utils/ownerSync';

function formatSyncTime(iso) {
  if (!iso) return '尚未同步';
  try {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return iso;
    const pad = (n) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
  } catch {
    return iso;
  }
}

export default function OwnerAuthModal() {
  const {
    isOwner,
    deviceRemembered,
    syncApiUrl,
    setSyncApiUrl,
    syncStatus,
    syncError,
    lastSyncedAt,
    revision,
    authModalOpen,
    setAuthModalOpen,
    unlockWithPassword,
    lockToReadOnly,
    pushNow,
    pullNow,
  } = useOwnerMode();

  const [password, setPassword] = useState('');
  const [rememberDevice, setRememberDevice] = useState(true);
  const [urlInput, setUrlInput] = useState(syncApiUrl);
  const [showUrlConfig, setShowUrlConfig] = useState(!syncApiUrl);
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState(null);

  useEffect(() => {
    if (!authModalOpen) return undefined;
    setUrlInput(syncApiUrl);
    setShowUrlConfig(!syncApiUrl);
    setPassword('');
    setRememberDevice(true);
    setFeedback(null);
    const onKey = (e) => {
      if (e.key === 'Escape') setAuthModalOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [authModalOpen, syncApiUrl, setAuthModalOpen]);

  if (!authModalOpen) return null;

  const localKeyCount = Object.keys(collectSyncedSnapshot()).length;

  const handleUnlock = async (e) => {
    e.preventDefault();
    if (!password.trim()) {
      setFeedback({ ok: false, msg: '请输入站长密码' });
      return;
    }
    setSubmitting(true);
    setFeedback(null);
    const res = await unlockWithPassword(password.trim(), urlInput.trim(), rememberDevice);
    setSubmitting(false);
    if (!res.ok) {
      setFeedback({ ok: false, msg: res.error || '密码校验失败' });
      return;
    }
    setPassword('');
    setFeedback({
      ok: true,
      msg:
        res.cloudRevision === 0
          ? '验证成功！已进入站长编辑模式（云端暂无记录，可点击下方“立即推送本机到云端”完成首次同步）。'
          : '验证成功！已切换为站长编辑模式，后续每次改动将自动同步到云端。',
    });
  };

  const handleManualPush = async () => {
    setSubmitting(true);
    setFeedback(null);
    const savedUrl = setSyncApiUrl(urlInput.trim());
    const res = await pushNow({ customUrl: savedUrl });
    setSubmitting(false);
    setFeedback(
      res.ok
        ? { ok: true, msg: `已成功推送 ${res.keyCount} 项进度到云端（版本 #${res.revision}），所有设备立即生效！` }
        : { ok: false, msg: res.error || '推送失败' }
    );
  };

  const handleManualPull = async () => {
    setSubmitting(true);
    setFeedback(null);
    const res = await pullNow({ silent: false, customUrl: urlInput.trim() });
    setSubmitting(false);
    setFeedback(
      res.ok
        ? { ok: true, msg: `已拉取云端最新进度（版本 #${res.revision}），页面状态已即时刷新！` }
        : { ok: false, msg: res.error || '拉取失败' }
    );
  };

  return (
    <div
      className="fixed inset-0 z-[65] flex items-center justify-center p-4 bg-black/40 dark:bg-black/65 backdrop-blur-md"
      onClick={() => setAuthModalOpen(false)}
    >
      <div
        role="dialog"
        aria-modal="true"
        className="w-full max-w-md rounded-panel border border-line/85 sn-glass-modal p-6 space-y-5 animate-fade-in-up"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span
              className={`w-9 h-9 rounded-xl border grid place-items-center ${
                isOwner
                  ? 'bg-ok/15 border-ok/35 text-ok-fg'
                  : 'bg-surface-2 border-line text-fg-muted'
              }`}
            >
              {isOwner ? <Unlock className="w-4 h-4" /> : <Lock className="w-4 h-4" />}
            </span>
            <div>
              <h3 className="font-bold text-[15px] text-fg leading-tight">
                {isOwner ? '站长编辑模式 · 云端同步已开启' : '访客只读模式 · 站长身份验证'}
              </h3>
              <p className="text-[11.5px] text-fg-subtle mt-0.5">
                {isOwner
                  ? '你的任何勾选与编辑都会自动同步到所有设备'
                  : '当前页面仅允许查看，输入密码即可切换为编辑模式'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setAuthModalOpen(false)}
            aria-label="关闭弹窗"
            className="sn-icon-btn"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Status Summary Pill */}
        <div className="sn-well p-3.5 space-y-1.5 text-[11.5px] font-mono">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-fg-muted">
              <Cloud className="w-3.5 h-3.5 text-accent-fg" />
              <span>云端同步状态</span>
            </span>
            <span
              className={`font-semibold ${
                syncStatus === 'synced'
                  ? 'text-ok-fg'
                  : syncStatus === 'syncing'
                  ? 'text-accent-fg'
                  : syncStatus === 'error'
                  ? 'text-danger-fg'
                  : 'text-amber-600 dark:text-amber-400'
              }`}
            >
              {syncStatus === 'synced'
                ? `已同步 (v${revision})`
                : syncStatus === 'syncing'
                ? '同步中...'
                : syncStatus === 'error'
                ? '同步异常'
                : syncStatus === 'unconfigured'
                ? '未配置 Worker 地址'
                : '就绪'}
            </span>
          </div>
          <div className="flex items-center justify-between gap-2 text-fg-subtle">
            <span>最近同步：{formatSyncTime(lastSyncedAt)}</span>
            <span>本机数据：{localKeyCount} 项</span>
          </div>
          {isOwner && (
            <div className="flex items-center justify-between gap-2 text-fg-subtle">
              <span>设备授权：</span>
              <span className={deviceRemembered ? 'text-ok-fg font-medium' : 'text-fg-muted'}>
                {deviceRemembered
                  ? '本机已记住 · 下次打开自动进入站长模式'
                  : '仅本次标签页有效'}
              </span>
            </div>
          )}
          {syncError && <div className="text-danger-fg pt-1">{syncError}</div>}
        </div>

        {/* Mode Body */}
        {!isOwner ? (
          <form onSubmit={handleUnlock} className="space-y-3.5">
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-fg block">
                站长密码（验证通过后切换为编辑模式）
              </label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoFocus
                placeholder="输入你在 Cloudflare Worker 设置的 OWNER_PASSWORD"
                className="w-full h-10 px-3.5 rounded-xl border border-line bg-well text-sm text-fg placeholder:text-fg-subtle focus:outline-none focus:ring-2 focus:ring-accent/40"
              />
            </div>

            <label className="flex items-center gap-2 text-xs text-fg-muted cursor-pointer select-none">
              <input
                type="checkbox"
                checked={rememberDevice}
                onChange={(e) => setRememberDevice(e.target.checked)}
                className="rounded border-line accent-[var(--accent)] w-3.5 h-3.5"
              />
              <span>记住本设备（下次打开自动进入站长模式，无需重复输密码）</span>
            </label>

            <div>
              <button
                type="button"
                onClick={() => setShowUrlConfig((v) => !v)}
                className="inline-flex items-center gap-1.5 text-[11.5px] text-fg-subtle hover:text-fg transition-colors"
              >
                <Settings2 className="w-3.5 h-3.5" />
                <span>{showUrlConfig ? '收起同步接口配置' : '配置 Cloudflare Worker 地址'}</span>
              </button>
              {showUrlConfig && (
                <div className="mt-2 space-y-1">
                  <input
                    type="text"
                    value={urlInput}
                    onChange={(e) => setUrlInput(e.target.value)}
                    placeholder="/api/sync 或 https://silicon-note-sync.你的子域.workers.dev"
                    className="w-full h-9 px-3 rounded-xl border border-line bg-well font-mono text-xs text-fg placeholder:text-fg-subtle focus:outline-none focus:ring-2 focus:ring-accent/40"
                  />
                  <p className="text-[11px] text-fg-subtle leading-relaxed">
                    默认线上走同源代理 <code className="font-mono">/api/sync</code>（国内 iPad 免梯子直连），本地自动直连 Cloudflare Worker；也可写入 GitHub Variable <code className="font-mono">VITE_SYNC_API_URL</code> 覆盖。
                  </p>
                </div>
              )}
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full h-10 rounded-xl bg-accent text-white text-xs font-semibold inline-flex items-center justify-center gap-2 hover:opacity-95 transition-opacity disabled:opacity-60"
            >
              {submitting ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Unlock className="w-4 h-4" />
              )}
              <span>{submitting ? '正在校验...' : '验证密码并切换为站长编辑模式'}</span>
            </button>
          </form>
        ) : (
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                disabled={submitting}
                onClick={handleManualPush}
                className="h-10 px-3 rounded-xl bg-accent text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 hover:opacity-95 transition-opacity disabled:opacity-60"
              >
                <Upload className="w-3.5 h-3.5" />
                <span>推送本机到云端</span>
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={handleManualPull}
                className="h-10 px-3 rounded-xl border border-line bg-well text-fg text-xs font-semibold inline-flex items-center justify-center gap-1.5 hover:bg-surface-2 transition-colors disabled:opacity-60"
              >
                <Download className="w-3.5 h-3.5" />
                <span>从云端拉取同步</span>
              </button>
            </div>

            <div>
              <button
                type="button"
                onClick={() => setShowUrlConfig((v) => !v)}
                className="inline-flex items-center gap-1.5 text-[11.5px] text-fg-subtle hover:text-fg transition-colors"
              >
                <Settings2 className="w-3.5 h-3.5" />
                <span>{showUrlConfig ? '收起同步接口配置' : '查看 / 修改 Worker 地址'}</span>
              </button>
              {showUrlConfig && (
                <div className="mt-2 flex gap-2">
                  <input
                    type="text"
                    value={urlInput}
                    onChange={(e) => setUrlInput(e.target.value)}
                    placeholder="/api/sync 或 https://silicon-note-sync.你的子域.workers.dev"
                    className="flex-1 h-9 px-3 rounded-xl border border-line bg-well font-mono text-xs text-fg focus:outline-none focus:ring-2 focus:ring-accent/40"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      const saved = setSyncApiUrl(urlInput);
                      setFeedback({
                        ok: Boolean(saved),
                        msg: saved
                          ? '已保存同步地址'
                          : '请输入有效的 https:// 地址或同源路径（如 /api/sync）',
                      });
                    }}
                    className="h-9 px-3 rounded-xl border border-line bg-surface-2 text-xs font-medium text-fg hover:bg-surface"
                  >
                    保存
                  </button>
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={lockToReadOnly}
              className="w-full h-10 rounded-xl border border-amber-500/35 bg-amber-500/10 text-amber-700 dark:text-amber-300 text-xs font-semibold inline-flex items-center justify-center gap-2 hover:bg-amber-500/15 transition-colors"
            >
              <Lock className="w-3.5 h-3.5" />
              <span>锁定并忘记本设备（切回访客只读模式）</span>
            </button>
          </div>
        )}

        {feedback && (
          <div
            className={`rounded-xl border p-3 flex items-start gap-2 text-xs leading-relaxed ${
              feedback.ok
                ? 'border-ok/40 bg-ok/10 text-ok-fg'
                : 'border-danger/40 bg-danger/10 text-danger-fg'
            }`}
          >
            {feedback.ok ? (
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
            ) : (
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
            )}
            <span>{feedback.msg}</span>
          </div>
        )}
      </div>
    </div>
  );
}
