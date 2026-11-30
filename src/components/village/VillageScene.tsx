import { memo, type ReactNode } from 'react';
import type { DayPhase, Season } from '../../lib/dates';
import type { VillageModel } from '../../lib/village';
import { GROUND, PHASE_TINT, SKY } from '../forest/palette';
import { TreeShape } from '../forest/Trees';
import type { SpeciesKey } from '../../content/milestones';
import { hash } from '../../lib/forest';

const W = 1600;
const H = 600;
const HORIZON = 300;

function Tip({ children, title }: { children: ReactNode; title: string }) {
  return (
    <g>
      <title>{title}</title>
      {children}
    </g>
  );
}

const CLOTHES = ['#c9a27a', '#8fae8b', '#b98a6a', '#a7b7c9', '#d1b48c', '#9c8fb5', '#c98f7a', '#8fb5ae', '#b5a58f'];
const SKIN = ['#e3b994', '#c68f68', '#8d5a3b', '#f0caa5', '#a9724f', '#d9a57d'];

/** Persona sencilla, sentada o de pie. */
export function Person({ x, y, s = 1, i, seated, facing = 1 }: { x: number; y: number; s?: number; i: number; seated?: boolean; facing?: 1 | -1 }) {
  const cloth = CLOTHES[i % CLOTHES.length];
  const skin = SKIN[i % SKIN.length];
  const hair = ['#3b2a20', '#1f1a17', '#6b4a33', '#8a6a3f', '#2b2b2b'][i % 5];
  return (
    <g transform={`translate(${x},${y}) scale(${s * facing},${s})`}>
      <ellipse cx={0} cy={2} rx={22} ry={5} fill="#000" opacity={0.18} />
      {seated ? (
        <>
          <rect x={-8} y={-12} width={26} height={9} rx={4} fill={cloth} opacity={0.85} />
          <path d="M-14,-4 Q-15,-40 0,-44 Q15,-40 13,-4 Z" fill={cloth} />
        </>
      ) : (
        <>
          <rect x={-9} y={-24} width={7} height={24} rx={3} fill={cloth} opacity={0.8} />
          <rect x={2} y={-24} width={7} height={24} rx={3} fill={cloth} opacity={0.8} />
          <path d="M-14,-20 Q-15,-58 0,-62 Q15,-58 13,-20 Z" fill={cloth} />
        </>
      )}
      <g transform={`translate(0,${seated ? -54 : -72})`}>
        <circle r={11} fill={skin} />
        <path d="M-11,-2 Q-12,-14 0,-14 Q12,-14 11,-2 Q6,-9 0,-9 Q-6,-9 -11,-2 Z" fill={hair} />
      </g>
      <path
        d={seated ? 'M10,-32 Q22,-24 26,-16' : 'M10,-50 Q20,-38 22,-28'}
        stroke={skin}
        strokeWidth={5}
        fill="none"
        strokeLinecap="round"
      />
    </g>
  );
}

export function Hut({ x, y, s = 1 }: { x: number; y: number; s?: number }) {
  return (
    <g transform={`translate(${x},${y}) scale(${s})`}>
      <ellipse cx={0} cy={4} rx={90} ry={12} fill="#000" opacity={0.16} />
      <path d="M-80,0 Q-78,-70 0,-120 Q78,-70 80,0 Z" fill="#a67c52" />
      <path d="M-80,0 Q-78,-70 0,-120 L0,0 Z" fill="#b98d5f" />
      {[-60, -40, -20, 0, 20, 40, 60].map((dx, k) => (
        <path key={k} d={`M${dx},0 Q${dx * 0.7},-60 0,-118`} stroke="#7a5a3a" strokeWidth={2} fill="none" opacity={0.5} />
      ))}
      <path d="M-22,0 Q-22,-44 0,-48 Q22,-44 22,0 Z" fill="#3d2a1d" />
      <path d="M-8,-120 L0,-138 L8,-120" stroke="#7a5a3a" strokeWidth={4} fill="none" />
    </g>
  );
}

