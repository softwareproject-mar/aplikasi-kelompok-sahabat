const IDLE_EVENTS = ["mousedown", "keydown", "scroll", "touchstart"] as const;
const IDLE_MINUTES = 5;

export interface IdleTimeoutOptions {
  timeoutMs?: number;
  onTimeout: () => void;
}

export interface IdleTimeoutController {
  start: () => void;
  reset: () => void;
  stop: () => void;
}

/** Call when app/tab goes to background: stop countdown, record time. */
function onBackground(lastHiddenAtRef: { current: number | null }, clearTimer: () => void) {
  lastHiddenAtRef.current = Date.now();
  clearTimer();
}

/**
 * Call when app/tab comes to foreground: only trigger timeout if away >= timeoutMs.
 * Otherwise just (re)start the idle timer.
 */
function onForeground(
  lastHiddenAtRef: { current: number | null },
  timeoutMs: number,
  isStopped: () => boolean,
  onTimeout: () => void,
  handleActivity: () => void
) {
  const elapsed = lastHiddenAtRef.current !== null ? Date.now() - lastHiddenAtRef.current : 0;
  lastHiddenAtRef.current = null;
  if (elapsed >= timeoutMs && !isStopped()) {
    onTimeout();
    return;
  }
  handleActivity();
}

export function createIdleTimeout(options: IdleTimeoutOptions): IdleTimeoutController {
  const timeoutMs = options.timeoutMs ?? IDLE_MINUTES * 60 * 1000;
  const onTimeout = options.onTimeout;

  let timerId: ReturnType<typeof setTimeout> | null = null;
  const lastHiddenAtRef = { current: null as number | null };
  let isStopped = true;
  let removeAppListener: (() => void) | null = null;

  function clearTimer() {
    if (timerId !== null) {
      clearTimeout(timerId);
      timerId = null;
    }
  }

  function handleActivity() {
    if (isStopped) return;
    clearTimer();
    timerId = setTimeout(() => {
      timerId = null;
      onTimeout();
    }, timeoutMs);
  }

  function handleVisibilityChange() {
    if (typeof document === "undefined") return;
    if (document.visibilityState === "hidden") {
      onBackground(lastHiddenAtRef, clearTimer);
    } else if (document.visibilityState === "visible") {
      onForeground(lastHiddenAtRef, timeoutMs, () => isStopped, onTimeout, handleActivity);
    }
  }

  function addListeners() {
    IDLE_EVENTS.forEach((ev) => {
      document.addEventListener(ev, handleActivity, { capture: true });
    });
    document.addEventListener("visibilitychange", handleVisibilityChange);

    // Capacitor: app background/foreground (lebih andal di Android/iOS)
    import("@capacitor/app")
      .then(({ App }) =>
        App.addListener("appStateChange", ({ isActive }) => {
          if (isStopped) return;
          if (!isActive) {
            onBackground(lastHiddenAtRef, clearTimer);
          } else {
            onForeground(lastHiddenAtRef, timeoutMs, () => isStopped, onTimeout, handleActivity);
          }
        })
      )
      .then((handle) => {
        removeAppListener = () => handle.remove();
        if (isStopped) handle.remove();
      })
      .catch(() => {});
  }

  function removeListeners() {
    IDLE_EVENTS.forEach((ev) => {
      document.removeEventListener(ev, handleActivity, { capture: true });
    });
    document.removeEventListener("visibilitychange", handleVisibilityChange);
    removeAppListener?.();
    removeAppListener = null;
  }

  return {
    start() {
      if (!isStopped) return;
      isStopped = false;
      addListeners();
      handleActivity();
    },
    reset() {
      if (isStopped) return;
      handleActivity();
    },
    stop() {
      isStopped = true;
      clearTimer();
      removeListeners();
      lastHiddenAtRef.current = null;
    },
  };
}
