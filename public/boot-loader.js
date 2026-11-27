/*
 * Start-up loader controller. Runs before the app bundle.
 *
 * Progress creeps toward 90% while the app downloads, then completes when the
 * app dispatches "app:ready" on document (src/main.tsx). It stays up for a
 * short minimum so it never just flickers, and gives up after a timeout so a
 * broken app is never hidden behind it forever.
 */
(() => {
  const root = document.getElementById('boot-loader');
  if (!root) return;

  const html = document.documentElement;

  // Home page only (see boot-gate.js): on every other page, drop it at once.
  if (html.classList.contains('bl-skip')) {
    root.remove();
    return;
  }
  const bar = root.querySelector('.bl-bar');
  const pct = root.querySelector('.bl-pct');
  const log = root.querySelector('.bl-log');
  const clock = root.querySelector('[data-bl-clock]');
  const latency = root.querySelector('[data-bl-latency]');
  const coords = root.querySelector('[data-bl-coords]');

  const reducedMotion = globalThis.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const MIN_VISIBLE_MS = reducedMotion ? 300 : 1800;
  const GIVE_UP_MS = 12000;
  const started = performance.now();

  html.classList.add('bl-active');

  const steps = [
    ['> boot', 'jetstream-express/web'],
    ['> resolving edge node', 'LHR-01', 'ok'],
    ['> tls handshake', 'TLS1.3', 'ok'],
    ['> loading route graph', '214 lanes', 'ok'],
    ['> syncing tracking index', 'live', 'ok'],
    ['> calibrating ETA model', 'v4.2', 'ok'],
    ['> mounting interface', '', 'ok'],
  ];

  function addLine(parts, accent) {
    if (!log) return;
    const li = document.createElement('li');
    const [label, value, status] = parts;
    li.append(label + (value ? ' ' : ''));
    if (value) {
      const v = document.createElement('span');
      v.className = accent ? 'bl-accent' : '';
      v.textContent = value;
      li.append(v);
    }
    if (status) {
      const s = document.createElement('span');
      s.className = 'bl-ok';
      s.textContent = ' … ' + status;
      li.append(s);
    }
    log.append(li);
    while (log.children.length > 3) log.firstElementChild.remove();
  }

  let progress = 2;
  let stepIndex = 0;
  let ready = false;
  let finished = false;

  function render() {
    if (bar) bar.style.transform = 'scaleX(' + Math.max(0.02, progress / 100) + ')';
    if (pct) pct.textContent = String(Math.round(progress)).padStart(3, '0') + '%';
  }

  function pad(n) {
    return String(n).padStart(2, '0');
  }

  function tickTelemetry() {
    const now = new Date();
    if (clock) {
      clock.textContent =
        pad(now.getUTCHours()) +
        ':' +
        pad(now.getUTCMinutes()) +
        ':' +
        pad(now.getUTCSeconds()) +
        ' UTC';
    }
    if (latency) latency.textContent = 'RTT ' + (12 + Math.floor(Math.random() * 9)) + 'ms';
    if (coords) {
      const t = (performance.now() - started) / 4000;
      const lat = 51.47 + Math.sin(t) * 0.8;
      const lon = -0.4543 + t * 1.7;
      coords.textContent =
        Math.abs(lat).toFixed(4) +
        '° ' +
        (lat >= 0 ? 'N' : 'S') +
        '  ' +
        Math.abs(lon).toFixed(4) +
        '° ' +
        (lon >= 0 ? 'E' : 'W');
    }
  }

  addLine(steps[stepIndex++]);
  render();
  tickTelemetry();

  const progressTimer = setInterval(() => {
    // Ease toward 90% while waiting; the last 10% belongs to "ready".
    const target = ready ? 100 : 90;
    progress += (target - progress) * (ready ? 0.35 : 0.045);
    if (ready && progress > 99.5) progress = 100;
    render();
  }, 60);

  const logTimer = setInterval(
    () => {
      if (stepIndex < steps.length - 1) addLine(steps[stepIndex++]);
    },
    reducedMotion ? 600 : 260,
  );

  const telemetryTimer = setInterval(tickTelemetry, 250);

  function finish() {
    if (finished) return;
    finished = true;
    clearInterval(logTimer);
    while (stepIndex < steps.length) addLine(steps[stepIndex++]);
    addLine(['> all systems nominal', 'READY'], true);
    ready = true;

    const done = () => {
      clearInterval(progressTimer);
      clearInterval(telemetryTimer);
      progress = 100;
      render();
      root.classList.add('is-done');
      html.classList.remove('bl-active');
      root.setAttribute('aria-busy', 'false');
      const remove = () => root.remove();
      root.addEventListener('transitionend', remove, { once: true });
      setTimeout(remove, 900);
    };
    setTimeout(done, reducedMotion ? 50 : 420);
  }

  function onReady() {
    const wait = Math.max(0, MIN_VISIBLE_MS - (performance.now() - started));
    setTimeout(finish, wait);
  }

  document.addEventListener('app:ready', onReady, { once: true });
  setTimeout(finish, GIVE_UP_MS);
})();
