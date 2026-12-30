import { useEffect, useRef } from "react";
import { cn } from "@/lib/utils";
import { RAJMA_REST_DATA_URI } from "./rajma-rest-preview";

const MIX_TIME = 3.2; // seconds to mix fully
const STAY_MIXED = 1.2; // seconds it stays mixed after cursor leaves
const RETURN_TIME = 1.4; // seconds to separate again

interface Grain {
  x: number;
  y: number;
  a: number;
  v: number;
  s: number;
  m: number;
  hx: number;
  hy: number;
  ha: number;
  r0?: number;
  t0?: number;
  dr?: number;
  dt?: number;
  a0?: number;
  s0?: number;
  da?: number;
  dl?: number;
}

interface Bean {
  x: number;
  y: number;
  a: number;
  s: number;
  c: number;
  hx: number;
  hy: number;
  ha: number;
  r0?: number;
  t0?: number;
  dr?: number;
  dt?: number;
  a0?: number;
  s0?: number;
  da?: number;
  dl?: number;
}

interface CurryDrop {
  x: number;
  y: number;
  a: number;
  hx: number;
  hy: number;
  ha: number;
  r0?: number;
  t0?: number;
  dr?: number;
  dt?: number;
  a0?: number;
  s0?: number;
  da?: number;
  dl?: number;
}

type Particle = Grain | Bean | CurryDrop;

