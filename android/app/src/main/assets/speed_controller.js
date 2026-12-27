(() => {
  if (window.__linghunxzSpeedControllerInstalled) return;
  window.__linghunxzSpeedControllerInstalled = true;
  const state = { speed: 1, active: false };
  const originalRates = new WeakMap(), pausedByUs = new WeakSet();
  const managed = new Set();
  // LayaAir bridge: its documented main clock is exposed as Laya.timer.scale.
  let layaTimer = null;
  let layaBaseScale = 1;
  let layaLastAppliedScale = null;
  let layaLastAppliedMultiplier = 1;
  function findLayaTimer() {
    const candidates = [window.Laya, window.laya];
    for (const engine of candidates) {
      try {
        const timer = engine && engine.timer;
        if (timer && typeof timer.scale === 'number' && Number.isFinite(timer.scale)) {
          if (timer !== layaTimer) {
            layaTimer = timer;
            layaBaseScale = timer.scale;
            layaLastAppliedScale = null;
            layaLastAppliedMultiplier = 1;
          }
          return timer;
        }
      } catch (_) {}
    }
    return null;
  }
  const frameLayaStatus = new Map();
  function measureLayaScale(timer) {
    try {
      const delta = Number(timer && timer.delta);
      const unscaled = Number(timer && timer.unscaledDelta);
      if (Number.isFinite(delta) && Number.isFinite(unscaled) && unscaled > 0) {
        return delta / unscaled;
      }
    } catch (_) {}
    return null;
  }
  function applyLayaScale() {
    // The document-start bridge owns the engine clock. Do not apply the multiplier a second time here.
    const bridgeAvailable = typeof window.__lhxzApplySpeed === 'function';
    let bridgeTarget = null;
    if (bridgeAvailable) {
      try { bridgeTarget = window.__lhxzApplySpeed(state.speed, state.active); } catch (_) {}
    }
    const timer = findLayaTimer();
    if (timer && bridgeAvailable) {
      return {
        found: true,
        target: Number.isFinite(bridgeTarget) ? bridgeTarget : Number(timer.scale),
        measured: measureLayaScale(timer)
      };
    }
    if (timer) {
      try {
        const current = Number(timer.scale);
        const multiplier = state.active ? state.speed : 1;
        if (Number.isFinite(current)) {
          if (layaLastAppliedScale === null) {
            if (!state.active) layaBaseScale = current;
          } else if (Math.abs(current - layaLastAppliedScale) > 0.0001) {
            layaBaseScale = state.active
              ? current / Math.max(0.0001, layaLastAppliedMultiplier)
              : current;
          }
        }
        const target = layaBaseScale * multiplier;
        timer.scale = target;
        layaLastAppliedScale = target;
        layaLastAppliedMultiplier = multiplier;
        return { found: true, target, measured: measureLayaScale(timer) };
      } catch (_) {}
    }
    const frames = Array.from(frameLayaStatus.values()).filter(item => item && item.found);
    const measured = frames.find(item => Number.isFinite(item.measuredScale));
    return frames.length
      ? { found: true, target: measured && measured.targetScale, measured: measured && measured.measuredScale }
      : { found: false, target: null, measured: null };
  }
  window.addEventListener('message', event => {
    const data = event && event.data;
    if (data && data.__lhxzSpeedBridge === true && data.type === 'status' && typeof data.id === 'string') {
      frameLayaStatus.set(data.id, { found: !!data.found, targetScale: data.targetScale, measuredScale: data.measuredScale, updatedAt: Date.now() });
    }
  });
  const host = document.createElement('div');
  host.id = 'lhxz-speed-controller-host';
  host.style.cssText = 'all:initial;position:fixed;z-index:2147483647;top:12px;right:12px;pointer-events:none;will-change:transform;';
  (document.documentElement || document.body).appendChild(host);
  const root = host.attachShadow ? host.attachShadow({mode:'open'}) : host;
  const style = document.createElement('style');
  style.textContent = '*{box-sizing:border-box;font-family:-apple-system,BlinkMacSystemFont,"PingFang SC",Arial,sans-serif}.panel{width:218px;padding:11px 12px 10px;border:1px solid rgba(149,184,210,.28);border-radius:13px;color:#e9f4ff;background:linear-gradient(155deg,rgba(31,52,75,.97),rgba(13,27,45,.97));box-shadow:0 8px 24px rgba(0,0,0,.38);backdrop-filter:blur(12px);pointer-events:auto}.head{height:19px;display:flex;align-items:center;justify-content:space-between;font-size:12px;font-weight:700;letter-spacing:.3px;cursor:grab;touch-action:none;user-select:none}.collapse{border:0;background:transparent;color:#c6d8e8;font-size:18px;line-height:16px;padding:0 2px;cursor:pointer}.line{height:1px;background:rgba(181,211,235,.13);margin:7px 0 8px}.row{display:flex;align-items:center;justify-content:space-between;font-size:11px;color:#c7d5e2}.value{font-size:17px;font-weight:800;color:#70ead3;font-variant-numeric:tabular-nums}.control{display:flex;align-items:center;gap:7px;margin:7px 0 8px}.step{width:22px;height:22px;border:1px solid rgba(175,204,226,.18);border-radius:6px;background:#263f58;color:#e6f2fc;font-size:17px;line-height:18px;padding:0;cursor:pointer}input[type=range]{flex:1;min-width:0;height:4px;accent-color:#70ead3;cursor:pointer}.foot{display:flex;align-items:center;justify-content:space-between;gap:7px}.reset{border:0;background:transparent;color:#c5d7e6;font-size:10px;padding:6px 2px;white-space:nowrap;cursor:pointer}.toggle{border:0;border-radius:7px;padding:7px 12px;min-width:91px;color:#123c3a;background:linear-gradient(180deg,#8af2d9,#53d6bd);font-size:11px;font-weight:700;white-space:nowrap;cursor:pointer}.toggle.pause{color:#fff;background:linear-gradient(180deg,#6387a6,#456783)}.mini{pointer-events:auto;width:42px;touch-action:none;user-select:none;cursor:grab;height:42px;border:1px solid rgba(141,203,224,.45);border-radius:50%;color:#9ff5e2;background:linear-gradient(145deg,#284761,#10283f);font-size:20px;box-shadow:0 5px 15px rgba(0,0,0,.35);cursor:pointer}.hint{font-size:9px;color:#8ea8bb;margin-top:5px;min-height:11px}[hidden]{display:none!important}';
  root.appendChild(style);
  const panel = document.createElement('div');
  panel.className = 'panel';
  panel.innerHTML = '<div class="head"><span>⚡ 加速器</span><button class="collapse" aria-label="收起">−</button></div><div class="line"></div><div class="row"><span>加速倍率</span><span class="value">1.0×</span></div><div class="control"><button class="step minus" aria-label="降低倍率">−</button><input type="range" min="0.1" max="10" step="0.1" value="1" aria-label="调节倍率"><button class="step plus" aria-label="提高倍率">＋</button></div><div class="foot"><button class="reset">↻ 重置 1×</button><button class="toggle">开始加速</button></div><div class="hint">仅调整网页可识别的动画</div>';
  const mini = document.createElement('button');
  mini.className = 'mini'; mini.textContent = '⚡'; mini.setAttribute('aria-label','打开加速器');
  root.appendChild(panel); root.appendChild(mini);
  const value = panel.querySelector('.value'), slider = panel.querySelector('input');
  const toggle = panel.querySelector('.toggle'), hint = panel.querySelector('.hint');
  function collect() {
    try { return document.getAnimations({subtree:true}); }
    catch (_) { try { return document.getAnimations(); } catch (_) { return []; } }
  }
  function applyRate(animation) {
    if (!originalRates.has(animation)) originalRates.set(animation, animation.playbackRate || 1);
    if (animation.playState === 'paused' && !pausedByUs.has(animation)) return;
    try {
      animation.playbackRate = originalRates.get(animation) * state.speed;
      if (pausedByUs.has(animation)) { pausedByUs.delete(animation); animation.play(); }
      managed.add(animation);
    } catch (_) {}
  }
  function refresh() {
    const animations = collect();
    if (state.active) animations.forEach(applyRate);
    for (const animation of Array.from(managed)) {
      if (animation.playState === 'finished' || !animations.includes(animation)) managed.delete(animation);
    }
    const laya = applyLayaScale();
    const d = window.__lhxzDiagnostics;
    if (laya.found) {
      const targetText = Number.isFinite(laya.target) ? laya.target.toFixed(1) + '×' : (state.active ? state.speed.toFixed(1) + '×' : '1.0×');
      const measuredText = Number.isFinite(laya.measured) ? laya.measured.toFixed(2) + '×' : '采样中';
      hint.textContent = 'Laya时钟 目标 ' + targetText + '｜实测 ' + measuredText;
    } else if (animations.length) {
      hint.textContent = '网页动画 ' + animations.length + ' 项；倍率已作用于这些动画';
    } else if (d) {
      const canvasCount = document.querySelectorAll('canvas').length;
      hint.textContent = '标准动画 0｜RAF ' + d.rafFired + '｜定时器 ' + (d.timeoutFired + d.intervalFired) + '｜Canvas ' + canvasCount + '｜Worker ' + (d.workersCreated + d.sharedWorkersCreated);
    } else {
      hint.textContent = '诊断数据尚未就绪；未确认游戏动画机制';
    }
  }
  function render() {
    value.textContent = state.speed.toFixed(1) + '×'; slider.value = String(state.speed);
    toggle.textContent = state.active ? '暂停加速' : '开始加速';
    toggle.classList.toggle('pause', state.active);
    if (state.active) refresh();
  }
  function setSpeed(next) {
    state.speed = Math.max(0.1, Math.min(10, Math.round(next * 10) / 10));
    if (state.active) refresh(); render();
  }
  function pauseControlled() {
    for (const animation of managed) {
      try { if (animation.playState === 'running') { animation.pause(); pausedByUs.add(animation); } } catch (_) {}
    }
  }
  function restore() {
    for (const animation of managed) {
      try {
        if (originalRates.has(animation)) animation.playbackRate = originalRates.get(animation);
        if (pausedByUs.has(animation)) { pausedByUs.delete(animation); animation.play(); }
      } catch (_) {}
    }
    managed.clear();
  }
  let dragX = 0, dragY = 0, dragMoved = false;
  function enableDrag(target) {
    target.addEventListener('pointerdown', event => {
      if (event.button !== undefined && event.button !== 0) return;
      if (event.target && event.target.closest && event.target.closest('button.collapse')) return;
      const startX = event.clientX, startY = event.clientY;
      const originX = dragX, originY = dragY;
      dragMoved = false;
      try { target.setPointerCapture(event.pointerId); } catch (_) {}
      const move = moveEvent => {
        const dx = moveEvent.clientX - startX, dy = moveEvent.clientY - startY;
        if (Math.abs(dx) + Math.abs(dy) > 5) dragMoved = true;
        if (!dragMoved) return;
        const rect = host.getBoundingClientRect();
        const minX = -rect.left + dragX;
        const maxX = Math.max(minX, window.innerWidth - rect.right + dragX);
        const minY = -rect.top + dragY;
        const maxY = Math.max(minY, window.innerHeight - rect.bottom + dragY);
        dragX = Math.max(minX, Math.min(maxX, originX + dx));
        dragY = Math.max(minY, Math.min(maxY, originY + dy));
        host.style.transform = 'translate3d(' + dragX + 'px,' + dragY + 'px,0)';
        moveEvent.preventDefault();
      };
      const end = () => {
        target.removeEventListener('pointermove', move);
        target.removeEventListener('pointerup', end);
        target.removeEventListener('pointercancel', end);
      };
      target.addEventListener('pointermove', move);
      target.addEventListener('pointerup', end);
      target.addEventListener('pointercancel', end);
    });
  }
  enableDrag(mini);
  enableDrag(panel.querySelector('.head'));
  mini.addEventListener('click', event => {
    if (dragMoved) { event.preventDefault(); event.stopImmediatePropagation(); dragMoved = false; }
  }, true);
  panel.querySelector('.collapse').addEventListener('click', () => { panel.hidden = true; mini.hidden = false; });
  mini.addEventListener('click', () => { panel.hidden = false; mini.hidden = true; });
  panel.querySelector('.minus').addEventListener('click', () => setSpeed(state.speed - 1.0));
  panel.querySelector('.plus').addEventListener('click', () => setSpeed(state.speed + 1.0));
  slider.addEventListener('input', () => setSpeed(Number(slider.value)));
  panel.querySelector('.reset').addEventListener('click', () => { state.active = false; restore(); applyLayaScale(); setSpeed(1); });
  toggle.addEventListener('click', () => { state.active = !state.active; if (state.active) refresh(); else { pauseControlled(); applyLayaScale(); } render(); });
  // The game engine may initialize after the WebView's page-finished callback.
  setInterval(() => { if (findLayaTimer()) { applyLayaScale(); if (state.active) refresh(); } }, 500);
  panel.hidden = true; mini.hidden = false; render();
  setInterval(refresh, 700);
})();