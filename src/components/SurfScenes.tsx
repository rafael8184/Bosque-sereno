import { useEffect, useRef } from 'react';

/** Intensidad del impulso en el tiempo (0..1): sube, llega a la cresta (~35 %) y baja. */
export function envelope(t: number) {
  if (t < 0.35) return 0.25 + 0.75 * Math.sin(((t / 0.35) * Math.PI) / 2);
  return 0.12 + 0.88 * Math.cos((((t - 0.35) / 0.65) * Math.PI) / 2);
}

const CLOUDS = [
  { y: 50, s: 1.1, speed: 18, o: 0.95 },
  { y: 95, s: 0.8, speed: 11, o: 0.8 },
  { y: 140, s: 1.3, speed: 24, o: 0.9 },
  { y: 30, s: 0.6, speed: 8, o: 0.6 },
  { y: 175, s: 0.9, speed: 15, o: 0.85 },
  { y: 70, s: 0.7, speed: 13, o: 0.7 },
];

/** Ver nubes pasar: el viento sopla más fuerte en la cresta del impulso y luego se calma. */
export function CloudsScene({ startedAt, total, reduced }: { startedAt: number; total: number; reduced: boolean }) {
  const refs = useRef<(SVGGElement | null)[]>([]);
  const pos = useRef(CLOUDS.map((_, i) => (i * 900) / CLOUDS.length));
  useEffect(() => {
    let raf = 0;
    let last = performance.now();
    const draw = () => {
      const now = performance.now();
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      const t = Math.min(1, (now - startedAt) / 1000 / total);
      const wind = reduced ? 0.2 : 0.4 + envelope(t) * 2.4;
      CLOUDS.forEach((c, i) => {
        pos.current[i] = (pos.current[i] + c.speed * wind * dt) % 1100;
        refs.current[i]?.setAttribute('transform', `translate(${pos.current[i] - 150},${c.y}) scale(${c.s})`);
      });
      raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, [startedAt, total, reduced]);
  return (
    <svg viewBox="0 0 900 260" preserveAspectRatio="xMidYMid slice" className="h-[240px] w-full" aria-hidden>
      <defs>
        <linearGradient id="cloudSky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#4f86b8" />
          <stop offset="1" stopColor="#a9cfe6" />
        </linearGradient>
      </defs>
      <rect width="900" height="260" fill="url(#cloudSky)" />
      {CLOUDS.map((c, i) => (
        <g key={i} ref={(el) => void (refs.current[i] = el)} opacity={c.o}>
          <ellipse cx={0} cy={0} rx={70} ry={20} fill="#fff" />
          <ellipse cx={-28} cy={-12} rx={34} ry={24} fill="#fff" />
          <ellipse cx={20} cy={-20} rx={40} ry={28} fill="#fff" />
          <ellipse cx={50} cy={-6} rx={30} ry={18} fill="#f3f7fb" />
        </g>
      ))}
      <path d="M0,230 C150,205 300,220 450,212 C600,204 750,222 900,210 L900,260 L0,260 Z" fill="#5d8a5a" />
      <path d="M0,245 C200,232 400,248 600,238 C750,232 820,244 900,240 L900,260 L0,260 Z" fill="#4c7748" />
    </svg>
  );
}

/** Fogata: las llamas crecen con el impulso y luego se vuelven brasas tranquilas. */
export function FireScene({ startedAt, total, reduced }: { startedAt: number; total: number; reduced: boolean }) {
  const flames = useRef<SVGGElement>(null);
  const glow = useRef<SVGCircleElement>(null);
  const sparks = useRef<(SVGCircleElement | null)[]>([]);
  const sparkState = useRef(Array.from({ length: 14 }, (_, i) => ({ x: 450, y: 200, vx: 0, vy: 0, life: (i * 0.1) % 1 })));
  useEffect(() => {
    let raf = 0;
    let last = performance.now();
    const draw = () => {
      const now = performance.now();
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      const t = Math.min(1, (now - startedAt) / 1000 / total);
      const e = envelope(t);
      const flick = reduced ? 1 : 1 + Math.sin(now / 90) * 0.04 + Math.sin(now / 37) * 0.03;
      flames.current?.setAttribute('transform', `translate(450,205) scale(${(0.7 + e * 0.6) * (2 - flick)},${(0.45 + e * 1.1) * flick})`);
      glow.current?.setAttribute('r', String(120 + e * 120));
      glow.current?.setAttribute('opacity', String(0.35 + e * 0.5));
      sparkState.current.forEach((s, i) => {
        s.life += dt * (0.4 + e);
        if (s.life >= 1) {
          s.life = 0;
          s.x = 450 + (Math.random() - 0.5) * 60;
          s.y = 190;
          s.vx = (Math.random() - 0.5) * 30;
          s.vy = -(40 + Math.random() * 80) * (0.5 + e);
        }
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        const el = sparks.current[i];
        if (el) {
          el.setAttribute('cx', s.x.toFixed(1));
          el.setAttribute('cy', s.y.toFixed(1));
          el.setAttribute('opacity', String(reduced ? 0 : (1 - s.life) * e));
        }
      });
      raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, [startedAt, total, reduced]);
  return (
    <svg viewBox="0 0 900 260" preserveAspectRatio="xMidYMid slice" className="h-[240px] w-full" aria-hidden>
      <defs>
        <radialGradient id="fireGlowSos">
          <stop offset="0" stopColor="#ffb45e" stopOpacity="0.8" />
          <stop offset="1" stopColor="#ffb45e" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width="900" height="260" fill="#120c09" />
      {Array.from({ length: 40 }).map((_, i) => (
        <circle key={i} cx={(i * 211) % 900} cy={(i * 97) % 150} r={i % 3 ? 1 : 1.6} fill="#fff" opacity={0.5} />
      ))}
      <circle ref={glow} cx={450} cy={200} r={160} fill="url(#fireGlowSos)" />
      <ellipse cx={450} cy={238} rx={300} ry={26} fill="#2a1e14" />
      <g ref={flames}>
        <path d="M-60,0 Q-70,-80 -20,-150 Q-12,-90 14,-80 Q20,-130 50,-160 Q80,-80 60,0 Z" fill="#f2994a" />
        <path d="M-36,0 Q-40,-60 -4,-110 Q6,-64 24,-58 Q40,-30 34,0 Z" fill="#ffd36e" />
        <path d="M-14,0 Q-14,-30 2,-52 Q12,-28 14,0 Z" fill="#fff1c2" />
      </g>
      <path d="M380,220 L520,200 M380,200 L520,222" stroke="#6b4a33" strokeWidth={18} strokeLinecap="round" />
      {Array.from({ length: 9 }).map((_, k) => {
        const a = (k / 9) * Math.PI * 2;
        return <ellipse key={k} cx={450 + Math.cos(a) * 95} cy={224 + Math.sin(a) * 14} rx={18} ry={10} fill={k % 2 ? '#5a5650' : '#4a4640'} />;
      })}
      {sparkState.current.map((_, i) => (
        <circle key={i} ref={(el) => void (sparks.current[i] = el)} r={2} fill="#ffd36e" />
      ))}
    </svg>
  );
}
