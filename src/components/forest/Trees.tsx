import { memo, type ReactElement } from 'react';
import type { SpeciesKey } from '../../content/milestones';
import type { Season } from '../../lib/dates';
import { foliage, type Foliage } from './palette';

const TRUNK = '#6b4a33';
const TRUNK_DARK = '#4f3524';

interface Props {
  species: SpeciesKey;
  season: Season;
  seed: number;
  /** Versión ligera para árboles lejanos (muchos árboles = fluidez). */
  simple?: boolean;
}

function SimpleTree({ species, season }: Props) {
  const f = foliage(species, season);
  if (species === 'pino' || species === 'cipres') {
    const narrow = species === 'cipres';
    return (
      <g>
        <rect x={-4} y={-16} width={8} height={18} fill={TRUNK} />
        <polygon points={narrow ? '0,-136 -15,-12 15,-12' : '0,-122 -40,-14 40,-14'} fill={f.main} />
        <polygon points={narrow ? '0,-136 15,-12 4,-12' : '0,-122 40,-14 10,-14'} fill={f.dark} opacity={0.6} />
      </g>
    );
  }
  return (
    <g>
      <rect x={-5} y={-50} width={10} height={52} fill={TRUNK} />
      <ellipse cx={0} cy={-84} rx={44} ry={38} fill={f.dark} />
      <ellipse cx={-6} cy={-90} rx={36} ry={31} fill={f.main} />
    </g>
  );
}

/** Copos de nieve sobre la copa en invierno */
function SnowCaps({ points }: { points: [number, number, number][] }) {
  return (
    <g fill="#ffffff" opacity={0.92}>
      {points.map(([x, y, r], i) => (
        <ellipse key={i} cx={x} cy={y} rx={r} ry={r * 0.45} />
      ))}
    </g>
  );
}

function Blobs({ f, blobs, highlight = true }: { f: Foliage; blobs: [number, number, number][]; highlight?: boolean }) {
  return (
    <g>
      {blobs.map(([x, y, r], i) => (
        <circle key={`d${i}`} cx={x + r * 0.12} cy={y + r * 0.16} r={r} fill={f.dark} />
      ))}
      {blobs.map(([x, y, r], i) => (
        <circle key={`m${i}`} cx={x} cy={y} r={r * 0.94} fill={f.main} />
      ))}
      {highlight &&
        blobs.map(([x, y, r], i) => <circle key={`l${i}`} cx={x - r * 0.3} cy={y - r * 0.32} r={r * 0.45} fill={f.light} opacity={0.75} />)}
    </g>
  );
}

function Pino({ season }: Props) {
  const f = foliage('pino', season);
  const tiers: [number, number, number][] = [
    [-118, -70, 24],
    [-96, -46, 32],
    [-72, -16, 40],
  ];
  return (
    <g>
      <rect x={-4.5} y={-22} width={9} height={24} rx={2} fill={TRUNK} />
      {[...tiers].reverse().map(([top, base, half], i) => (
        <g key={i}>
          <polygon points={`0,${top} ${-half},${base} ${half},${base}`} fill={f.main} />
          <polygon points={`0,${top} ${-half},${base} 0,${base}`} fill={f.light} opacity={0.55} />
          <polygon points={`0,${top} ${half},${base} ${half * 0.35},${base}`} fill={f.dark} opacity={0.6} />
        </g>
      ))}
      {season === 'invierno' && (
        <SnowCaps
          points={[
            [0, -108, 8],
            [-10, -84, 9],
            [9, -82, 8],
            [-14, -58, 11],
            [14, -56, 10],
          ]}
        />
      )}
    </g>
  );
}

function Cipres({ season }: Props) {
  const f = foliage('cipres', season);
  return (
    <g>
      <rect x={-3.5} y={-16} width={7} height={18} rx={2} fill={TRUNK} />
      <path d="M0,-140 C20,-110 24,-46 13,-12 L-13,-12 C-24,-46 -20,-110 0,-140 Z" fill={f.main} />
      <path d="M0,-140 C-20,-110 -24,-46 -13,-12 L-3,-12 C-10,-50 -8,-110 0,-140 Z" fill={f.light} opacity={0.5} />
      <path d="M0,-140 C20,-110 24,-46 13,-12 L7,-12 C14,-50 12,-110 0,-140 Z" fill={f.dark} opacity={0.6} />
      {season === 'invierno' && (
        <SnowCaps
          points={[
            [0, -128, 6],
            [-6, -96, 7],
            [7, -70, 7],
          ]}
        />
      )}
    </g>
  );
}