export function Fire({ big, night }: { big: boolean; night: boolean }) {
  return (
    <g>
      {night && <circle cx={0} cy={-20} r={big ? 190 : 140} fill="url(#fireGlow)" />}
      <path d="M-34,0 L34,-12 M-34,-12 L34,0" stroke="#6b4a33" strokeWidth={9} strokeLinecap="round" />
      <g className="flicker">
        <path d="M-24,-6 Q-26,-40 -6,-64 Q-4,-40 8,-34 Q10,-58 22,-66 Q34,-36 24,-6 Z" fill="#f2994a" />
        <path d="M-14,-6 Q-14,-30 0,-46 Q4,-28 12,-26 Q18,-14 14,-6 Z" fill="#ffd36e" />
      </g>
      {!night && (
        <g className="smoke" opacity={0.5}>
          <circle cx={2} cy={-90} r={10} fill="#d9d9d9" />
          <circle cx={10} cy={-115} r={13} fill="#e5e5e5" />
          <circle cx={4} cy={-145} r={16} fill="#eeeeee" />
        </g>
      )}
    </g>
  );
}

export function StoneRing() {
  return (
    <g>
      {Array.from({ length: 10 }).map((_, k) => {
        const a = (k / 10) * Math.PI * 2;
        return <ellipse key={k} cx={Math.cos(a) * 52} cy={Math.sin(a) * 14} rx={11} ry={7} fill={k % 2 ? '#9a978d' : '#86837a'} />;
      })}
    </g>
  );
}

export function Pot() {
  return (
    <g transform="translate(0,-46)">
      <path d="M-38,-60 L0,-96 L38,-60" stroke="#6b4a33" strokeWidth={4} fill="none" />
      <line x1={0} y1={-96} x2={0} y2={-30} stroke="#5a3d28" strokeWidth={2} />
      <path d="M-26,-30 Q-30,6 0,8 Q30,6 26,-30 Z" fill="#b5653a" />
      <ellipse cx={0} cy={-30} rx={26} ry={6} fill="#8a4b2a" />
      <ellipse cx={0} cy={-31} rx={20} ry={4} fill="#c79a4b" />
      <g className="smoke" opacity={0.6}>
        <circle cx={-6} cy={-50} r={6} fill="#fff" />
        <circle cx={6} cy={-66} r={8} fill="#fff" />
      </g>
    </g>
  );
}

export function Tools() {
  return (
    <g>
      <ellipse cx={0} cy={0} rx={40} ry={10} fill="#8d8a80" />
      <path d="M-28,-6 L-2,-12 L-6,-4 Z" fill="#5c5f66" />
      <rect x={-34} y={-8} width={10} height={5} rx={2} fill="#7a5a3a" />
      <path d="M8,-2 Q10,-22 26,-22 Q42,-22 42,-2 Z" fill="#a5a196" />
      <ellipse cx={25} cy={-21} rx={17} ry={4} fill="#7f7b71" />
      <ellipse cx={25} cy={-21} rx={11} ry={2.5} fill="#7fae5d" />
      <rect x={30} y={-42} width={6} height={24} rx={3} fill="#bdb8ab" transform="rotate(20 33 -30)" />
    </g>
  );
}

export function Basket() {
  const fruits: [number, number, string][] = [
    [-14, -24, '#e0533d'],
    [0, -28, '#f2a03d'],
    [14, -24, '#8e4fb0'],
    [-6, -34, '#f6d04d'],
    [8, -36, '#7fbf4a'],
  ];
  return (
    <g>
      <ellipse cx={0} cy={2} rx={32} ry={6} fill="#000" opacity={0.15} />
      {fruits.map(([x, y, c], k) => (
        <circle key={k} cx={x} cy={y} r={9} fill={c} />
      ))}
      <path d="M-28,-18 L28,-18 L22,0 L-22,0 Z" fill="#c49a5c" />
      {[0, 1, 2].map((k) => (
        <line key={k} x1={-26} y1={-12 + k * 5} x2={26} y2={-12 + k * 5} stroke="#9c7642" strokeWidth={2} />
      ))}
      <path d="M-24,-18 Q0,-52 24,-18" stroke="#9c7642" strokeWidth={3} fill="none" />
    </g>
  );
}

