// Replacement for Supabase Realtime. Every caller just re-fetches its table when
// "something changed", so polling while the tab is visible is equivalent.

export interface Subscription {
  unsubscribe: () => void;
}

const DEFAULT_INTERVAL_MS = 20_000;

// onTick takes an optional (always undefined) payload so existing
// `(payload) => refetch()` callbacks can be passed unchanged.
export function poll(onTick: (payload?: unknown) => void, intervalMs = DEFAULT_INTERVAL_MS): Subscription {
  const tick = () => {
    if (document.visibilityState === 'visible') onTick();
  };
  const timer = setInterval(tick, intervalMs);
  // Refresh right away when the user comes back to the tab.
  document.addEventListener('visibilitychange', tick);
  return {
    unsubscribe: () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', tick);
    },
  };
}
