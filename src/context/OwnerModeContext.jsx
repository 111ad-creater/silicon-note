import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  useRef,
} from 'react';
import { Lock } from 'lucide-react';
import {
  LOCAL_SYNC_DIRTY_EVENT,
  OWNER_BLOCKED_EVENT,
  getSyncApiUrl,
  saveSyncApiUrl,
  getOwnerSessionToken,
  isDeviceRemembered,
  setOwnerSessionToken,
  clearOwnerSessionToken,
  collectSyncedSnapshot,
  applyCloudSnapshot,
  verifyOwnerPasswordApi,
  pullCloudStateApi,
  pushCloudStateApi,
  emitOwnerBlocked,
} from '../utils/ownerSync';

const OwnerModeContext = createContext(null);

export function OwnerModeProvider({ children }) {
  const [syncApiUrl, setSyncApiUrlState] = useState(() => getSyncApiUrl());
  const [isOwner, setIsOwner] = useState(() => Boolean(getOwnerSessionToken()));
  const [deviceRemembered, setDeviceRemembered] = useState(() => isDeviceRemembered());
  const [syncStatus, setSyncStatus] = useState(() =>
    getSyncApiUrl() ? 'idle' : 'unconfigured'
  ); // 'idle' | 'syncing' | 'synced' | 'error' | 'unconfigured'
  const [syncError, setSyncError] = useState('');
  const [lastSyncedAt, setLastSyncedAt] = useState(null);
  const [revision, setRevision] = useState(0);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [toast, setToast] = useState(null);

  const debounceRef = useRef(null);
  const lastPullTsRef = useRef(0);
  const toastTimerRef = useRef(null);
  const revisionRef = useRef(0);
  const isOwnerRef = useRef(isOwner);
  isOwnerRef.current = isOwner;

  const showBlockedToast = useCallback((actionLabel) => {
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    setToast({
      message: `当前为访客只读模式，无法${actionLabel || '修改内容'}`,
    });
    toastTimerRef.current = setTimeout(() => setToast(null), 4200);
  }, []);

  const updateSyncApiUrl = useCallback((nextUrl) => {
    const saved = saveSyncApiUrl(nextUrl);
    setSyncApiUrlState(saved);
    setSyncStatus(saved ? 'idle' : 'unconfigured');
    setSyncError('');
    return saved;
  }, []);

  const pullNow = useCallback(
    async ({ silent = false, customUrl = '' } = {}) => {
      const targetUrl = customUrl ? saveSyncApiUrl(customUrl) : syncApiUrl;
      if (!targetUrl) {
        setSyncStatus('unconfigured');
        return { ok: false, unconfigured: true };
      }
      if (!silent) setSyncStatus('syncing');
      setSyncError('');
      const res = await pullCloudStateApi(targetUrl);
      if (!res.ok) {
        if (!silent) {
          setSyncStatus('error');
          setSyncError(res.error || '云端拉取失败');
        }
        return res;
      }
      lastPullTsRef.current = Date.now();
      const hasData = res.data && Object.keys(res.data).length > 0;
      const isSilentOwnerPull = isOwnerRef.current && silent;
      const shouldApply = isSilentOwnerPull
        ? res.revision > 0 && res.revision >= revisionRef.current
        : true;

      if (!isSilentOwnerPull || res.revision >= revisionRef.current) {
        revisionRef.current = res.revision;
        setRevision(res.revision);
        setLastSyncedAt(res.updatedAt);
      }
      if (shouldApply && hasData) {
        applyCloudSnapshot(res.data);
      }
      setSyncStatus('synced');
      return res;
    },
    [syncApiUrl]
  );

  const pushNow = useCallback(
    async ({ customUrl = '', tokenOverride = '' } = {}) => {
      const targetUrl = customUrl || syncApiUrl;
      const token = tokenOverride || getOwnerSessionToken();
      if (!targetUrl) {
        setSyncStatus('unconfigured');
        return { ok: false, error: '尚未配置同步地址' };
      }
      if (!token) {
        isOwnerRef.current = false;
        setIsOwner(false);
        setDeviceRemembered(false);
        return { ok: false, error: '请先输入站长密码解锁' };
      }
      setSyncStatus('syncing');
      setSyncError('');
      const snapshot = collectSyncedSnapshot();
      const res = await pushCloudStateApi(targetUrl, token, snapshot);
      if (!res.ok) {
        if (res.unauthorized) {
          clearOwnerSessionToken();
          isOwnerRef.current = false;
          setIsOwner(false);
          setDeviceRemembered(false);
        }
        setSyncStatus('error');
        setSyncError(res.error || '云端同步失败');
        return res;
      }
      revisionRef.current = res.revision;
      setRevision(res.revision);
      setLastSyncedAt(res.updatedAt);
      setSyncStatus('synced');
      return res;
    },
    [syncApiUrl]
  );

  const unlockWithPassword = useCallback(
    async (password, customUrl = '', rememberDevice = true) => {
      const targetUrl = customUrl ? updateSyncApiUrl(customUrl) : syncApiUrl;
      if (!targetUrl) {
        return { ok: false, error: '请先填写 Cloudflare Worker 同步地址' };
      }
      const res = await verifyOwnerPasswordApi(targetUrl, password);
      if (!res.ok) {
        return res;
      }
      setOwnerSessionToken(password, { rememberDevice });
      isOwnerRef.current = true;
      setIsOwner(true);
      setDeviceRemembered(Boolean(rememberDevice));
      setToast(null);

      // Unlocking on a fresh device: pull existing cloud progress if cloud has data and local is empty
      const cloud = await pullCloudStateApi(targetUrl);
      if (cloud.ok) {
        revisionRef.current = cloud.revision;
        setRevision(cloud.revision);
        setLastSyncedAt(cloud.updatedAt);
        const localSnap = collectSyncedSnapshot();
        const localHasProgress = Object.keys(localSnap).length > 0;
        if (cloud.revision > 0 && Object.keys(cloud.data).length > 0) {
          if (!localHasProgress) {
            applyCloudSnapshot(cloud.data);
          }
        }
        setSyncStatus('synced');
      }
      return { ok: true, cloudRevision: cloud.ok ? cloud.revision : 0 };
    },
    [syncApiUrl, updateSyncApiUrl]
  );

  const lockToReadOnly = useCallback(() => {
    if (debounceRef.current) {
      clearTimeout(debounceRef.current);
      debounceRef.current = null;
    }
    clearOwnerSessionToken();
    isOwnerRef.current = false;
    setIsOwner(false);
    setDeviceRemembered(false);
    setAuthModalOpen(false);
    // Pull canonical cloud state when returning to read-only mode
    pullNow({ silent: true });
  }, [pullNow]);

  const requireOwnerAction = useCallback(
    (actionLabel = '修改内容') => {
      if (isOwner) return true;
      emitOwnerBlocked(actionLabel);
      return false;
    },
    [isOwner]
  );

  // Initial mount: pull cloud progress & silently verify remembered device token in background
  useEffect(() => {
    if (!syncApiUrl) return undefined;
    let cancelled = false;
    pullNow({ silent: true });
    const token = getOwnerSessionToken();
    if (token) {
      verifyOwnerPasswordApi(syncApiUrl, token).then((res) => {
        if (cancelled) return;
        const rejected =
          !res.ok &&
          (res.unauthorized ||
            res.error?.includes('密码') ||
            /invalid|unauthorized|forbidden/i.test(res.error || ''));
        if (rejected) {
          clearOwnerSessionToken();
          isOwnerRef.current = false;
          setIsOwner(false);
          setDeviceRemembered(false);
        }
      });
    }
    return () => {
      cancelled = true;
    };
  }, [syncApiUrl, pullNow]);

  // Auto-refresh when returning to the tab for both visitors and owner devices (throttled to 12s)
  useEffect(() => {
    const onVis = () => {
      if (
        document.visibilityState === 'visible' &&
        syncApiUrl &&
        !debounceRef.current &&
        Date.now() - lastPullTsRef.current > 12000
      ) {
        pullNow({ silent: true });
      }
    };
    document.addEventListener('visibilitychange', onVis);
    return () => document.removeEventListener('visibilitychange', onVis);
  }, [syncApiUrl, pullNow]);

  // Auto-push debounced whenever owner modifies any synced key
  useEffect(() => {
    const onDirty = () => {
      if (!isOwner || !syncApiUrl) return;
      if (debounceRef.current) clearTimeout(debounceRef.current);
      setSyncStatus('syncing');
      debounceRef.current = setTimeout(() => {
        debounceRef.current = null;
        pushNow();
      }, 800);
    };
    const onBlocked = (e) => {
      showBlockedToast(e?.detail?.actionLabel);
    };
    window.addEventListener(LOCAL_SYNC_DIRTY_EVENT, onDirty);
    window.addEventListener(OWNER_BLOCKED_EVENT, onBlocked);
    return () => {
      window.removeEventListener(LOCAL_SYNC_DIRTY_EVENT, onDirty);
      window.removeEventListener(OWNER_BLOCKED_EVENT, onBlocked);
      if (debounceRef.current) {
        clearTimeout(debounceRef.current);
        debounceRef.current = null;
      }
    };
  }, [isOwner, syncApiUrl, pushNow, showBlockedToast]);

  return (
    <OwnerModeContext.Provider
      value={{
        isOwner,
        deviceRemembered,
        syncApiUrl,
        setSyncApiUrl: updateSyncApiUrl,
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
        requireOwnerAction,
      }}
    >
      {children}

      {/* Floating Read-Only Guard Toast */}
      {toast && (
        <div className="fixed bottom-5 left-1/2 -translate-x-1/2 z-[70] px-4 w-full max-w-md pointer-events-none">
          <div className="pointer-events-auto rounded-full border border-line/85 sn-glass-modal shadow-lg px-4 py-2.5 flex items-center justify-between gap-3 text-xs animate-fade-in-up">
            <span className="inline-flex items-center gap-2 text-fg font-medium min-w-0">
              <Lock className="w-3.5 h-3.5 text-amber-500 shrink-0" />
              <span className="truncate">{toast.message}</span>
            </span>
            <button
              type="button"
              onClick={() => {
                setToast(null);
                setAuthModalOpen(true);
              }}
              className="shrink-0 h-7 px-3 rounded-full bg-accent text-white font-semibold text-[11px] hover:opacity-90 transition-opacity"
            >
              密码解锁
            </button>
          </div>
        </div>
      )}
    </OwnerModeContext.Provider>
  );
}

export function useOwnerMode() {
  const ctx = useContext(OwnerModeContext);
  if (!ctx) {
    return {
      isOwner: false,
      deviceRemembered: false,
      syncApiUrl: '',
      setSyncApiUrl: () => '',
      syncStatus: 'unconfigured',
      syncError: '',
      lastSyncedAt: null,
      revision: 0,
      authModalOpen: false,
      setAuthModalOpen: () => {},
      unlockWithPassword: async () => ({ ok: false, error: 'Context missing' }),
      lockToReadOnly: () => {},
      pushNow: async () => ({ ok: false }),
      pullNow: async () => ({ ok: false }),
      requireOwnerAction: () => false,
    };
  }
  return ctx;
}
