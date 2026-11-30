import { memo, useMemo } from 'react';
import type { DayPhase, Season } from '../../lib/dates';
import { HORIZON, POND, SCENE_H, SCENE_W, STREAM_PATH, hash, type FlowerModel, type ForestModel, type TreeModel } from '../../lib/forest';
import { GROUND, PHASE_TINT, SKY } from './palette';
import { TreeShape } from './Trees';
import { VillageLayer } from './VillageLayer';

interface Props {
  model: ForestModel;
  /** Zona del paisaje a mostrar (por defecto todo). Ej.: la aldea en "Mi Aldea". */
  view?: { x: number; y: number; w: number; h: number };
  phase: DayPhase;
  season: Season;
  now: Date;
  onTree?: (t: TreeModel) => void;
  onFlower?: (f: FlowerModel) => void;
  className?: string;
}

const RECENT_MS = 3 * 60_000;

function streamD(widthAt: (y: number) => number) {
  // Banda del arroyo: borde izquierdo de ida y borde derecho de vuelta.
  const left = STREAM_PATH.map(([x, y]) => [x - widthAt(y), y] as const);
  const right = [...STREAM_PATH].reverse().map(([x, y]) => [x + widthAt(y), y] as const);
  const pts = [...left, ...right];
  let d = `M${pts[0][0]},${pts[0][1]}`;
  for (let i = 1; i < pts.length; i++) {
    const [x0, y0] = pts[i - 1];
    const [x1, y1] = pts[i];
    const mx = (x0 + x1) / 2;
    const my = (y0 + y1) / 2;
    d += ` Q${x0},${y0} ${mx},${my}`;
    if (i === pts.length - 1) d += ` T${x1},${y1}`;
  }
  return d + ' Z';
}

function centerLineD() {
  let d = `M${STREAM_PATH[0][0]},${STREAM_PATH[0][1]}`;
  for (let i = 1; i < STREAM_PATH.length; i++) {
    const [x0, y0] = STREAM_PATH[i - 1];
    const [x1, y1] = STREAM_PATH[i];
    d += ` Q${x0},${y0} ${(x0 + x1) / 2},${(y0 + y1) / 2}`;
  }
  const last = STREAM_PATH[STREAM_PATH.length - 1];
  return d + ` L${last[0]},${last[1]}`;
}

function celestial(now: Date) {
  const h = now.getHours() + now.getMinutes() / 60;
  const isDay = h >= 6 && h < 18.5;
  const t = isDay ? (h - 6) / 12.5 : ((h - 18.5 + 24) % 24) / 11.5;
  return {
    isDay,
    x: 120 + t * (SCENE_W - 240),
    y: HORIZON - 40 - Math.sin(Math.PI * Math.min(1, Math.max(0, t))) * 300,
  };
}

const Stars = memo(function Stars({ opacity }: { opacity: number }) {
  const stars = useMemo(
    () =>
      Array.from({ length: 90 }).map((_, i) => ({
        x: hash(i * 3 + 1) * SCENE_W,
        y: hash(i * 7 + 2) * (HORIZON - 80),
        r: 0.6 + hash(i * 11 + 3) * 1.4,
        d: hash(i * 13) * 5,
      })),
    [],
  );
  return (
    <g opacity={opacity}>
      {stars.map((s, i) => (
        <circle key={i} className={i % 3 === 0 ? 'twinkle' : undefined} style={{ animationDelay: `${s.d}s` }} cx={s.x} cy={s.y} r={s.r} fill="#fff" />
      ))}
    </g>
  );
});

function Cloud({ x, y, s, opacity, delay, color }: { x: number; y: number; s: number; opacity: number; delay: number; color: string }) {
  return (
    <g className="drift" style={{ animationDelay: `${delay}s`, animationDuration: `${120 + s * 40}s` }}>
      <g transform={`translate(${x},${y}) scale(${s})`} opacity={opacity} fill={color}>
        <ellipse cx={0} cy={0} rx={60} ry={18} />
        <ellipse cx={-24} cy={-10} rx={30} ry={20} />
        <ellipse cx={18} cy={-16} rx={34} ry={24} />
      </g>
    </g>
  );
}

