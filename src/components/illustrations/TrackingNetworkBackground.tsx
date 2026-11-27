import { generateTrackingNumber } from '@jetstream-express/shared';
import { useEffect, useRef } from 'react';
import { cn } from '../../lib/cn';

/**
 * Decorative, animated "network operations" map drawn on a canvas: cargo hubs,
 * shipping lanes, and parcels travelling between them with live tracking tags
 * (a JTS number, a status that changes en route, and progress).
 *
 * Purely visual: aria-hidden, no pointer events, paused when off screen or the
 * tab is hidden, a single still frame when the visitor prefers reduced motion.
 * Colours come from the theme tokens, so light and dark mode both match.
 */

interface Hub {
  code: string;
  x: number; // 0..1 of width
  y: number; // 0..1 of height
  pulse: number;
}

interface Packet {
  route: number;
  t: number;
  speed: number;
  reverse: boolean;
  tag: { trackingNumber: string } | null;
}

const HUBS: Hub[] = [
  { code: 'LAX', x: 0.06, y: 0.42 },
  { code: 'JFK', x: 0.25, y: 0.3 },
  { code: 'GRU', x: 0.33, y: 0.84 },
  { code: 'LHR', x: 0.46, y: 0.22 },
  { code: 'FRA', x: 0.54, y: 0.34 },
  { code: 'LOS', x: 0.5, y: 0.7 },
  { code: 'DXB', x: 0.64, y: 0.52 },
  { code: 'JNB', x: 0.6, y: 0.88 },
  { code: 'SIN', x: 0.78, y: 0.7 },
  { code: 'HKG', x: 0.82, y: 0.44 },
  { code: 'NRT', x: 0.92, y: 0.28 },
  { code: 'SYD', x: 0.94, y: 0.86 },
].map((h) => ({ ...h, pulse: 0 }));

const ROUTES: [number, number][] = [
  [0, 1],
  [1, 3],
  [1, 2],
  [3, 4],
  [4, 6],
  [3, 5],
  [5, 7],
  [6, 8],
  [6, 9],
  [9, 10],
  [8, 11],
  [4, 9],
  [2, 5],
  [6, 7],
  [0, 10],
  [8, 9],
];

const STAGES = [
  { until: 0.12, label: 'DEPARTED' },
  { until: 0.8, label: 'IN TRANSIT' },
  { until: 0.97, label: 'ARRIVING' },
  { until: 1.01, label: 'DELIVERED' },
];

const PACKET_COUNT = 11;
const TAGGED = 4;
const MONO = "'IBM Plex Mono', ui-monospace, Consolas, monospace";

const randomIndex = (max: number) => Math.floor(Math.random() * max);

function newPacket(tagged: boolean, spread = false): Packet {
  return {
    route: randomIndex(ROUTES.length),
    t: spread ? Math.random() * 0.9 : 0,
    speed: 0.035 + Math.random() * 0.05, // route lengths per second
    reverse: Math.random() < 0.5,
    tag: tagged ? { trackingNumber: generateTrackingNumber(randomIndex) } : null,
  };
}

function readTheme() {
  const css = getComputedStyle(document.documentElement);
  const get = (name: string, fallback: string) => css.getPropertyValue(name).trim() || fallback;
  return {
    ink: get('--color-ink', '#0b1626'),
    sky: get('--color-sky', '#38bdf8'),
    signal: get('--color-signal', '#ff5a1f'),
    dark: document.documentElement.classList.contains('dark'),
  };
}