export function Garden({ crops, season }: { crops: number; season: Season }) {
  const leaf = season === 'invierno' ? '#9fb3a2' : season === 'otono' ? '#a7a34b' : '#5d9e4c';
  const kinds = ['calabaza', 'maiz', 'frijol', 'lechuga', 'zanahoria', 'tomate'];
  return (
    <g>
      {[0, 1, 2].map((r) => (
        <path key={r} d={`M${-130 + r * 8},${r * 26} L${130 - r * 8},${r * 26}`} stroke="#7a5a3f" strokeWidth={14} strokeLinecap="round" opacity={0.85} />
      ))}
      <path d="M-150,-14 L150,-14 M-150,64 L150,64" stroke="#8a6a46" strokeWidth={3} />
      {Array.from({ length: 18 }).map((_, k) => {
        const row = k % 3;
        const col = Math.floor(k / 3);
        const x = -110 + col * 44 + row * 6;
        const y = row * 26 - 4;
        const grown = k < crops;
        const kind = kinds[k % kinds.length];
        if (!grown) return <path key={k} d={`M${x},${y} l0,-8 M${x},${y - 6} l-4,-3 M${x},${y - 6} l4,-3`} stroke={leaf} strokeWidth={2} />;
        return (
          <g key={k} transform={`translate(${x},${y})`}>
            <title>{`Cultivo de ${kind}: una comida casera`}</title>
            {kind === 'calabaza' && <ellipse cx={0} cy={-8} rx={12} ry={9} fill="#e8892f" />}
            {kind === 'maiz' && (
              <>
                <line x1={0} y1={0} x2={0} y2={-38} stroke={leaf} strokeWidth={3} />
                <ellipse cx={4} cy={-24} rx={4} ry={9} fill="#f2c94c" />
                <path d="M0,-30 q-10,-6 -12,-14 M0,-20 q10,-6 12,-12" stroke={leaf} strokeWidth={2} fill="none" />
              </>
            )}
            {kind === 'frijol' && (
              <>
                <line x1={0} y1={0} x2={0} y2={-34} stroke="#8a6a46" strokeWidth={2} />
                <path d="M0,-8 q8,-6 0,-12 q-8,-6 0,-12" stroke={leaf} strokeWidth={3} fill="none" />
                <ellipse cx={5} cy={-18} rx={2.5} ry={6} fill="#6a8f3a" />
              </>
            )}
            {kind === 'lechuga' && <circle cx={0} cy={-7} r={9} fill="#8fcf6a" />}
            {kind === 'zanahoria' && <path d="M-5,-4 l5,-14 l5,14 M0,-18 l-4,-6 M0,-18 l4,-6" stroke={leaf} strokeWidth={3} fill="#e8892f" />}
            {kind === 'tomate' && (
              <>
                <line x1={0} y1={0} x2={0} y2={-26} stroke={leaf} strokeWidth={3} />
                <circle cx={-5} cy={-12} r={5} fill="#e0533d" />
                <circle cx={5} cy={-18} r={5} fill="#e0533d" />
              </>
            )}
          </g>
        );
      })}
    </g>
  );
}

export function FruitTree({ fruit, season }: { fruit: string; season: Season }) {
  return (
    <g>
      <TreeShape species="roble" season={season === 'invierno' ? 'invierno' : 'verano'} seed={0.3} />
      {season !== 'invierno' &&
        Array.from({ length: 9 }).map((_, k) => {
          const a = k * 2.4;
          return <circle key={k} cx={Math.cos(a) * (14 + (k % 3) * 9)} cy={-82 + Math.sin(a) * 16} r={4.5} fill={fruit} />;
        })}
    </g>
  );
}

export function Berries() {
  return (
    <g>
      <ellipse cx={0} cy={-14} rx={34} ry={20} fill="#3f7d46" />
      {Array.from({ length: 10 }).map((_, k) => (
        <circle key={k} cx={-24 + (k % 5) * 12} cy={-22 + Math.floor(k / 5) * 12} r={3.5} fill={k % 2 ? '#5b4fb0' : '#c2304a'} />
      ))}
    </g>
  );
}