function Mountains({ snowy, color, phaseNight }: { snowy: boolean; color: string; phaseNight: boolean }) {
  return (
    <g>
      <path
        d="M0,400 L120,300 L210,340 L330,240 L450,330 L560,270 L680,340 L800,250 L930,330 L1050,230 L1180,320 L1300,260 L1420,330 L1520,280 L1600,320 L1600,430 L0,430 Z"
        fill={color}
        opacity={snowy ? 0.95 : 0.55}
      />
      {snowy && (
        <g fill={phaseNight ? '#c9d4e6' : '#f4f8fb'} opacity={0.95}>
          <path d="M330,240 L300,268 L318,262 L332,274 L348,262 L362,266 Z" />
          <path d="M800,250 L772,276 L790,270 L804,282 L818,270 L832,274 Z" />
          <path d="M1050,230 L1018,262 L1038,256 L1052,268 L1068,256 L1084,262 Z" />
          <path d="M120,300 L100,318 L116,314 L126,322 L138,314 L146,318 Z" />
          <path d="M1300,260 L1276,282 L1294,276 L1304,286 L1318,276 L1330,280 Z" />
        </g>
      )}
    </g>
  );
}

function Grass({ g, density }: { g: (typeof GROUND)[Season]; density: number }) {
  const tufts = useMemo(
    () =>
      Array.from({ length: density }).map((_, i) => ({
        x: hash(i * 17 + 4) * SCENE_W,
        y: HORIZON + 30 + hash(i * 23 + 9) * (SCENE_H - HORIZON - 30),
      })),
    [density],
  );
  return (
    <g stroke={g.tuft} strokeWidth={2} strokeLinecap="round" opacity={0.8}>
      {tufts.map((t, i) => {
        const s = 0.5 + (t.y - HORIZON) / 280;
        return (
          <path
            key={i}
            d={`M${t.x},${t.y} l${-4 * s},${-10 * s} M${t.x},${t.y} l0,${-13 * s} M${t.x},${t.y} l${4 * s},${-10 * s}`}
          />
        );
      })}
    </g>
  );
}

function Ferns() {
  const spots: [number, number][] = [
    [600, 640],
    [690, 652],
    [940, 646],
    [1030, 630],
    [1490, 640],
    [250, 646],
    [150, 628],
    [1400, 600],
    [860, 600],
  ];
  return (
    <g>
      {spots.map(([x, y], i) => (
        <g key={i} transform={`translate(${x},${y}) scale(${0.8 + (y - 600) / 120})`}>
          {[-30, -12, 8, 26].map((a, j) => (
            <path key={j} d="M0,0 Q4,-14 2,-28" stroke="#3f7d46" strokeWidth={3} fill="none" transform={`rotate(${a})`} strokeLinecap="round" />
          ))}
          {i % 2 === 0 && (
            <g transform="translate(14,2)">
              <rect x={-1.5} y={-8} width={3} height={8} fill="#f1e6d2" />
              <ellipse cx={0} cy={-8} rx={7} ry={4.5} fill="#c4513b" />
              <circle cx={-2.5} cy={-9} r={1} fill="#fff" />
              <circle cx={2} cy={-8} r={0.9} fill="#fff" />
            </g>
          )}
        </g>
      ))}
    </g>
  );
}

function PathStones() {
  const stones: [number, number, number][] = [
    [955, 712, 21],
    [1000, 699, 19],
    [1044, 688, 17],
    [1088, 678, 15],
    [1130, 668, 13],
    [1168, 659, 11],
  ];
  return (
    <g>
      {stones.map(([x, y, r], i) => (
        <g key={i}>
          <ellipse cx={x + 1} cy={y + 2} rx={r} ry={r * 0.42} fill="#6d6a5f" opacity={0.5} />
          <ellipse cx={x} cy={y} rx={r} ry={r * 0.4} fill="#b8b2a3" />
          <ellipse cx={x - r * 0.25} cy={y - r * 0.12} rx={r * 0.5} ry={r * 0.16} fill="#d8d3c6" />
        </g>
      ))}
    </g>
  );
}