export function TrackingNetworkBackground({ className }: { className?: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let theme = readTheme();
    let width = 0;
    let height = 0;
    let frame = 0;
    let visible = true;
    let last = performance.now();
    let clock = 0; // seconds of animation
    const hubs = HUBS.map((h) => ({ ...h }));
    const packets = Array.from({ length: PACKET_COUNT }, (_, i) => newPacket(i < TAGGED, true));

    // ── geometry ───────────────────────────────────────────────────────────
    const hubXY = (h: Hub) => [h.x * width, h.y * height] as const;

    function routeControl(a: Hub, b: Hub) {
      const [ax, ay] = hubXY(a);
      const [bx, by] = hubXY(b);
      const mx = (ax + bx) / 2;
      const my = (ay + by) / 2;
      const dx = bx - ax;
      const dy = by - ay;
      const len = Math.hypot(dx, dy) || 1;
      // Bow every lane "upward" like a great-circle arc.
      const sign = dx >= 0 ? -1 : 1;
      const bow = len * 0.22;
      return {
        ax,
        ay,
        bx,
        by,
        cx: mx + (sign * dy * bow) / len,
        cy: my - (Math.abs(dx) * bow) / len,
      };
    }

    function pointOn(routeIndex: number, t: number, reverse: boolean) {
      const [i, j] = ROUTES[routeIndex]!;
      const { ax, ay, bx, by, cx, cy } = routeControl(hubs[i]!, hubs[j]!);
      const u = reverse ? 1 - t : t;
      const v = 1 - u;
      return [
        v * v * ax + 2 * v * u * cx + u * u * bx,
        v * v * ay + 2 * v * u * cy + u * u * by,
      ] as const;
    }

    // ── drawing ────────────────────────────────────────────────────────────
    function drawGrid() {
      ctx!.save();
      ctx!.strokeStyle = theme.ink;
      ctx!.globalAlpha = theme.dark ? 0.05 : 0.07;
      ctx!.lineWidth = 1;
      ctx!.beginPath();
      const step = 40;
      for (let x = (width % step) / 2; x < width; x += step) {
        ctx!.moveTo(Math.round(x) + 0.5, 0);
        ctx!.lineTo(Math.round(x) + 0.5, height);
      }
      for (let y = (height % step) / 2; y < height; y += step) {
        ctx!.moveTo(0, Math.round(y) + 0.5);
        ctx!.lineTo(width, Math.round(y) + 0.5);
      }
      ctx!.stroke();
      ctx!.restore();
    }

    function drawRoutes() {
      ctx!.save();
      ctx!.strokeStyle = theme.ink;
      ctx!.lineWidth = 1;
      ctx!.setLineDash([2, 6]);
      ctx!.lineDashOffset = -clock * 14;
      ctx!.globalAlpha = theme.dark ? 0.28 : 0.3;
      for (const [i, j] of ROUTES) {
        const { ax, ay, bx, by, cx, cy } = routeControl(hubs[i]!, hubs[j]!);
        ctx!.beginPath();
        ctx!.moveTo(ax, ay);
        ctx!.quadraticCurveTo(cx, cy, bx, by);
        ctx!.stroke();
      }
      ctx!.restore();
    }

    function drawHubs() {
      ctx!.save();
      ctx!.font = `500 10px ${MONO}`;
      ctx!.textBaseline = 'middle';
      for (const hub of hubs) {
        const [x, y] = hubXY(hub);
        if (hub.pulse > 0) {
          ctx!.globalAlpha = hub.pulse * 0.8;
          ctx!.strokeStyle = theme.signal;
          ctx!.lineWidth = 1.2;
          ctx!.beginPath();
          ctx!.arc(x, y, 4 + (1 - hub.pulse) * 18, 0, Math.PI * 2);
          ctx!.stroke();
        }
        ctx!.globalAlpha = 0.85;
        ctx!.fillStyle = theme.sky;
        ctx!.strokeStyle = theme.ink;
        ctx!.lineWidth = 1.2;
        ctx!.beginPath();
        ctx!.arc(x, y, 3.5, 0, Math.PI * 2);
        ctx!.fill();
        ctx!.stroke();
        ctx!.globalAlpha = theme.dark ? 0.6 : 0.7;
        ctx!.fillStyle = theme.ink;
        ctx!.fillText(hub.code, x + 7, y + 0.5);
      }
      ctx!.restore();
    }

    function drawPackets() {
      ctx!.save();
      for (const p of packets) {
        // trail
        for (let k = 10; k >= 0; k--) {
          const tt = p.t - k * 0.008;
          if (tt < 0) continue;
          const [x, y] = pointOn(p.route, tt, p.reverse);
          ctx!.globalAlpha = (1 - k / 11) * 0.55;
          ctx!.fillStyle = theme.signal;
          ctx!.beginPath();
          ctx!.arc(x, y, 1.1 + (1 - k / 11) * 1.2, 0, Math.PI * 2);
          ctx!.fill();
        }
        // head with glow
        const [x, y] = pointOn(p.route, p.t, p.reverse);
        ctx!.globalAlpha = 0.25;
        ctx!.beginPath();
        ctx!.arc(x, y, 6, 0, Math.PI * 2);
        ctx!.fill();
        ctx!.globalAlpha = 1;
        ctx!.beginPath();
        ctx!.arc(x, y, 2.6, 0, Math.PI * 2);
        ctx!.fill();

        // Phones: no tags, so nothing competes with the heading and search box.
        if (p.tag && width >= 768) drawTag(p, x, y);
      }
      ctx!.restore();
    }

    function drawTag(p: Packet, x: number, y: number) {
      // Parcels linger a moment past 100% after arriving: those read DELIVERED.
      const stage = (STAGES.find((s) => p.t < s.until) ?? STAGES[STAGES.length - 1]!).label;
      const progress = `${String(Math.min(100, Math.round(p.t * 100))).padStart(3, '0')}%`;
      const [i, j] = ROUTES[p.route]!;
      const from = hubs[p.reverse ? j : i]!.code;
      const to = hubs[p.reverse ? i : j]!.code;
      const lines = [p.tag!.trackingNumber, `${stage} · ${progress}`, `${from} → ${to}`];

      ctx!.font = `500 10px ${MONO}`;
      const w = Math.max(...lines.map((l) => ctx!.measureText(l).width)) + 14;
      const h = lines.length * 13 + 8;
      // Keep the tag inside the canvas.
      const left = x + 14 + w > width ? x - 14 - w : x + 14;
      const top = Math.min(Math.max(y - h - 8, 4), height - h - 4);

      ctx!.globalAlpha = 0.6;
      ctx!.strokeStyle = theme.signal;
      ctx!.lineWidth = 1;
      ctx!.beginPath();
      ctx!.moveTo(x, y);
      ctx!.lineTo(left < x ? left + w : left, top + h / 2);
      ctx!.stroke();

      ctx!.globalAlpha = theme.dark ? 0.82 : 0.75;
      ctx!.fillStyle = theme.sky;
      ctx!.fillRect(left, top, w, h);
      ctx!.globalAlpha = 0.9;
      ctx!.fillStyle = theme.signal;
      ctx!.fillRect(left, top, 2, h);
      ctx!.globalAlpha = 0.5;
      ctx!.strokeStyle = theme.ink;
      ctx!.strokeRect(left + 0.5, top + 0.5, w - 1, h - 1);

      ctx!.textBaseline = 'top';
      lines.forEach((line, n) => {
        ctx!.globalAlpha = n === 0 ? 0.95 : 0.7;
        ctx!.fillStyle = n === 1 && stage === 'DELIVERED' ? theme.signal : theme.ink;
        ctx!.fillText(line, left + 8, top + 5 + n * 13);
      });
    }

    function drawScan() {
      const span = width + 300;
      const x = ((clock * 60) % span) - 150;
      const g = ctx!.createLinearGradient(x - 120, 0, x, 0);
      g.addColorStop(0, 'rgba(255,255,255,0)');
      g.addColorStop(1, theme.dark ? 'rgba(255,255,255,0.06)' : 'rgba(255,255,255,0.18)');
      ctx!.save();
      ctx!.fillStyle = g;
      ctx!.fillRect(x - 120, 0, 120, height);
      ctx!.globalAlpha = theme.dark ? 0.25 : 0.35;
      ctx!.fillStyle = theme.ink;
      ctx!.fillRect(x, 0, 1, height);
      ctx!.restore();
    }

    function drawHud() {
      const now = new Date();
      const pad = (n: number) => String(n).padStart(2, '0');
      const inFlight = 1284 + Math.floor(Math.sin(clock / 7) * 23);
      ctx!.save();
      ctx!.font = `500 10px ${MONO}`;
      ctx!.fillStyle = theme.ink;
      ctx!.globalAlpha = theme.dark ? 0.55 : 0.65;
      ctx!.direction = 'ltr';
      ctx!.textAlign = 'end'; // readouts hug the far edge of the map
      ctx!.textBaseline = 'bottom';
      const right = width - 16;
      ctx!.fillText(
        `LIVE NETWORK · ${hubs.length} HUBS · ${ROUTES.length} LANES · ${inFlight.toLocaleString('en-US')} IN TRANSIT`,
        right,
        height - 12,
      );
      ctx!.textBaseline = 'top';
      ctx!.fillText(
        `${pad(now.getUTCHours())}:${pad(now.getUTCMinutes())}:${pad(now.getUTCSeconds())} UTC`,
        right,
        12,
      );
      // blinking live dot
      if (reducedMotion || Math.floor(clock * 2) % 2 === 0) {
        const label = ctx!.measureText(`${pad(0)}:${pad(0)}:${pad(0)} UTC`).width;
        ctx!.globalAlpha = 1;
        ctx!.fillStyle = theme.signal;
        ctx!.beginPath();
        ctx!.arc(right - label - 8, 17, 3, 0, Math.PI * 2);
        ctx!.fill();
      }
      ctx!.restore();
    }

    function draw() {
      ctx!.clearRect(0, 0, width, height);
      drawGrid();
      drawRoutes();
      drawHubs();
      drawPackets();
      if (!reducedMotion) drawScan();
      drawHud();
    }

    // ── simulation ─────────────────────────────────────────────────────────
    function step(dt: number) {
      clock += dt;
      for (const hub of hubs) hub.pulse = Math.max(0, hub.pulse - dt * 0.9);
      packets.forEach((p, n) => {
        p.t += p.speed * dt;
        if (p.t >= 1.08) {
          // Arrived (lingers briefly as DELIVERED): pulse the hub, send a new parcel.
          const [i, j] = ROUTES[p.route]!;
          hubs[p.reverse ? i : j]!.pulse = 1;
          packets[n] = newPacket(!!p.tag);
        }
      });
    }

    function loop(now: number) {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      step(dt);
      draw();
      frame = requestAnimationFrame(loop);
    }

    function start() {
      if (reducedMotion || frame || !visible) return;
      last = performance.now();
      frame = requestAnimationFrame(loop);
    }

    function stop() {
      cancelAnimationFrame(frame);
      frame = 0;
    }

    function resize() {
      const rect = canvas!.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = rect.width;
      height = rect.height;
      canvas!.width = Math.round(width * dpr);
      canvas!.height = Math.round(height * dpr);
      ctx!.setTransform(dpr, 0, 0, dpr, 0, 0);
      draw();
    }

    const resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(canvas);

    const visibility = new IntersectionObserver(([entry]) => {
      visible = !!entry?.isIntersecting;
      if (visible) start();
      else stop();
    });
    visibility.observe(canvas);

    // Follow theme switches (the "dark" class on <html>).
    const themeObserver = new MutationObserver(() => {
      theme = readTheme();
      draw();
    });
    themeObserver.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['class'],
    });

    resize();
    start();

    return () => {
      stop();
      resizeObserver.disconnect();
      visibility.disconnect();
      themeObserver.disconnect();
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      // The map's text (hub codes, tags) always reads left to right, Arabic pages included.
      dir="ltr"
      aria-hidden="true"
      className={cn(
        'tracking-network-bg pointer-events-none absolute inset-0 h-full w-full',
        className,
      )}
    />
  );
}