export function Well() {
  return (
    <g>
      <ellipse cx={0} cy={4} rx={44} ry={8} fill="#000" opacity={0.15} />
      <path d="M-34,0 L-34,-34 L34,-34 L34,0 Z" fill="#8d8a80" />
      <ellipse cx={0} cy={-34} rx={34} ry={9} fill="#6d6a61" />
      <ellipse cx={0} cy={-34} rx={26} ry={6} fill="#2c5b78" />
      <line x1={-30} y1={-34} x2={-30} y2={-90} stroke="#6b4a33" strokeWidth={6} />
      <line x1={30} y1={-34} x2={30} y2={-90} stroke="#6b4a33" strokeWidth={6} />
      <path d="M-42,-86 L0,-112 L42,-86 Z" fill="#a67c52" />
      <line x1={0} y1={-88} x2={0} y2={-60} stroke="#5a3d28" strokeWidth={2} />
      <rect x={-8} y={-60} width={16} height={14} rx={2} fill="#8a6445" />
    </g>
  );
}

export function Granary() {
  return (
    <g>
      {[-40, -14, 14, 40].map((x) => (
        <rect key={x} x={x - 3} y={-20} width={6} height={22} fill="#6b4a33" />
      ))}
      <rect x={-56} y={-90} width={112} height={72} rx={6} fill="#b98d5f" />
      <path d="M-66,-88 L0,-140 L66,-88 Z" fill="#c9a66b" />
      <rect x={-14} y={-70} width={28} height={40} rx={3} fill="#5a3d28" />
      {[-40, 40].map((x) => (
        <g key={x} transform={`translate(${x},-30)`}>
          <path d="M-10,0 Q-12,-22 0,-24 Q12,-22 10,0 Z" fill="#e8d9b5" />
          <path d="M-4,-24 L4,-24" stroke="#9c8a62" strokeWidth={3} />
        </g>
      ))}
    </g>
  );
}

export function Mill() {
  return (
    <g>
      <ellipse cx={0} cy={2} rx={42} ry={9} fill="#000" opacity={0.15} />
      <rect x={-36} y={-22} width={72} height={22} rx={8} fill="#8d8a80" />
      <ellipse cx={0} cy={-22} rx={36} ry={9} fill="#a5a196" />
      <rect x={-30} y={-38} width={60} height={14} rx={6} fill="#9a978d" />
      <ellipse cx={0} cy={-38} rx={30} ry={7} fill="#b5b1a6" />
      <line x1={0} y1={-40} x2={58} y2={-56} stroke="#6b4a33" strokeWidth={6} strokeLinecap="round" />
      <ellipse cx={-30} cy={-4} rx={8} ry={3} fill="#f0e6cf" />
    </g>
  );
}

export function Loom() {
  const threads = ['#c2304a', '#f2c94c', '#5b8fd1', '#7fbf4a', '#e8892f', '#8e4fb0'];
  return (
    <g>
      <line x1={-40} y1={0} x2={-40} y2={-90} stroke="#6b4a33" strokeWidth={6} />
      <line x1={40} y1={0} x2={40} y2={-90} stroke="#6b4a33" strokeWidth={6} />
      <line x1={-46} y1={-86} x2={46} y2={-86} stroke="#6b4a33" strokeWidth={6} />
      <line x1={-46} y1={-14} x2={46} y2={-14} stroke="#6b4a33" strokeWidth={5} />
      {threads.map((c, k) => (
        <rect key={k} x={-34} y={-80 + k * 10} width={68} height={8} fill={c} opacity={0.9} />
      ))}
    </g>
  );
}

export function Table() {
  return (
    <g>
      <ellipse cx={0} cy={6} rx={170} ry={14} fill="#000" opacity={0.15} />
      <rect x={-160} y={-34} width={320} height={16} rx={4} fill="#9c7642" />
      {[-140, -50, 50, 140].map((x) => (
        <rect key={x} x={x - 4} y={-20} width={8} height={24} fill="#7a5a3a" />
      ))}
      {[-120, -60, 0, 60, 120].map((x, k) => (
        <g key={x} transform={`translate(${x},-36)`}>
          <path d="M-14,0 Q0,12 14,0 Z" fill="#d7c4a1" />
          <circle cx={-4} cy={-1} r={3} fill={['#e0533d', '#7fbf4a', '#f2c94c', '#e8892f', '#8e4fb0'][k]} />
          <circle cx={4} cy={-1} r={3} fill="#5d9e4c" />
        </g>
      ))}
    </g>
  );
}

