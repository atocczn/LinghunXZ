(() => {
  if (window.__lhxzDiagnosticsInstalled) return;
  window.__lhxzDiagnosticsInstalled = true;
  const d = window.__lhxzDiagnostics = {
    rafRegistered: 0, rafFired: 0, rafLastInterval: 0, rafAvgInterval: 0,
    timeoutRegistered: 0, timeoutFired: 0, intervalRegistered: 0, intervalFired: 0,
    workersCreated: 0, sharedWorkersCreated: 0, lastFrameAt: 0
  };
  const nativeRAF = window.requestAnimationFrame;
  if (typeof nativeRAF === 'function') {
    window.requestAnimationFrame = function(callback) {
      d.rafRegistered++;
      return nativeRAF.call(this, function(timestamp) {
        d.rafFired++;
        if (d.lastFrameAt) {
          const delta = timestamp - d.lastFrameAt;
          d.rafLastInterval = Math.round(delta * 10) / 10;
          d.rafAvgInterval = Math.round((d.rafAvgInterval * 0.9 + delta * 0.1) * 10) / 10;
        }
        d.lastFrameAt = timestamp;
        return callback(timestamp);
      });
    };
  }
  const nativeTimeout = window.setTimeout;
  if (typeof nativeTimeout === 'function') {
    window.setTimeout = function(callback, delay, ...args) {
      d.timeoutRegistered++;
      if (typeof callback !== 'function') return nativeTimeout.call(this, callback, delay, ...args);
      return nativeTimeout.call(this, function(...cbArgs) {
        d.timeoutFired++;
        return callback.apply(this, cbArgs);
      }, delay, ...args);
    };
  }
  const nativeInterval = window.setInterval;
  if (typeof nativeInterval === 'function') {
    window.setInterval = function(callback, delay, ...args) {
      d.intervalRegistered++;
      if (typeof callback !== 'function') return nativeInterval.call(this, callback, delay, ...args);
      return nativeInterval.call(this, function(...cbArgs) {
        d.intervalFired++;
        return callback.apply(this, cbArgs);
      }, delay, ...args);
    };
  }
  try {
    if (typeof window.Worker === 'function') {
      const NativeWorker = window.Worker;
      window.Worker = new Proxy(NativeWorker, {
        construct(target, args) {
          d.workersCreated++;
          return Reflect.construct(target, args);
        }
      });
    }
  } catch (_) {}
  try {
    if (typeof window.SharedWorker === 'function') {
      const NativeSharedWorker = window.SharedWorker;
      window.SharedWorker = new Proxy(NativeSharedWorker, {
        construct(target, args) {
          d.sharedWorkersCreated++;
          return Reflect.construct(target, args);
        }
      });
    }
  } catch (_) {}
})();