function Abedul({ season, seed }: Props) {
  const f = foliage('abedul', season);
  const lean = (seed - 0.5) * 6;
  return (
    <g>
      <path d={`M-4,2 L4,2 L${3 + lean},-92 L${-3 + lean},-92 Z`} fill="#efeee6" />
      {[-14, -30, -48, -66, -80].map((y, i) => (
        <rect key={i} x={i % 2 ? -3 + lean * ((-y) / 92) : 0 + lean * ((-y) / 92)} y={y} width={i % 2 ? 4 : 3} height={1.8} fill="#3b3b36" />
      ))}
      <path d={`M${lean * 0.6},-60 L${-16 + lean},-78`} stroke="#e3e1d8" strokeWidth={2.5} strokeLinecap="round" />
      <Blobs
        f={f}
        blobs={[
          [-15 + lean, -86, 20],
          [14 + lean, -92, 21],
          [0 + lean, -112, 20],
          [-4 + lean, -78, 16],
        ]}
      />
      {season === 'invierno' && (
        <SnowCaps
          points={[
            [0 + lean, -128, 11],
            [16 + lean, -110, 9],
            [-16 + lean, -102, 9],
          ]}
        />
      )}
    </g>
  );
}

function Roble({ season }: Props) {
  const f = foliage('roble', season);
  return (
    <g>
      <path d="M-9,2 C-7,-20 -8,-40 -5,-58 L5,-58 C8,-40 7,-20 9,2 Z" fill={TRUNK} />
      <path d="M-2,-46 C-12,-56 -22,-62 -30,-66 M2,-50 C12,-58 22,-64 30,-68" stroke={TRUNK} strokeWidth={4} fill="none" strokeLinecap="round" />
      <path d="M2,0 C4,-20 3,-40 5,-58 L5,-58 C8,-40 7,-20 9,2 Z" fill={TRUNK_DARK} opacity={0.6} />
      <Blobs
        f={f}
        blobs={[
          [-30, -74, 26],
          [30, -76, 26],
          [0, -100, 32],
          [-14, -64, 22],
          [16, -62, 22],
          [-2, -80, 26],
        ]}
      />
      {season === 'invierno' && (
        <SnowCaps
          points={[
            [0, -128, 16],
            [-30, -98, 12],
            [30, -100, 12],
          ]}
        />
      )}
    </g>
  );
}

function Cerezo({ season, seed }: Props) {
  const f = foliage('cerezo', season);
  const dots = season === 'primavera';
  return (
    <g>
      <path d="M-5,2 C-4,-18 -9,-34 -3,-54 L4,-54 C2,-34 6,-18 5,2 Z" fill="#5a3b2c" />
      <path d="M-2,-44 C-14,-50 -26,-58 -34,-60 M2,-48 C14,-54 24,-60 34,-60" stroke="#5a3b2c" strokeWidth={3.2} fill="none" strokeLinecap="round" />
      <g>
        {(
          [
            [-34, -66, 18],
            [34, -66, 18],
            [-16, -82, 22],
            [16, -84, 22],
            [0, -96, 20],
            [0, -66, 18],
          ] as [number, number, number][]
        ).map(([x, y, r], i) => (
          <g key={i}>
            <ellipse cx={x + 2} cy={y + 3} rx={r * 1.15} ry={r * 0.9} fill={f.dark} />
            <ellipse cx={x} cy={y} rx={r * 1.1} ry={r * 0.85} fill={f.main} />
            <ellipse cx={x - r * 0.35} cy={y - r * 0.3} rx={r * 0.5} ry={r * 0.35} fill={f.light} opacity={0.8} />
          </g>
        ))}
        {dots &&
          Array.from({ length: 16 }).map((_, i) => {
            const a = i * 2.39996 + seed * 6;
            const rr = 10 + ((i * 37) % 30);
            return <circle key={i} cx={Math.cos(a) * rr * 1.3} cy={-78 + Math.sin(a) * rr * 0.6} r={1.8} fill={f.accent} opacity={0.9} />;
          })}
      </g>
      {season === 'invierno' && (
        <SnowCaps
          points={[
            [0, -112, 12],
            [-18, -100, 10],
            [18, -102, 10],
          ]}
        />
      )}
    </g>
  );
}