function Pond({ night }: { night: boolean }) {
  return (
    <g>
      <ellipse cx={POND.cx} cy={POND.cy + 4} rx={POND.rx + 10} ry={POND.ry + 8} fill="#5d7a55" opacity={0.6} />
      <ellipse cx={POND.cx} cy={POND.cy} rx={POND.rx} ry={POND.ry} fill="url(#waterGrad)" />
      {[
        [POND.cx - 110, POND.cy + 8],
        [POND.cx + 100, POND.cy - 6],
        [POND.cx + 20, POND.cy + 20],
      ].map(([x, y], i) => (
        <g key={i}>
          <ellipse cx={x} cy={y} rx={14} ry={5} fill="#4f9a5a" />
          {i === 1 && <circle cx={x + 3} cy={y - 3} r={3.5} fill={night ? '#e9d8f0' : '#f7c6dc'} />}
        </g>
      ))}
    </g>
  );
}

function Bridge() {
  // Puente sobre el arroyo a la altura de y≈565
  return (
    <g transform="translate(455,566)">
      <path d="M-70,6 Q0,-26 70,6" stroke="#6b4a33" strokeWidth={10} fill="none" strokeLinecap="round" />
      <path d="M-70,6 Q0,-26 70,6" stroke="#8a6445" strokeWidth={5} fill="none" strokeLinecap="round" />
      {[-56, -36, -16, 4, 24, 44, 60].map((x, i) => {
        const y = 6 - 32 * (1 - (x / 70) ** 2) * 0.5;
        return <line key={i} x1={x} y1={y} x2={x} y2={y - 18} stroke="#6b4a33" strokeWidth={3} />;
      })}
      <path d="M-62,-12 Q0,-44 62,-12" stroke="#7a5639" strokeWidth={3} fill="none" />
    </g>
  );
}

function Waterfall() {
  return (
    <g>
      <path d="M232,440 L248,348 L280,330 L318,344 L336,440 Z" fill="#7d8279" />
      <path d="M248,348 L280,330 L318,344 L300,350 L270,346 Z" fill="#9aa096" />
      <rect x={276} y={344} width={26} height={96} fill="url(#fallGrad)" />
      <ellipse cx={290} cy={440} rx={30} ry={7} fill="#ffffff" opacity={0.55} />
    </g>
  );
}

function WaterfallFlow() {
  return (
    <g stroke="#ffffff" strokeWidth={2} opacity={0.75}>
      <line className="flow" x1={282} y1={344} x2={282} y2={440} />
      <line className="flow" style={{ animationDelay: '0.7s' }} x1={290} y1={344} x2={290} y2={440} />
      <line className="flow" style={{ animationDelay: '1.3s' }} x1={297} y1={344} x2={297} y2={440} />
    </g>
  );
}

function PondShimmer() {
  return (
    <g>
      <ellipse className="water-shimmer" cx={POND.cx - 40} cy={POND.cy - 8} rx={60} ry={4} fill="#ffffff" opacity={0.4} />
      <ellipse className="water-shimmer" style={{ animationDelay: '2s' }} cx={POND.cx + 60} cy={POND.cy + 10} rx={40} ry={3} fill="#ffffff" opacity={0.3} />
    </g>
  );
}

function Birds() {
  return (
    <g>
      {[
        [0, 120, 1, 0],
        [40, 140, 0.8, 4],
        [-30, 100, 0.7, 9],
        [10, 170, 0.6, 19],
      ].map(([x, y, s, d], i) => (
        <g key={i} className="bird" style={{ animationDelay: `${-d}s`, animationDuration: `${34 + i * 6}s` }}>
          <g transform={`translate(${x},${y}) scale(${s})`}>
            <path className="wing" d="M-10,0 Q-5,-7 0,0 Q5,-7 10,0" stroke="#2d3a44" strokeWidth={2.4} fill="none" strokeLinecap="round" />
          </g>
        </g>
      ))}
    </g>
  );
}

function Butterflies() {
  return (
    <g>
      {[
        [520, 640, '#ffd66b'],
        [1000, 660, '#f4a6c0'],
        [1380, 600, '#c5b3ff'],
        [180, 660, '#ffffff'],
      ].map(([x, y, c], i) => (
        <g key={i} className="butterfly" style={{ animationDelay: `${-i * 1.7}s` }}>
          <g transform={`translate(${x},${y})`}>
            <g className="wing" style={{ animationDuration: '0.5s' }}>
              <ellipse cx={-4} cy={0} rx={4.5} ry={3.5} fill={c as string} />
              <ellipse cx={4} cy={0} rx={4.5} ry={3.5} fill={c as string} />
            </g>
            <rect x={-0.6} y={-3} width={1.2} height={6} fill="#333" />
          </g>
        </g>
      ))}
    </g>
  );
}

