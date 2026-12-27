(() => {
  if (window.__lhxzFrameBridgeInstalled) return;
  window.__lhxzFrameBridgeInstalled = true;
  let speed = 1;
  let active = false;
  let timerRef = null;
  let baseScale = 1;
  let lastAppliedScale = null;
  let lastAppliedMultiplier = 1;
  let frameId = location.origin + "|" + location.pathname + "|" + Math.random().toString(36).slice(2);
  let lastFound = false;

  function findTimer() {
    for (const engine of [window.Laya, window.laya]) {
      try {
        const timer = engine && engine.timer;
        if (timer && typeof timer.scale === "number" && Number.isFinite(timer.scale)) {
          if (timer !== timerRef) {
            timerRef = timer;
            baseScale = timer.scale;
            lastAppliedScale = null;
            lastAppliedMultiplier = 1;
          }
          return timer;
        }
      } catch (_) {}
    }
    return null;
  }

  function apply() {
    const timer = findTimer();
    if (!timer) return null;
    try {
      const current = Number(timer.scale);
      const multiplier = active ? speed : 1;
      if (Number.isFinite(current)) {
        if (lastAppliedScale === null) {
          if (!active) baseScale = current;
        } else if (Math.abs(current - lastAppliedScale) > 0.0001) {
          // Preserve game-side clock changes instead of repeatedly forcing a stale baseline.
          baseScale = active ? current / Math.max(0.0001, lastAppliedMultiplier) : current;
        }
      }
      const target = baseScale * multiplier;
      timer.scale = target;
      lastAppliedScale = target;
      lastAppliedMultiplier = multiplier;
      return target;
    } catch (_) { return null; }
  }

  function measureScale(timer) {
    try {
      const delta = Number(timer && timer.delta);
      const unscaled = Number(timer && timer.unscaledDelta);
      if (Number.isFinite(delta) && Number.isFinite(unscaled) && unscaled > 0) {
        return delta / unscaled;
      }
    } catch (_) {}
    return null;
  }

  function forwardToChildren(data) {
    try {
      for (const frame of document.querySelectorAll("iframe")) {
        try { frame.contentWindow.postMessage(data, "*"); } catch (_) {}
      }
    } catch (_) {}
  }

  window.__lhxzApplySpeed = (nextSpeed, nextActive) => {
    speed = Math.max(0.1, Math.min(10, Number(nextSpeed) || 1));
    active = !!nextActive;
    const appliedScale = apply();
    const message = { __lhxzSpeedBridge: true, type: "speed", speed, active };
    forwardToChildren(message);
    return appliedScale;
  };

  window.addEventListener("message", event => {
    const data = event && event.data;
    if (!data || data.__lhxzSpeedBridge !== true) return;
    if (data.type === "speed") {
      speed = Math.max(0.1, Math.min(10, Number(data.speed) || 1));
      active = !!data.active;
      apply();
      forwardToChildren(data);
    } else if (data.type === "status") {
      if (window.parent !== window) {
        try { window.parent.postMessage(data, "*"); } catch (_) {}
      }
    }
  });

  setInterval(() => {
    const timer = findTimer();
    const found = !!timer;
    const targetScale = apply();
    const measuredScale = timer ? measureScale(timer) : null;
    if (found !== lastFound || window.parent !== window) {
      lastFound = found;
      if (window.parent !== window) {
        try {
          window.parent.postMessage({
            __lhxzSpeedBridge: true,
            type: "status",
            id: frameId,
            found,
            targetScale,
            measuredScale
          }, "*");
        } catch (_) {}
      }
    }
  }, 500);
})();