function Arce({ season }: Props) {
  const f = foliage('arce', season);
  return (
    <g>
      <path d="M-5,2 C-4,-22 -5,-40 -3,-56 L3,-56 C5,-40 4,-22 5,2 Z" fill={TRUNK} />
      <path d="M0,-40 L-18,-58 M0,-46 L18,-62" stroke={TRUNK} strokeWidth={3} strokeLinecap="round" />
      <Blobs
        f={f}
        blobs={[
          [-26, -70, 20],
          [26, -72, 20],
          [-14, -94, 22],
          [14, -96, 22],
          [0, -116, 18],
          [0, -74, 20],
        ]}
      />
      {season === 'invierno' && (
        <SnowCaps
          points={[
            [0, -130, 11],
            [-16, -112, 9],
            [16, -114, 9],
          ]}
        />
      )}
    </g>
  );
}

function Sauce({ season, seed }: Props) {
  const f = foliage('sauce', season);
  const strands = Array.from({ length: 15 }).map((_, i) => {
    const x = -46 + i * 6.6;
    const len = 46 + ((i * 13 + seed * 40) % 26);
    return { x, len };
  });
  return (
    <g>
      <path d="M-7,2 C-5,-20 -8,-44 -3,-66 L4,-66 C8,-44 5,-20 7,2 Z" fill={TRUNK} />
      <ellipse cx={1} cy={-90} rx={50} ry={32} fill={f.dark} />
      <ellipse cx={0} cy={-93} rx={48} ry={30} fill={f.main} />
      <g stroke={f.main} strokeWidth={4.5} strokeLinecap="round" fill="none">
        {strands.map((s, i) => (
          <path key={i} d={`M${s.x},-82 Q${s.x + 3},${-82 + s.len * 0.5} ${s.x - 2},${-82 + s.len}`} />
        ))}
      </g>
      <g stroke={f.light} strokeWidth={2} strokeLinecap="round" fill="none" opacity={0.75}>
        {strands
          .filter((_, i) => i % 2 === 0)
          .map((s, i) => (
            <path key={i} d={`M${s.x - 1},-86 Q${s.x + 2},${-86 + s.len * 0.45} ${s.x - 2},${-86 + s.len * 0.85}`} />
          ))}
      </g>
      <ellipse cx={-14} cy={-104} rx={20} ry={10} fill={f.light} opacity={0.6} />
      {season === 'invierno' && (
        <SnowCaps
          points={[
            [0, -120, 18],
            [-28, -112, 10],
            [28, -112, 10],
          ]}
        />
      )}
    </g>
  );
}

function Jacaranda({ season, seed }: Props) {
  const f = foliage('jacaranda', season);
  return (
    <g>
      <path d="M-5,2 C-4,-24 -6,-44 -2,-64 L3,-64 C6,-44 4,-24 5,2 Z" fill="#5d4330" />
      <path d="M0,-50 C-14,-62 -30,-70 -44,-74 M0,-56 C14,-66 30,-74 44,-76" stroke="#5d4330" strokeWidth={3} fill="none" strokeLinecap="round" />
      {(
        [
          [-42, -80, 22, 13],
          [42, -82, 22, 13],
          [-20, -92, 26, 15],
          [20, -94, 26, 15],
          [0, -104, 26, 15],
          [0, -82, 24, 12],
        ] as [number, number, number, number][]
      ).map(([x, y, rx, ry], i) => (
        <g key={i}>
          <ellipse cx={x + 2} cy={y + 3} rx={rx} ry={ry} fill={f.dark} />
          <ellipse cx={x} cy={y} rx={rx * 0.96} ry={ry * 0.96} fill={f.main} />
          <ellipse cx={x - rx * 0.3} cy={y - ry * 0.35} rx={rx * 0.45} ry={ry * 0.4} fill={f.light} opacity={0.75} />
        </g>
      ))}
      {f.accent &&
        Array.from({ length: 12 }).map((_, i) => {
          const a = i * 2.39996 + seed * 5;
          return <circle key={i} cx={Math.cos(a) * (14 + (i % 4) * 9)} cy={-90 + Math.sin(a) * 10} r={1.7} fill={f.accent} />;
        })}
      {season === 'invierno' && (
        <SnowCaps
          points={[
            [0, -116, 14],
            [-22, -104, 10],
            [22, -106, 10],
          ]}
        />
      )}
    </g>
  );
}