function Fireflies({ visible }: { visible: number }) {
  const flies = useMemo(
    () =>
      Array.from({ length: 30 }).map((_, i) => ({
        x: 120 + hash(i * 5 + 77) * (SCENE_W - 240),
        y: HORIZON + 60 + hash(i * 9 + 13) * 220,
        d: hash(i * 3) * 6,
      })),
    [],
  );
  return (
    <g opacity={visible}>
      {flies.map((f, i) => (
        <g key={i} className="firefly" style={{ animationDelay: `${-f.d}s, ${-f.d * 2}s` }}>
          <circle cx={f.x} cy={f.y} r={7} fill="url(#fireflyGlow)" />
          <circle cx={f.x} cy={f.y} r={1.6} fill="#fff7c2" />
        </g>
      ))}
    </g>
  );
}

function Rabbit() {
  return (
    <g transform="translate(900,694)">
      <ellipse cx={0} cy={-8} rx={13} ry={9} fill="#c9b8a3" />
      <circle cx={10} cy={-16} r={6.5} fill="#c9b8a3" />
      <ellipse cx={9} cy={-28} rx={2.4} ry={8} fill="#c9b8a3" transform="rotate(-10 9 -28)" />
      <ellipse cx={13} cy={-27} rx={2.4} ry={7.5} fill="#bba892" transform="rotate(12 13 -27)" />
      <circle cx={-12} cy={-8} r={3.5} fill="#f2ece4" />
      <circle cx={12.5} cy={-17} r={1.1} fill="#2b2b2b" />
    </g>
  );
}

function Deer() {
  return (
    <g transform="translate(640,452) scale(0.9)">
      <ellipse cx={0} cy={-20} rx={22} ry={10} fill="#a8774c" />
      <path d="M16,-26 L24,-46 L30,-44 L24,-24 Z" fill="#a8774c" />
      <ellipse cx={30} cy={-48} rx={8} ry={5} fill="#a8774c" />
      <path d="M26,-52 L22,-64 M22,-64 L18,-68 M22,-64 L26,-70 M30,-53 L34,-64 M34,-64 L32,-70 M34,-64 L39,-68" stroke="#7a5638" strokeWidth={1.8} fill="none" strokeLinecap="round" />
      {[-14, -8, 10, 16].map((x, i) => (
        <rect key={i} x={x} y={-14} width={3} height={16} fill="#8e6340" />
      ))}
      <ellipse cx={-20} cy={-24} rx={4} ry={3} fill="#f0e6d8" />
      <circle cx={33} cy={-49} r={1} fill="#222" />
    </g>
  );
}

function Fox() {
  return (
    <g transform="translate(230,692)">
      <path d="M-14,-6 Q-34,-12 -38,-24 Q-26,-14 -12,-12 Z" fill="#d9773a" />
      <path d="M-38,-24 Q-36,-20 -32,-19 Z" fill="#fff" />
      <ellipse cx={0} cy={-10} rx={15} ry={8} fill="#d9773a" />
      <path d="M10,-16 L22,-20 L26,-12 L14,-8 Z" fill="#d9773a" />
      <path d="M14,-18 L16,-27 L20,-19 Z M20,-19 L23,-27 L25,-18 Z" fill="#c06428" />
      <path d="M22,-14 L28,-13 L24,-10 Z" fill="#f4efe6" />
      {[-8, -2, 6, 11].map((x, i) => (
        <rect key={i} x={x} y={-5} width={2.6} height={7} fill="#5a3a24" />
      ))}
      <circle cx={21} cy={-17} r={0.9} fill="#222" />
    </g>
  );
}

