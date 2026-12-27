(() => {
  if (window.__lhxzFrameBridgeInstalled) return;
  window.__lhxzFrameBridgeInstalled = true;
  let speed = 1;
  let active = false;
  let timerRef = null;
  let baseScale = 1;
  let frameId = location.origin + "|" + location.pathname + "|" + Math.random().toString(36).slice(2);
  let lastFound = false;

  function findTimer() {
    for (const engine of [window.Laya, window.laya]) {
      try {
        const timer = engine && engine.timer;
        if (timer && typeof timer.scale === "number" && Number.isFinite(timer.scale)) {
          if (timer !== timerRef) {
            timerRef = timer;
            baseScale = timer.scale || 1;
          }
          return timer;
        }
      } catch (_) {}
    }
    return null;
  }

  function apply() {
    const timer = findTimer();
    if (!timer) return false;
    try {
      timer.scale = active ? baseScale * speed : baseScale;
      return true;
    } catch (_) { return false; }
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
    apply();
    const message = { __lhxzSpeedBridge: true, type: "speed", speed, active };
    forwardToChildren(message);
    return !!timerRef;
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
    const found = !!findTimer();
    apply();
    if (found !== lastFound || window.parent !== window) {
      lastFound = found;
      if (window.parent !== window) {
        try {
          window.parent.postMessage({
            __lhxzSpeedBridge: true,
            type: "status",
            id: frameId,
            found
          }, "*");
        } catch (_) {}
      }
    }
  }, 500);
})();