function Ceiba({ season }: Props) {
  const f = foliage('ceiba', season);
  return (
    <g>
      <path d="M-26,2 L-8,-18 L-6,-110 L6,-110 L8,-18 L26,2 L12,2 L0,-10 L-12,2 Z" fill="#7a6a58" />
      <path d="M2,-108 L6,-110 L8,-18 L26,2 L16,2 L4,-14 Z" fill="#5f5243" opacity={0.7} />
      <path d="M0,-104 C-20,-116 -44,-124 -62,-126 M0,-108 C20,-118 44,-126 62,-126" stroke="#7a6a58" strokeWidth={4} fill="none" strokeLinecap="round" />
      {(
        [
          [-50, -132, 28, 12],
          [50, -132, 28, 12],
          [-18, -140, 32, 14],
          [22, -142, 32, 14],
          [0, -154, 28, 12],
        ] as [number, number, number, number][]
      ).map(([x, y, rx, ry], i) => (
        <g key={i}>
          <ellipse cx={x + 2} cy={y + 3} rx={rx} ry={ry} fill={f.dark} />
          <ellipse cx={x} cy={y} rx={rx * 0.96} ry={ry * 0.96} fill={f.main} />
          <ellipse cx={x - rx * 0.3} cy={y - ry * 0.35} rx={rx * 0.45} ry={ry * 0.4} fill={f.light} opacity={0.75} />
        </g>
      ))}
      {season === 'invierno' && (
        <SnowCaps
          points={[
            [0, -164, 16],
            [-48, -142, 12],
            [50, -142, 12],
          ]}
        />
      )}
    </g>
  );
}

function Ancestral({ season }: Props) {
  const f = foliage('ancestral', season);
  return (
    <g>
      <ellipse cx={0} cy={-100} rx={110} ry={90} fill="url(#ancestralGlow)" />
      <path d="M-30,2 C-18,-6 -16,-30 -14,-70 L14,-70 C16,-30 18,-6 30,2 Z" fill="#5b3f2c" />
      <path d="M-14,-60 C-30,-76 -50,-84 -70,-88 M14,-62 C30,-78 50,-86 70,-90 M0,-70 L0,-110" stroke="#5b3f2c" strokeWidth={7} fill="none" strokeLinecap="round" />
      <Blobs
        f={f}
        blobs={[
          [-64, -100, 30],
          [64, -102, 30],
          [-34, -126, 36],
          [34, -128, 36],
          [0, -150, 38],
          [0, -104, 34],
          [-40, -90, 26],
          [40, -90, 26],
        ]}
      />
      {Array.from({ length: 18 }).map((_, i) => {
        const a = i * 2.39996;
        const r = 20 + (i % 6) * 12;
        return <circle key={i} className="twinkle" style={{ animationDelay: `${i * 0.4}s` }} cx={Math.cos(a) * r * 1.4} cy={-118 + Math.sin(a) * r * 0.7} r={2.2} fill={f.accent} />;
      })}
    </g>
  );
}

const DRAW: Record<SpeciesKey, (p: Props) => ReactElement> = {
  pino: Pino,
  cipres: Cipres,
  abedul: Abedul,
  roble: Roble,
  cerezo: Cerezo,
  arce: Arce,
  sauce: Sauce,
  jacaranda: Jacaranda,
  ceiba: Ceiba,
  ancestral: Ancestral,
};

export const TreeShape = memo(function TreeShape(props: Props) {
  const Draw = props.simple ? SimpleTree : DRAW[props.species];
  return <Draw {...props} />;
});

/** Vista previa de una especie (para el panel de hitos y las fichas). */
export function TreeIcon({ species, season = 'verano', size = 64 }: { species: SpeciesKey; season?: Season; size?: number }) {
  const big = species === 'ceiba' || species === 'ancestral';
  return (
    <svg width={size} height={size} viewBox={big ? '-90 -200 180 210' : '-70 -150 140 160'} aria-hidden>
      <TreeShape species={species} season={season} seed={0.4} />
    </svg>
  );
}