function Owl({ night }: { night: boolean }) {
  return (
    <g transform="translate(120,664)">
      <rect x={-14} y={-14} width={28} height={16} rx={3} fill="#6b4a33" />
      <ellipse cx={0} cy={-14} rx={14} ry={3} fill="#8a6445" />
      <ellipse cx={0} cy={-30} rx={10} ry={14} fill="#8a6a4e" />
      <path d="M-9,-40 L-6,-47 L-3,-41 Z M9,-40 L6,-47 L3,-41 Z" fill="#8a6a4e" />
      <circle cx={-4} cy={-34} r={3.6} fill={night ? '#ffe680' : '#f3e7cf'} />
      <circle cx={4} cy={-34} r={3.6} fill={night ? '#ffe680' : '#f3e7cf'} />
      <circle cx={-4} cy={-34} r={1.4} fill="#2a2a2a" />
      <circle cx={4} cy={-34} r={1.4} fill="#2a2a2a" />
      <path d="M-1.5,-30 L1.5,-30 L0,-27 Z" fill="#d79b3a" />
    </g>
  );
}

function Flower({ f, recent }: { f: FlowerModel; recent: boolean }) {
  const s = f.size;
  return (
    <g transform={`translate(${f.x},${f.y}) scale(${s})`}>
      <g className={recent ? 'grow-in' : undefined}>
        <path d="M0,0 Q-1,-7 0,-13" stroke="#4d8a45" strokeWidth={1.6} fill="none" />
        <ellipse cx={-3.5} cy={-5} rx={3} ry={1.4} fill="#5c9a4f" transform="rotate(-30 -3.5 -5)" />
        <g transform="translate(0,-14)">
          {[0, 72, 144, 216, 288].map((a) => (
            <ellipse key={a} cx={0} cy={-3.6} rx={2.6} ry={3.8} fill={f.hue} transform={`rotate(${a})`} />
          ))}
          <circle r={2} fill={f.center} />
        </g>
      </g>
    </g>
  );
}

function Seasonal({ season }: { season: Season }) {
  const items = useMemo(
    () =>
      Array.from({ length: 14 }).map((_, i) => ({
        x: 80 + hash(i * 41 + 5) * (SCENE_W - 80),
        d: hash(i * 29 + 1) * 12,
        dur: 10 + hash(i * 3 + 8) * 8,
      })),
    [],
  );
  if (season === 'verano') return null;
  const color = season === 'otono' ? ['#d9773a', '#e3b04b', '#b5482d'] : season === 'primavera' ? ['#f7c6dc', '#ffffff', '#f4a6c0'] : ['#ffffff'];
  return (
    <g>
      {items.map((it, i) => (
        <g key={i} className="fall" style={{ animationDelay: `${-it.d}s`, animationDuration: `${season === 'invierno' ? it.dur * 1.4 : it.dur}s` }}>
          {season === 'invierno' ? (
            <circle cx={it.x} cy={0} r={2.2} fill="#fff" opacity={0.9} />
          ) : (
            <ellipse cx={it.x} cy={0} rx={4} ry={2.2} fill={color[i % color.length]} />
          )}
        </g>
      ))}
    </g>
  );
}

function Fog({ active }: { active: boolean }) {
  return (
    <g className="fog-layer" style={{ opacity: active ? 1 : 0 }} pointerEvents="none">
      <rect x={0} y={0} width={SCENE_W} height={SCENE_H} fill="#8d99a3" opacity={0.32} />
      <g className="fog-drift">
        {[
          [300, 470, 420, 90],
          [900, 520, 520, 110],
          [1350, 460, 380, 90],
          [600, 640, 600, 90],
          [1200, 660, 500, 80],
          [800, 380, 700, 90],
        ].map(([x, y, rx, ry], i) => (
          <ellipse key={i} cx={x} cy={y} rx={rx} ry={ry} fill="url(#fogGrad)" />
        ))}
      </g>
      {active && (
        <g stroke="#dfe7ee" strokeWidth={1.4} opacity={0.5}>
          {Array.from({ length: 60 }).map((_, i) => (
            <line
              key={i}
              className="rain"
              style={{ animationDelay: `${-hash(i) * 0.9}s`, animationDuration: `${0.7 + hash(i + 3) * 0.5}s` }}
              x1={hash(i * 7) * (SCENE_W + 100)}
              y1={0}
              x2={hash(i * 7) * (SCENE_W + 100) - 6}
              y2={22}
            />
          ))}
        </g>
      )}
    </g>
  );
}

