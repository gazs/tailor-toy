// Standalone diagnostic page only. No persistence or telemetry.
(() => {
  const panel = document.createElement('pre');
  panel.style.cssText = 'position:fixed;top:env(safe-area-inset-top,0);left:2px;right:2px;margin:4px;padding:6px;color:white;background:#132923d9;font:12px/1.3 monospace;white-space:pre-wrap;pointer-events:none;z-index:10000';
  document.body.append(panel);
  const flags = new URLSearchParams(location.search);
  const state = { worker: 'starting', geometry: '', graphics: '', error: '' };
  let step = 0, draws = 0, lastStep = 0;
  let mode = flags.has('js') ? 'JS' : flags.has('pace') ? 'Paced' : 'Live';
  const seconds = () => (performance.now() / 1000).toFixed(1);
  function show() {
    panel.textContent = [
      mode + ' · ' + seconds() + 's · steps ' + step + ' · draws ' + draws,
      state.worker, state.geometry, state.graphics, state.error,
    ].filter(Boolean).join('\n');
  }
  function fail(error) { state.error = String(error).slice(0, 180); show(); }
  addEventListener('error', e => fail(e.message + ' ' + e.lineno + '/' + e.colno));
  addEventListener('unhandledrejection', e => fail(e.reason));
  function extent(p, scale) {
    let lo=Infinity, hi=-Infinity, radius=0;
    for (let i=0;i<p.length;i+=3) {
      lo=Math.min(lo,p[i+1]); hi=Math.max(hi,p[i+1]);
      radius=Math.max(radius,Math.abs(p[i]), Math.abs(p[i+2]));
    }
    return [lo,hi,radius].map(v => (v*scale).toFixed(1)).join('/');
  }
  window.Worker = class extends Worker {
    constructor(...args) {
      super(...args);
      this.addEventListener('message', ({data}) => {
        if (data.type !== 'positions') return;
        step++;
        if (data.diagnostics.backend && !flags.has('pace')) mode = data.diagnostics.backend === 'wasm' ? 'WASM' : 'JS';
        if (data.diagnostics.retriedStep) state.error = 'Retried step ' + data.diagnostics.retriedStep + ' in TypeScript';
        state.worker = 'Solver cm ' + extent(data.positions,100) + ' v ' + data.diagnostics.maxSpeed.toPrecision(3);
      });
      this.addEventListener('error', e => fail('Worker ' + e.message));
    }
    postMessage(m,...args) {
      if (m.type === 'init') {
        if (flags.has('js')) m.setup.factorBackend = 'typescript';
        state.worker = 'Mesh ' + m.setup.start.length/3;
      }
      if (m.type === 'stepAndPositions' && flags.has('pace')) {
        setTimeout(() => super.postMessage(m,...args),150);
      } else super.postMessage(m,...args);
    }
  };
  const gl = WebGL2RenderingContext.prototype;
  // The default jacket view draws the form first, then the shell, flaps
  // and buttons. Ignore the offscreen layer map and small hardware draws.
  const upload = gl.bufferData, draw = gl.drawElements, clear=gl.clear;
  let uploaded = false, frame = false, defaultBuffer = true;
  let pending, result = 'pending';
  const bind = gl.bindFramebuffer;
  gl.bindFramebuffer = function(t, b) {
    defaultBuffer = !b;
    return bind.apply(this, arguments);
  };
  gl.clear = function() {
    if (defaultBuffer) { uploaded = false; frame = true; }
    return clear.apply(this, arguments);
  };
  // First large dynamic attribute is the shell position stream in inches.
  function geometry(p) {
    if (!uploaded && p.length > 3000) {
      uploaded = true;
      state.geometry = 'Upload cm ' + extent(p, 2.54);
    }
  }
  gl.bufferData = function(t, p, u) {
    if (t === this.ARRAY_BUFFER && u === this.STREAM_DRAW) geometry(p);
    return upload.apply(this, arguments);
  };
  const sub = gl.bufferSubData;
  gl.bufferSubData = function(t, offset, p) {
    if (t === this.ARRAY_BUFFER && !offset) geometry(p);
    return sub.apply(this, arguments);
  };
  // Poll asynchronously so the last frame is measured even after settlement.
  function poll(context, query, at) {
    if (context.isContextLost()) { pending = null; fail('WebGL context lost'); return; }
    if (!context.getQueryParameter(query, context.QUERY_RESULT_AVAILABLE)) {
      requestAnimationFrame(() => poll(context, query, at));
      return;
    }
    const visible = context.getQueryParameter(query, context.QUERY_RESULT);
    result = (visible ? 'yes' : 'no') + ' at step ' + at;
    context.deleteQuery(query);
    pending = null;
    state.graphics = 'Cloth step ' + lastStep + ' · pixels ' + result;
  }
  gl.drawElements = function(t, n) {
    if (!defaultBuffer) return draw.apply(this, arguments);
    if (frame) {
      frame = false;
      draws++;
      return draw.apply(this, arguments);
    }
    if (n < 10000) return draw.apply(this, arguments);
    lastStep = step;
    const target = this.ANY_SAMPLES_PASSED;
    const query = !pending && this.createQuery();
    if (query) this.beginQuery(target, query);
    draw.apply(this, arguments);
    if (query) {
      this.endQuery(target);
      pending = query;
      const at = step;
      requestAnimationFrame(() => poll(this, query, at));
    }
    state.graphics = 'Cloth step ' + lastStep + ' · pixels ' + result;
    const err = this.getError();
    if (err) fail('WebGL ' + err);
  };
  setInterval(show, 250);
  show();
})();