export function Lantern({ night }: { night: boolean }) {
  return (
    <g>
      <line x1={0} y1={0} x2={0} y2={-80} stroke="#6b4a33" strokeWidth={4} />
      <line x1={0} y1={-80} x2={14} y2={-80} stroke="#6b4a33" strokeWidth={3} />
      {night && <circle cx={14} cy={-66} r={34} fill="url(#fireGlow)" />}
      <rect x={7} y={-76} width={14} height={18} rx={4} fill={night ? '#ffd36e' : '#e8d29a'} stroke="#8a6445" strokeWidth={2} />
    </g>
  );
}

function VillageSceneImpl({ village, phase, season, className }: { village: VillageModel; phase: DayPhase; season: Season; className?: string }) {
  const g = GROUND[season];
  const sky = SKY[phase];
  const tint = PHASE_TINT[phase];
  const night = phase === 'noche';
  const has = (k: Parameters<typeof village.unlocked.has>[0]) => village.unlocked.has(k);
  const edgeSpecies: SpeciesKey[] = ['pino', 'roble', 'abedul', 'pino', 'arce', 'cipres', 'roble', 'pino'];

  // Personas: posiciones alrededor del fuego y paseando
  const people: { x: number; y: number; seated?: boolean; facing?: 1 | -1 }[] = [];
  if (has('humano1')) people.push({ x: 712, y: 470, seated: true, facing: 1 });
  if (has('humano2')) people.push({ x: 892, y: 478, seated: true, facing: -1 });
  if (has('humano3')) people.push({ x: 1010, y: 520 });
  const extraSpots = [
    { x: 560, y: 540 },
    { x: 1250, y: 560 },
    { x: 380, y: 520 },
    { x: 1450, y: 540 },
    { x: 760, y: 575 },
    { x: 1120, y: 470 },
  ];
  for (let k = 0; k < village.extraPeople; k++) people.push(extraSpots[k]);

  return (
    <div className={className} style={{ position: className?.includes('absolute') ? undefined : 'relative' }} role="img" aria-label="Tu aldea">
      <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMid slice" className="absolute inset-0 h-full w-full">
        <defs>
          <linearGradient id="vSky" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor={sky[0]} />
            <stop offset="0.6" stopColor={sky[1]} />
            <stop offset="1" stopColor={sky[2]} />
          </linearGradient>
          <linearGradient id="vGround" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor={g.far} />
            <stop offset="1" stopColor={g.front} />
          </linearGradient>
          <radialGradient id="fireGlow">
            <stop offset="0" stopColor="#ffb45e" stopOpacity="0.55" />
            <stop offset="1" stopColor="#ffb45e" stopOpacity="0" />
          </radialGradient>
        </defs>
        <rect x={0} y={0} width={W} height={HORIZON + 30} fill="url(#vSky)" />
        <path d="M0,280 C220,230 420,250 640,262 C860,274 1100,226 1300,240 C1450,250 1540,236 1600,246 L1600,320 L0,320 Z" fill={g.hillFar} />
        <rect x={0} y={HORIZON} width={W} height={H - HORIZON} fill="url(#vGround)" />
        {/* Borde del bosque */}
        {Array.from({ length: 22 }).map((_, k) => {
          const x = 20 + k * 74 + hash(k + 3) * 30;
          const y = 300 + hash(k + 9) * 26;
          return (
            <g key={k} transform={`translate(${x},${y}) scale(${0.55 + hash(k) * 0.25})`}>
              <TreeShape species={edgeSpecies[k % edgeSpecies.length]} season={season} seed={hash(k)} simple={k % 3 !== 0} />
            </g>
          );
        })}
        {/* Sendero hacia la fogata */}
        <path d="M800,600 C790,560 810,530 800,500" stroke="#b9a37f" strokeWidth={46} strokeLinecap="round" fill="none" opacity={0.5} />

        {village.wins === 0 && (
          <g transform="translate(800,480)">
            <title>Aquí se encenderá tu primera fogata</title>
            <ellipse cx={0} cy={0} rx={60} ry={14} fill="#7a5a3f" opacity={0.45} />
            <path d="M-20,-2 L20,-10 M-20,-10 L20,-2" stroke="#6b4a33" strokeWidth={7} strokeLinecap="round" />
          </g>
        )}

        {has('telar') && (
          <Tip title="Telar">
            <g transform="translate(250,450)">
              <Loom />
            </g>
          </Tip>
        )}
        {has('choza1') && (
          <Tip title="Primera choza">
            <Hut x={440} y={420} />
          </Tip>
        )}
        {has('choza2') && (
          <Tip title="Segunda choza">
            <Hut x={1180} y={410} s={0.9} />
          </Tip>
        )}
        {Array.from({ length: village.extraHuts }).map((_, k) => (
          <Hut key={k} x={[90, 1530, 640][k]} y={[400, 395, 390][k]} s={0.7} />
        ))}
        {has('granero') && (
          <Tip title="Granero de semillas">
            <g transform="translate(1400,410)">
              <Granary />
            </g>
          </Tip>
        )}
        {has('frutales') && (
          <Tip title="Frutales y bayas">
            <g transform="translate(1290,470) scale(1.1)">
              <FruitTree fruit="#e0533d" season={season} />
            </g>
            <g transform="translate(1530,480) scale(0.95)">
              <FruitTree fruit="#f2a03d" season={season} />
            </g>
            <g transform="translate(1410,520)">
              <Berries />
            </g>
          </Tip>
        )}
        {has('molino') && (
          <Tip title="Molino de piedra">
            <g transform="translate(1060,470)">
              <Mill />
            </g>
          </Tip>
        )}
        {has('huerto') && (
          <Tip title={`Huerto · ${village.crops} cultivos (uno por comida casera)`}>
            <g transform="translate(330,520)">
              <Garden crops={village.crops} season={season} />
            </g>
          </Tip>
        )}
        {has('pozo') && (
          <Tip title="Pozo de agua">
            <g transform="translate(1200,560)">
              <Well />
            </g>
          </Tip>
        )}

        {/* Centro: fogata */}
        {has('fogata') && (
          <g transform="translate(800,490)">
            {has('piedras') && <StoneRing />}
            <Tip title="Fogata">
              <Fire big={has('olla')} night={night} />
            </Tip>
            {has('olla') && (
              <Tip title="Olla de barro con legumbres">
                <Pot />
              </Tip>
            )}
          </g>
        )}
        {has('herramientas') && (
          <Tip title="Herramientas de piedra: cuchillo y mortero">
            <g transform="translate(640,540)">
              <Tools />
            </g>
          </Tip>
        )}
        {has('cesta') && (
          <Tip title="Cesta de recolección">
            <g transform="translate(960,560)">
              <Basket />
            </g>
          </Tip>
        )}
        {people.map((p, k) => (
          <Person key={k} i={k} x={p.x} y={p.y} seated={p.seated} facing={p.facing} s={1.25} />
        ))}
        {has('mesa') && (
          <Tip title="Mesa compartida">
            <g transform="translate(800,596)">
              <Table />
            </g>
          </Tip>
        )}
        {has('farolillos') &&
          [180, 600, 1000, 1340].map((x) => (
            <g key={x} transform={`translate(${x},${560 - (x % 3) * 8})`}>
              <Lantern night={night} />
            </g>
          ))}
      </svg>
      <div className="pointer-events-none absolute inset-0" style={{ background: tint.color, opacity: tint.opacity }} />
      {night && has('fogata') && (
        <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMid slice" className="pointer-events-none absolute inset-0 h-full w-full">
          <circle cx={800} cy={470} r={210} fill="url(#fireGlow)" />
          <g transform="translate(800,490)" className="flicker">
            <path d="M-14,-6 Q-14,-30 0,-46 Q4,-28 12,-26 Q18,-14 14,-6 Z" fill="#ffd36e" opacity={0.9} />
          </g>
        </svg>
      )}
    </div>
  );
}

export const VillageScene = memo(VillageSceneImpl);