function TreeNode({ t, season, recent, onTree, still }: { t: TreeModel; season: Season; recent: boolean; onTree?: (t: TreeModel) => void; still?: boolean }) {
  return (
    <g
      className="tree-hit"
      transform={`translate(${t.x.toFixed(1)},${t.y.toFixed(1)}) scale(${t.scale.toFixed(3)})`}
      onClick={() => onTree?.(t)}
      role="button"
      aria-label={`Árbol número ${t.number}`}
    >
      <title>{`Árbol nº ${t.number} · ${t.hours} h de libertad`}</title>
      <ellipse cx={0} cy={2} rx={34} ry={6} fill="#000" opacity={0.16} />
      {t.milestone && <ellipse cx={0} cy={0} rx={46} ry={10} fill="url(#milestoneGlow)" />}
      <g className={recent ? 'grow-in' : t.sway && !still ? 'sway' : undefined} style={t.sway && !still ? { animationDelay: `${-t.seed * 7}s` } : undefined}>
        <TreeShape species={t.species} season={season} seed={t.seed} simple={t.simple} />
      </g>
    </g>
  );
}

function ForestSceneImpl({ model, phase, season, now, onTree, onFlower, className, view }: Props) {
  const g = GROUND[season];
  const sky = SKY[phase];
  const tint = PHASE_TINT[phase];
  const night = phase === 'noche';
  const dusk = phase === 'atardecer' || phase === 'amanecer';
  const sun = celestial(now);
  const has = (k: Parameters<typeof model.landscape.has>[0]) => model.landscape.has(k);
  const fauna = (k: Parameters<typeof model.fauna.has>[0]) => model.fauna.has(k);
  const nowMs = now.getTime();
  const streamWidth = (y: number) => 6 + ((y - HORIZON) / (SCENE_H - HORIZON)) * 30;

  const isRecentTree = (t: TreeModel) => nowMs - new Date(t.bornAt).getTime() < RECENT_MS;
  // Capas: lo quieto se dibuja una sola vez; lo animado va en capas ligeras encima
  // (así un bosque de miles de árboles sigue fluido).
  const staticTrees = model.trees.filter((t) => !t.sway && !isRecentTree(t));
  const livelyTrees = model.trees.filter((t) => t.sway || isRecentTree(t));
  const svgProps = {
    viewBox: view ? `${view.x} ${view.y} ${view.w} ${view.h}` : `0 0 ${SCENE_W} ${SCENE_H}`,
    preserveAspectRatio: 'xMidYMid slice',
    className: 'absolute inset-0 h-full w-full',
  } as const;
  const positioned = className?.includes('absolute') ? undefined : ({ position: 'relative' } as const);

  return (
    <div className={className} style={positioned} role="img" aria-label="Tu bosque de la tranquilidad">
      {/* Capa 1 · quieta */}
      <svg {...svgProps}>
      <defs>
        <linearGradient id="skyGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={sky[0]} />
          <stop offset="0.6" stopColor={sky[1]} />
          <stop offset="1" stopColor={sky[2]} />
        </linearGradient>
        <linearGradient id="groundGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={g.far} />
          <stop offset="0.45" stopColor={g.mid} />
          <stop offset="1" stopColor={g.front} />
        </linearGradient>
        <linearGradient id="waterGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={night ? '#2c4a6b' : '#8ccbe8'} />
          <stop offset="1" stopColor={night ? '#1b3550' : '#4d98c4'} />
        </linearGradient>
        <linearGradient id="fallGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#d8f0fb" />
          <stop offset="1" stopColor="#8ccbe8" />
        </linearGradient>
        <radialGradient id="sunGlow">
          <stop offset="0" stopColor="#fff6d5" stopOpacity="0.95" />
          <stop offset="0.35" stopColor="#ffe9a8" stopOpacity="0.5" />
          <stop offset="1" stopColor="#ffe9a8" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="moonGlow">
          <stop offset="0" stopColor="#e9f0ff" stopOpacity="0.7" />
          <stop offset="1" stopColor="#e9f0ff" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="fireflyGlow">
          <stop offset="0" stopColor="#fff7a8" stopOpacity="0.95" />
          <stop offset="1" stopColor="#fff7a8" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="villageFireGlow">
          <stop offset="0" stopColor="#ffb45e" stopOpacity="0.6" />
          <stop offset="1" stopColor="#ffb45e" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="fireGlow">
          <stop offset="0" stopColor="#ffb45e" stopOpacity="0.55" />
          <stop offset="1" stopColor="#ffb45e" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="milestoneGlow">
          <stop offset="0" stopColor="#ffe08a" stopOpacity="0.55" />
          <stop offset="1" stopColor="#ffe08a" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="ancestralGlow">
          <stop offset="0" stopColor="#fff2b8" stopOpacity="0.5" />
          <stop offset="1" stopColor="#fff2b8" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="fogGrad">
          <stop offset="0" stopColor="#eef2f5" stopOpacity="0.85" />
          <stop offset="1" stopColor="#eef2f5" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="auroraGrad" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#5ef2b0" stopOpacity="0" />
          <stop offset="0.3" stopColor="#5ef2b0" stopOpacity="0.55" />
          <stop offset="0.65" stopColor="#9b7bff" stopOpacity="0.45" />
          <stop offset="1" stopColor="#9b7bff" stopOpacity="0" />
        </linearGradient>
      </defs>

        <rect x={0} y={0} width={SCENE_W} height={HORIZON + 40} fill="url(#skyGrad)" />
        <Stars opacity={night ? 1 : dusk ? 0.25 : 0} />
        {has('aurora') && !night && !dusk && (
          <path d="M200,430 A600,380 0 0 1 1400,430" stroke="url(#auroraGrad)" strokeWidth={26} fill="none" opacity={0.35} />
        )}
        {sun.isDay ? (
          <g>
            <circle cx={sun.x} cy={sun.y} r={120} fill="url(#sunGlow)" />
            <circle cx={sun.x} cy={sun.y} r={34} fill="#fff3c4" />
          </g>
        ) : (
          <g>
            <circle cx={sun.x} cy={sun.y} r={90} fill="url(#moonGlow)" />
            <mask id="moonMask">
              <rect x={sun.x - 40} y={sun.y - 40} width={80} height={80} fill="#fff" />
              <circle cx={sun.x + 12} cy={sun.y - 7} r={23} fill="#000" />
            </mask>
            <circle cx={sun.x} cy={sun.y} r={26} fill="#eef2fb" mask="url(#moonMask)" />
          </g>
        )}
        <Mountains snowy={has('montanas')} color={g.mountain} phaseNight={night} />
        <path d="M0,410 C200,360 380,380 560,395 C760,410 900,360 1100,370 C1300,380 1450,350 1600,380 L1600,450 L0,450 Z" fill={g.hillFar} />
        <path d="M0,430 C240,400 420,420 640,425 C860,430 1040,398 1260,410 C1420,418 1520,404 1600,412 L1600,460 L0,460 Z" fill={g.hillNear} />
        {has('cascada') && <Waterfall />}
        <rect x={0} y={HORIZON} width={SCENE_W} height={SCENE_H - HORIZON} fill="url(#groundGrad)" />
        <path d={`M0,${HORIZON + 2} C400,${HORIZON - 10} 1200,${HORIZON + 14} 1600,${HORIZON}`} stroke={g.far} strokeWidth={8} fill="none" />
        <Grass g={g} density={has('pradera') ? 140 : 60} />
        {has('arroyo') && (
          <g>
            <path d={streamD((y) => streamWidth(y) + 5)} fill="#6f8f63" opacity={0.55} />
            <path d={streamD(streamWidth)} fill="url(#waterGrad)" />
          </g>
        )}
        {has('estanque') && <Pond night={night} />}
        {has('puente') && has('arroyo') && <Bridge />}
        {has('sendero') && <PathStones />}
        {has('helechos') && <Ferns />}
        {staticTrees.map((t) => (
          <TreeNode key={t.id} t={t} season={season} recent={false} onTree={onTree} still />
        ))}
        {model.village && <VillageLayer village={model.village} season={season} night={night} part="quieta" />}
        {model.stones.map((s, i) => (
          <g key={i} transform={`translate(${s.x},${s.y}) scale(${s.s})`}>
            <title>Piedra guardiana: una barrera activa</title>
            <ellipse cx={0} cy={0} rx={14} ry={4} fill="#000" opacity={0.18} />
            <ellipse cx={0} cy={-5} rx={13} ry={6} fill="#8d8a80" />
            <ellipse cx={1} cy={-14} rx={9} ry={5} fill="#a19e93" />
            <ellipse cx={0} cy={-21} rx={6} ry={3.6} fill="#b5b2a7" />
            <ellipse cx={-2} cy={-22} rx={2.5} ry={1.2} fill="#d6d3c9" />
          </g>
        ))}
        {model.flowers.map((f) => (
          <g key={f.id} className="tree-hit" onClick={() => onFlower?.(f)}>
            <title>{`Ola surfeada nº ${f.index}`}</title>
            <Flower f={f} recent={nowMs - new Date(f.urge.at).getTime() < RECENT_MS} />
          </g>
        ))}
        {fauna('conejo') && <Rabbit />}
        {fauna('ciervo') && <Deer />}
        {fauna('zorro') && <Fox />}
        {fauna('buho') && <Owl night={night} />}
      </svg>

      {/* Capa 2 · se mueve, pero bajo la luz del momento del día */}
      <svg {...svgProps} style={{ pointerEvents: 'none' }}>
        {has('aurora') && (night || dusk) && (
          <g className="aurora">
            <path d="M0,120 C300,40 520,180 800,90 C1080,10 1300,150 1600,70 L1600,170 C1300,240 1080,110 800,190 C520,270 300,140 0,220 Z" fill="url(#auroraGrad)" />
          </g>
        )}
        <Cloud x={200} y={120} s={1.2} opacity={night ? 0.15 : 0.85} delay={-20} color={night ? '#5a6a86' : '#ffffff'} />
        <Cloud x={700} y={80} s={0.9} opacity={night ? 0.12 : 0.75} delay={-70} color={night ? '#5a6a86' : '#ffffff'} />
        <Cloud x={1200} y={150} s={1} opacity={night ? 0.12 : 0.7} delay={-45} color={night ? '#5a6a86' : '#ffffff'} />
        {has('cascada') && <WaterfallFlow />}
        {has('arroyo') && <path className="flow" d={centerLineD()} stroke="#ffffff" strokeOpacity={0.55} strokeWidth={2} fill="none" />}
        {has('estanque') && <PondShimmer />}
        <g style={{ pointerEvents: 'auto' }}>
          {livelyTrees.map((t) => (
            <TreeNode key={t.id} t={t} season={season} recent={isRecentTree(t)} onTree={onTree} />
          ))}
        </g>
        {model.seedling && (
          <g transform={`translate(${model.seedling.x},${model.seedling.y}) scale(${model.seedling.scale})`}>
            <title>{`El próximo árbol está creciendo (${Math.round(model.seedling.progress * 100)} %)`}</title>
            <ellipse cx={0} cy={0} rx={18} ry={5} fill="#6b4a33" opacity={0.8} />
            <ellipse cx={0} cy={-6} rx={28} ry={18} fill="url(#milestoneGlow)" />
            <g className="seed-pulse">
              <path d="M0,0 L0,-16" stroke="#5ea25a" strokeWidth={2.5} />
              <ellipse cx={-6} cy={-16} rx={7} ry={3.5} fill="#7cc46f" transform="rotate(-25 -6 -16)" />
              <ellipse cx={6} cy={-18} rx={7} ry={3.5} fill="#8fd67f" transform="rotate(25 6 -18)" />
            </g>
          </g>
        )}
        {model.village && <VillageLayer village={model.village} season={season} night={night} part="fuego" />}
        <Seasonal season={season} />
      </svg>

      {/* Luz del momento del día (amanecer, atardecer, noche) */}
      <div className="pointer-events-none absolute inset-0" style={{ background: tint.color, opacity: tint.opacity }} />

      {/* Capa 3 · lo que brilla por encima y la neblina */}
      <svg {...svgProps} style={{ pointerEvents: 'none' }}>
        {fauna('aves') && !night && <Birds />}
        {has('mariposas') && phase === 'dia' && <Butterflies />}
        {fauna('luciernagas') && <Fireflies visible={night ? 1 : dusk ? 0.6 : 0} />}
        {model.village && <VillageLayer village={model.village} season={season} night={night} part="brillo" />}
        <Fog active={model.fog} />
      </svg>
    </div>
  );
}

export const ForestScene = memo(ForestSceneImpl);