export function RajmaChawalPlate({ className }: { className?: string }) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const ssrPlateRef = useRef<HTMLImageElement | null>(null);

  useEffect(() => {
    const cv = canvasRef.current;
    if (!cv) return;
    const X = cv.getContext("2d");
    if (!X) return;

    let initialized = false;
    let timer = 0;
    let idleId = 0;
    let cleanInner: (() => void) | null = null;

    const init = () => {
      if (initialized) return;
      initialized = true;
      if (timer) {
        window.clearTimeout(timer);
        timer = 0;
      }
      if (idleId && typeof window.cancelIdleCallback === "function") {
        window.cancelIdleCallback(idleId);
        idleId = 0;
      }
      cleanInner = setupCanvas();
    };

    const onEarlyInteract = (e: PointerEvent) => {
      if (!initialized) {
        init();
        cv.dispatchEvent(new PointerEvent(e.type, e));
      }
    };
    cv.addEventListener("pointermove", onEarlyInteract, { once: true });
    cv.addEventListener("pointerdown", onEarlyInteract, { once: true });

    if (typeof window.requestIdleCallback === "function") {
      idleId = window.requestIdleCallback(init, { timeout: 650 });
    } else {
      timer = window.setTimeout(init, 480);
    }

    const setupCanvas = () => {
      const P2 = Math.PI * 2;
      const C = 540;
      const off = (n: number) => {
        const o = document.createElement("canvas");
        o.width = o.height = n;
        return o;
      };

      let sd = 77;
      const r = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
      const cl = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
      const mix = (a: number[], b: number[], k: number) => a.map((v, i) => v + (b[i]! - v) * k);
      const css = (a: number[]) => `rgb(${a.map(Math.round).join(",")})`;
      const ease = (x: number) => x * x * (3 - 2 * x);

      const BEAN = new Path2D(
        "M20,-230C130,-235 190,-140 185,-10C180,130 120,230 10,235C-80,238 -140,180 -135,100C-132,50 -95,30 -95,-5C-95,-45 -140,-60 -145,-115C-150,-185 -80,-226 20,-230Z",
      );
      const BSH = new Path2D(
        "M185,-10C180,130 120,230 10,235C-50,236 -95,214 -118,170C-20,190 110,110 130,-150C170,-110 187,-60 185,-10Z",
      );
      const BHI = new Path2D("M-85,-150C-65,-185 -25,-192 15,-190");
      const GR = new Path2D(
        "M-14.5,-6.5H14.5A6.5,6.5 0 0 1 14.5,6.5H-14.5A6.5,6.5 0 0 1 -14.5,-6.5Z",
      );

      const R0 = 318;
      const edge = (y: number) => 14 * Math.sin(y / 55) + 9 * Math.sin(y / 23 + 1);
      const lim = (a: number) =>
        R0 * (1 + 0.02 * Math.sin(3 * a + 1.2) + 0.013 * Math.sin(5 * a + 2));
      const inR = (m: number): [number, number] => {
        const a = r() * P2;
        const q = Math.sqrt(r()) * (lim(a) - m);
        return [q * Math.cos(a), q * Math.sin(a)];
      };

      // Rice, beans, curry
      const G: Grain[] = [];
      const B: Bean[] = [];
      const V: CurryDrop[] = [];
      const GC = 48;
      const GN = 15;
      const gi = (v: number) => Math.max(0, Math.min(GN - 1, Math.floor((v + 360) / GC)));
      const gBuckets: Grain[][] = Array.from({ length: GN * GN }, () => []);

      while (G.length < 1650) {
        let x = 0;
        let y = 0;
        let bd = -1;
        for (let q = 0; q < 5; q++) {
          let u: [number, number];
          do {
            u = inR(8);
          } while (u[0] > edge(u[1]) - 6);
          const cx = gi(u[0]);
          const cy = gi(u[1]);
          let m = 1e9;
          for (let dy = -2; dy <= 2; dy++) {
            const yy = cy + dy;
            if (yy < 0 || yy >= GN) continue;
            for (let dx = -2; dx <= 2; dx++) {
              const xx = cx + dx;
              if (xx < 0 || xx >= GN) continue;
              for (const g of gBuckets[yy * GN + xx]!) {
                m = Math.min(m, (g.x - u[0]) ** 2 + (g.y - u[1]) ** 2);
              }
            }
          }
          if (m >= GC * GC) {
            for (const g of G) {
              m = Math.min(m, (g.x - u[0]) ** 2 + (g.y - u[1]) ** 2);
            }
          }
          if (m > bd) {
            bd = m;
            [x, y] = u;
          }
        }
        const grain: Grain = {
          x,
          y,
          a: r() * Math.PI,
          v: r(),
          s: 0,
          m: 0.55 + 0.45 * r(),
          hx: 0,
          hy: 0,
          ha: 0,
        };
        G.push(grain);
        gBuckets[gi(y) * GN + gi(x)]!.push(grain);
      }
      G.sort((a, b) => (b.x + 130) ** 2 + b.y ** 2 * 0.5 - ((a.x + 130) ** 2 + a.y ** 2 * 0.5));

      while (V.length < 330) {
        const [x, y] = inR(30);
        if (x > edge(y) + 18) V.push({ x, y, a: 0, hx: 0, hy: 0, ha: 0 });
      }

      for (let i = 0; i < 20000 && B.length < 21; i++) {
        const [x, y] = inR(52);
        if (x > edge(y) + 42 && !B.some((b) => Math.hypot(b.x - x, b.y - y) < 69)) {
          B.push({
            x,
            y,
            a: r() * P2,
            s: 0.17 + r() * 0.022,
            c: Math.floor(r() * 3),
            hx: 0,
            hy: 0,
            ha: 0,
          });
        }
      }
      B.sort((a, b) => a.y - b.y);

      const ALL: Particle[] = [...G, ...B, ...V];
      for (const p of ALL) {
        p.hx = p.x;
        p.hy = p.y;
        p.ha = p.a;
      }

      // Mixing simulation
      const CELL = 36;
      const N = 20;
      const ix = (v: number) => cl(Math.floor((v + 360) / CELL), 0, N - 1);
      const MK = new Float32Array(N * N);
      for (let i = 0; i < 10000; i++) {
        const [x, y] = inR(8);
        MK[ix(y) * N + ix(x)]!++;
      }
      {
        const m = Math.max(...MK);
        for (let i = 0; i < N * N; i++) MK[i] = Math.min(1, (MK[i]! / m) * 1.12);
      }

      function dens(A: Particle[]) {
        const g = new Float32Array(N * N);
        const o = new Float32Array(N * N);
        for (const p of A) g[ix(p.y) * N + ix(p.x)]!++;
        for (let j = 0; j < N; j++) {
          for (let i = 0; i < N; i++) {
            let s = 0;
            let w = 0;
            for (let q = -1; q < 2; q++) {
              for (let k = -1; k < 2; k++) {
                const a = i + k;
                const b = j + q;
                if (a < 0 || b < 0 || a >= N || b >= N) continue;
                const z = (k ? 1 : 2) * (q ? 1 : 2);
                s += g[b * N + a]! * z;
                w += z * MK[b * N + a]!;
              }
            }
            o[j * N + i] = w > 2 ? s / w : Number.NaN;
          }
        }
        return o;
      }

      const df = (a: number, b: number, c: number) => {
        if (Number.isNaN(c)) return 0;
        const aVal = Number.isNaN(a) ? c : a;
        const bVal = Number.isNaN(b) ? c : b;
        return (aVal - bVal) / 2;
      };

      function stir(
        s0: { x: number; y: number },
        s1: { x: number; y: number },
        spin: boolean,
        spread: number,
      ) {
        const vx = s1.x - s0.x;
        const vy = s1.y - s0.y;
        const sp = Math.hypot(vx, vy);
        if (sp < 0.05) return;
        const dg = dens(G);
        const dv = dens(V);
        const w = spin
          ? ((s0.x * s1.y - s0.y * s1.x) / (Math.hypot(s0.x, s0.y) ** 2 + 9000)) * 0.16
          : 0;

        const mv = (p: Particle, d: Float32Array | null, k: number, mar: number, noise: number) => {
          const dx = p.x - s0.x;
          const dy = p.y - s0.y;
          const f = Math.exp(-(dx * dx + dy * dy) / (2 * 98 * 98));
          const ac = f * sp;
          const n = noise * Math.sqrt(ac);
          let x = p.x + vx * f * 0.86 - p.y * w + (r() - 0.5) * n;
          let y = p.y + vy * f * 0.86 + p.x * w + (r() - 0.5) * n;
          if (d) {
            const i = ix(p.x);
            const j = ix(p.y);
            const c = d[j * N + i]!;
            const z = k * Math.min(1, 0.12 * sp + ac * 0.2);
            x -= cl(
              df(d[j * N + Math.min(N - 1, i + 1)]!, d[j * N + Math.max(0, i - 1)]!, c) * z,
              -5,
              5,
            );
            y -= cl(
              df(d[Math.min(N - 1, j + 1) * N + i]!, d[Math.max(0, j - 1) * N + i]!, c) * z,
              -5,
              5,
            );
          }
          const L = lim(Math.atan2(y, x)) - mar;
          const h = Math.hypot(x, y);
          if (h > L) {
            x *= L / h;
            y *= L / h;
          }
          p.x = x;
          p.y = y;
          return ac;
        };

        for (const p of V) mv(p, dv, 1.3, 26, 6);
        for (const p of G) {
          const ac = mv(p, dg, 0.6, 8, 6);
          p.a += (r() - 0.5) * 0.06 * ac + w;
          const l = dv[ix(p.y) * N + ix(p.x)] || 0;
          p.s = Math.min(p.m, p.s + cl(l / 1.6) * (0.004 * ac + 0.0013 * sp));
        }
        for (const p of B) {
          const ac = mv(p, null, 0, 48, 2);
          p.a += w + ac * 0.012 * (p.c - 1);
        }

        const D = 80 + 38 * spread;
        for (let k = 0; k < 3; k++) {
          for (let i = 0; i < B.length; i++) {
            for (let j = 0; j < i; j++) {
              const a = B[i]!;
              const b = B[j]!;
              const dx = a.x - b.x;
              const dy = a.y - b.y;
              const d = Math.hypot(dx, dy) || 1;
              if (d < D) {
                const m = ((D - d) * 0.16) / d;
                a.x += dx * m;
                a.y += dy * m;
                b.x -= dx * m;
                b.y -= dy * m;
              }
            }
          }
        }
      }

      const auto = (u: number) => {
        const e = ease(u);
        const th = 0.2 - e * P2 * 4.2;
        const q = 55 + 185 * (0.5 - 0.5 * Math.cos(e * P2 * 2.3 + 0.4));
        return { x: q * Math.cos(th) + 45 * Math.sin(e * P2 * 1.3), y: q * Math.sin(th) * 0.95 };
      };

      // Drawing caches
      const L1 = 11;
      const L2 = 17;
      const FI: string[] = [];
      const ST: string[] = [];
      for (let i = 0; i < L1; i++) {
        for (let j = 0; j < L2; j++) {
          const h = i / (L1 - 1);
          const s = j / (L2 - 1);
          FI.push(
            css(
              mix(
                mix([255, 255, 252], [236, 227, 208], h),
                mix([246, 176, 104], [226, 138, 70], h),
                s,
              ),
            ),
          );
          ST.push(
            css(
              mix(
                mix([222, 213, 195], [196, 184, 160], h),
                mix([206, 118, 54], [180, 88, 36], h),
                s,
              ),
            ),
          );
        }
      }

      const Q = 360;
      const q = Q / 1080;
      const gl = off(Q);
      const gx = gl.getContext("2d", { willReadFrequently: true })!;
      const shd = off(120);
      const sx = shd.getContext("2d")!;
      const spr = off(100);
      {
        const x = spr.getContext("2d")!;
        const g = x.createRadialGradient(50, 50, 0, 50, 50, 50);
        for (let i = 0; i <= 10; i++) {
          g.addColorStop(i / 10, `rgba(0,0,0,${0.6 * (1 - (i * i) / 100) ** 2})`);
        }
        x.fillStyle = g;
        x.fillRect(0, 0, 100, 100);
      }

      let S = 1;
      let plate: HTMLCanvasElement;
      let fd: HTMLCanvasElement;
      let fx: CanvasRenderingContext2D;

      const at = (p: Particle, dx: number, dy: number, k: number) => {
        const a = Math.cos(p.a) * k * S;
        const b = Math.sin(p.a) * k * S;
        fx.setTransform(a, b, -b, a, (C + p.x + dx) * S, (C + p.y + dy) * S);
      };

      function draw() {
        if (!cv || !X) return;
        gx.clearRect(0, 0, Q, Q);
        for (const p of V)
          gx.drawImage(spr, (C + p.x - 50) * q, (C + p.y - 50) * q, 100 * q, 100 * q);
        const im = gx.getImageData(0, 0, Q, Q);
        const D = im.data;
        for (let i = 3; i < D.length; i += 4) {
          const v = D[i]!;
          if (!v) continue;
          const k = cl((v - 105) / 45);
          const l = cl((v - 215) / 40);
          D[i - 3] = 185 + 26 * k + 10 * l;
          D[i - 2] = 74 + 25 * k + 17 * l;
          D[i - 1] = 31 + 14 * k + 12 * l;
          D[i] = cl((v - 65) / 22) * 255;
        }
        gx.putImageData(im, 0, 0);

        fx.setTransform(S, 0, 0, S, 0, 0);
        fx.clearRect(0, 0, 1080, 1080);
        fx.imageSmoothingQuality = "high";
        fx.drawImage(gl, 0, 0, 1080, 1080);
        fx.lineWidth = 2.6;
        for (const p of G) {
          const h = Math.hypot(p.x, p.y) || 1;
          const sh = cl(
            ((h * h) / R0 / R0) * (0.4 + (0.45 * (p.x * 0.6216 + p.y * 0.7833)) / h) + p.v * 0.16,
          );
          const k = Math.round(sh * (L1 - 1)) * L2 + Math.round(cl(p.s) * (L2 - 1));
          at(p, 0, 0, 1);
          fx.fillStyle = FI[k]!;
          fx.strokeStyle = ST[k]!;
          fx.fill(GR);
          fx.stroke(GR);
        }

        fx.lineWidth = 34;
        fx.lineCap = "round";
        const beanColors = ["#a23328", "#8f2a22", "#b03d2f"];
        for (const p of B) {
          at(p, 5, 8, p.s);
          fx.fillStyle = "rgba(122,42,16,.45)";
          fx.fill(BEAN);
          at(p, 0, 0, p.s);
          fx.fillStyle = beanColors[p.c]!;
          fx.fill(BEAN);
          fx.fillStyle = "rgba(111,29,24,.5)";
          fx.fill(BSH);
          fx.strokeStyle = "#f0a893";
          fx.stroke(BHI);
        }

        sx.globalCompositeOperation = "source-over";
        sx.clearRect(0, 0, 120, 120);
        sx.imageSmoothingQuality = "high";
        sx.drawImage(fd, 0, 0, 120, 120);
        sx.globalCompositeOperation = "source-in";
        sx.fillStyle = "rgba(31,91,104,.4)";
        sx.fillRect(0, 0, 120, 120);

        X.setTransform(1, 0, 0, 1, 0, 0);
        X.clearRect(0, 0, cv.width, cv.height);
        X.drawImage(plate, 0, 0);
        X.imageSmoothingQuality = "high";
        X.drawImage(shd, 10 * S, 15 * S, cv.width, cv.width);
        X.drawImage(fd, 0, 0);
        if (ssrPlateRef.current) {
          ssrPlateRef.current.style.display = "none";
        }
      }

      function size() {
        if (!cv) return;
        const dprCap = cv.clientWidth < 320 ? 1.5 : 2;
        const n = Math.round(
          cl(cv.clientWidth * Math.min(dprCap, window.devicePixelRatio || 1), 200, 1080),
        );
        if (plate && Math.abs(cv.width - n) <= 2) return;
        cv.width = cv.height = n;
        S = n / 1080;
        fd = off(n);
        fx = fd.getContext("2d")!;
        plate = off(n);
        const x = plate.getContext("2d")!;
        x.scale(S, S);
        const ci = (a: number, b: number, R: number, f: string | CanvasGradient) => {
          x.fillStyle = f;
          x.beginPath();
          x.arc(a, b, R, 0, P2);
          x.fill();
        };
        const sg = x.createRadialGradient(552, 566, 425, 552, 566, 478);
        sg.addColorStop(0, "rgba(54,54,54,.17)");
        sg.addColorStop(0.5, "rgba(54,54,54,.08)");
        sg.addColorStop(1, "rgba(54,54,54,0)");
        ci(552, 566, 478, sg);
        ci(540, 540, 450, "#64becf");
        ci(540, 540, 434, "#7accda");
        ci(540, 540, 352, "#58b1c3");
        ci(543, 545, 344, "#6cc3d3");
        x.strokeStyle = "rgba(255,255,255,.6)";
        x.lineWidth = 15;
        x.lineCap = "round";
        x.beginPath();
        x.arc(540, 540, 392, 3.45, 4.4);
        x.stroke();
        x.beginPath();
        x.arc(540, 540, 392, 3.24, 3.31);
        x.stroke();
        draw();
      }

      // Hover & pointer interaction
      let mode: "rest" | "mix" | "back" = "rest";
      let u = 0;
      let over = false;
      let left = 0;
      let back = 0;
      let cur: { x: number; y: number } | null = null;
      let last: { x: number; y: number } | null = null;
      let raf = 0;
      let pt = 0;
      let acc = 0;
      const H = 1 / 120;
      const turn = (d: number, m: number) => d - m * Math.round(d / m);

      function tick(now: number) {
        const dt = Math.min(0.05, (now - pt) / 1000 || 0);
        pt = now;

        if (mode === "mix") {
          acc += dt;
          const n = Math.floor(acc / H);
          acc -= n * H;
          const c0 = last;
          const c1 = cur;
          for (let i = 0; i < n; i++) {
            if (u < 1) {
              const a = auto(u);
              u = Math.min(1, u + H / MIX_TIME);
              stir(a, auto(u), true, cl(u * 1.6 - 0.2));
            }
            if (c0 && c1) {
              const f = (k: number) => ({
                x: c0.x + (c1.x - c0.x) * k,
                y: c0.y + (c1.y - c0.y) * k,
              });
              const a = f(i / n);
              const b = f((i + 1) / n);
              const d = Math.hypot(b.x - a.x, b.y - a.y);
              const m = d > 22 ? 22 / d : 1;
              stir(
                a,
                { x: a.x + (b.x - a.x) * m, y: a.y + (b.y - a.y) * m },
                false,
                cl(u * 1.6 - 0.2),
              );
            }
          }
          if (n) last = cur;
          if (u >= 1 && !over) {
            left += dt;
            if (left > STAY_MIXED) {
              mode = "back";
              back = 0;
              for (const p of ALL) {
                p.r0 = Math.hypot(p.x, p.y);
                p.t0 = Math.atan2(p.y, p.x);
                p.dr = Math.hypot(p.hx, p.hy) - p.r0;
                p.dt = turn(Math.atan2(p.hy, p.hx) - p.t0, P2);
                p.a0 = p.a;
                p.s0 = "s" in p ? p.s : 0;
                const isBean = "c" in p;
                p.da = turn(p.ha - p.a, isBean ? P2 : Math.PI);
                p.dl = Math.random() * 0.25;
              }
            }
          } else {
            left = 0;
          }
        } else if (mode === "back") {
          back = Math.min(1, back + dt / RETURN_TIME);
          for (const p of ALL) {
            const k = ease(cl((back - (p.dl ?? 0)) / (1 - 0.25)));
            const R = (p.r0 ?? 0) + (p.dr ?? 0) * k;
            const T = (p.t0 ?? 0) + (p.dt ?? 0) * k;
            p.x = R * Math.cos(T);
            p.y = R * Math.sin(T);
            p.a = (p.a0 ?? 0) + (p.da ?? 0) * k;
            if ("v" in p) p.s = (p.s0 ?? 0) * (1 - k);
          }
          if (back >= 1) {
            for (const p of ALL) {
              p.x = p.hx;
              p.y = p.hy;
              p.a = p.ha;
              if ("v" in p) p.s = 0;
            }
            mode = "rest";
          }
        }

        draw();
        raf = mode === "rest" ? 0 : requestAnimationFrame(tick);
      }

      function start() {
        if (mode !== "mix") {
          mode = "mix";
          u = 0;
          acc = 0;
        }
        left = 0;
        if (!raf) {
          pt = performance.now();
          raf = requestAnimationFrame(tick);
        }
      }

      function out() {
        over = false;
        cur = last = null;
      }

      function move(e: PointerEvent) {
        if (!cv) return;
        const b = cv.getBoundingClientRect();
        const x = ((e.clientX - b.left) / b.width) * 1080 - C;
        const y = ((e.clientY - b.top) / b.height) * 1080 - C;
        if (Math.hypot(x, y) > 450) return out();
        if (!over) {
          over = true;
          last = null;
        }
        cur = { x, y };
        if (!last) last = cur;
        start();
      }

      function onPointerUp(e: PointerEvent) {
        if (e.pointerType !== "mouse") out();
      }

      cv.addEventListener("pointermove", move);
      cv.addEventListener("pointerdown", move);
      cv.addEventListener("pointerleave", out);
      cv.addEventListener("pointercancel", out);
      cv.addEventListener("pointerup", onPointerUp);

      size();
      const ro = new ResizeObserver(size);
      ro.observe(cv);

      return () => {
        if (raf) cancelAnimationFrame(raf);
        ro.disconnect();
        cv.removeEventListener("pointermove", move);
        cv.removeEventListener("pointerdown", move);
        cv.removeEventListener("pointerleave", out);
        cv.removeEventListener("pointercancel", out);
        cv.removeEventListener("pointerup", onPointerUp);
      };
    };

    return () => {
      if (timer) window.clearTimeout(timer);
      if (idleId && typeof window.cancelIdleCallback === "function") {
        window.cancelIdleCallback(idleId);
      }
      cv.removeEventListener("pointermove", onEarlyInteract);
      cv.removeEventListener("pointerdown", onEarlyInteract);
      cleanInner?.();
    };
  }, []);

  return (
    <div className={cn("relative aspect-square w-full select-none", className)}>
      {/* Exact pre-rendered plate + contents shown on frame 0 before canvas hydration */}
      <img
        ref={ssrPlateRef}
        src={RAJMA_REST_DATA_URI}
        alt=""
        aria-hidden="true"
        decoding="sync"
        className="pointer-events-none absolute inset-0 h-full w-full"
      />
      <canvas
        ref={canvasRef}
        role="img"
        data-cursor="Stir the plate"
        aria-label="Top view of a plate of rajma and chawal that mixes when you hover over it"
        className="relative z-10 block h-full w-full cursor-pointer touch-pan-y select-none [-webkit-tap-highlight-color:transparent]"
      />
    </div>
  );
}
