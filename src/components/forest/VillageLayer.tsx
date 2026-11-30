import type { ReactNode } from 'react';
import type { Season } from '../../lib/dates';
import type { VillageModel } from '../../lib/village';
import {
  Basket,
  Berries,
  Fire,
  FruitTree,
  Garden,
  Granary,
  Hut,
  Lantern,
  Loom,
  Mill,
  Person,
  Pot,
  StoneRing,
  Table,
  Tools,
  Well,
} from '../village/VillageScene';

/** Posiciones de la aldea dentro del claro del bosque (coordenadas del paisaje). */
const FIRE = { x: 1300, y: 618, s: 0.55 };

function At({ x, y, s, title, children }: { x: number; y: number; s: number; title: string; children: ReactNode }) {
  return (
    <g transform={`translate(${x},${y}) scale(${s})`}>
      <title>{title}</title>
      {children}
    </g>
  );
}

/**
 * La aldea dibujada en el mismo paisaje que el bosque.
 * part="quieta": todo lo que no se mueve · "fuego": llamas y vapor animados · "brillo": luz de la fogata de noche.
 */
export function VillageLayer({ village, season, night, part }: { village: VillageModel; season: Season; night: boolean; part: 'quieta' | 'fuego' | 'brillo' }) {
  const has = (k: Parameters<typeof village.unlocked.has>[0]) => village.unlocked.has(k);

  if (part === 'brillo') {
    if (!night || !has('fogata')) return null;
    return (
      <g pointerEvents="none">
        <circle cx={FIRE.x} cy={FIRE.y - 12} r={has('olla') ? 130 : 100} fill="url(#villageFireGlow)" />
        {has('farolillos') &&
          [1050, 1185, 1425, 1565].map((x) => <circle key={x} cx={x + 8} cy={662} r={26} fill="url(#villageFireGlow)" />)}
      </g>
    );
  }

  if (part === 'fuego') {
    if (!has('fogata')) return null;
    return (
      <g transform={`translate(${FIRE.x},${FIRE.y}) scale(${FIRE.s})`}>
        <Fire big={has('olla')} night={false} />
        {has('olla') && <Pot />}
      </g>
    );
  }

  const people: { x: number; y: number; seated?: boolean; facing?: 1 | -1 }[] = [];
  if (has('humano1')) people.push({ x: 1256, y: 616, seated: true, facing: 1 });
  if (has('humano2')) people.push({ x: 1346, y: 622, seated: true, facing: -1 });
  if (has('humano3')) people.push({ x: 1398, y: 664 });
  const extra = [
    { x: 1170, y: 690 },
    { x: 1500, y: 650 },
    { x: 1090, y: 630 },
    { x: 1560, y: 690 },
    { x: 1440, y: 700 },
    { x: 1215, y: 560 },
  ];
  for (let k = 0; k < village.extraPeople; k++) people.push(extra[k]);

  return (
    <g>
      {/* Claro de tierra apisonada alrededor del fuego */}
      {village.wins > 0 && <ellipse cx={FIRE.x} cy={FIRE.y + 14} rx={150} ry={40} fill="#a38a62" opacity={0.28} />}
      {village.wins === 0 && (
        <At x={FIRE.x} y={FIRE.y} s={FIRE.s} title="Aquí se encenderá la primera fogata de tu aldea">
          <ellipse cx={0} cy={0} rx={60} ry={14} fill="#7a5a3f" opacity={0.45} />
          <path d="M-20,-2 L20,-10 M-20,-10 L20,-2" stroke="#6b4a33" strokeWidth={7} strokeLinecap="round" />
        </At>
      )}
      {has('granero') && (
        <At x={1252} y={540} s={0.4} title="Granero de semillas">
          <Granary />
        </At>
      )}
      {has('choza1') && (
        <At x={1128} y={560} s={0.5} title="Primera choza">
          <Hut x={0} y={0} />
        </At>
      )}
      {has('choza2') && (
        <At x={1470} y={555} s={0.46} title="Segunda choza">
          <Hut x={0} y={0} />
        </At>
      )}
      {Array.from({ length: village.extraHuts }).map((_, k) => (
        <At key={k} x={[1560, 1365, 1050][k]} y={[590, 540, 600][k]} s={0.38} title="Choza">
          <Hut x={0} y={0} />
        </At>
      ))}
      {has('telar') && (
        <At x={1040} y={640} s={0.42} title="Telar">
          <Loom />
        </At>
      )}
      {has('frutales') && (
        <>
          <At x={1545} y={630} s={0.48} title="Frutal">
            <FruitTree fruit="#e0533d" season={season} />
          </At>
          <At x={1505} y={705} s={0.5} title="Bayas">
            <Berries />
          </At>
        </>
      )}
      {has('molino') && (
        <At x={1192} y={612} s={0.5} title="Molino de piedra">
          <Mill />
        </At>
      )}
      {has('pozo') && (
        <At x={1462} y={630} s={0.5} title="Pozo de agua">
          <Well />
        </At>
      )}
      {has('fogata') && has('piedras') && (
        <g transform={`translate(${FIRE.x},${FIRE.y}) scale(${FIRE.s})`}>
          <StoneRing />
        </g>
      )}
      {has('herramientas') && (
        <At x={1218} y={660} s={0.5} title="Herramientas de piedra: cuchillo y mortero">
          <Tools />
        </At>
      )}
      {has('huerto') && (
        <At x={1110} y={688} s={0.4} title={`Huerto · ${village.crops} cultivos (uno por comida casera)`}>
          <Garden crops={village.crops} season={season} />
        </At>
      )}
      {has('cesta') && (
        <At x={1365} y={688} s={0.5} title="Cesta de recolección">
          <Basket />
        </At>
      )}
      {people.map((p, k) => (
        <Person key={k} i={k} x={p.x} y={p.y} seated={p.seated} facing={p.facing} s={0.62} />
      ))}
      {has('mesa') && (
        <At x={1300} y={712} s={0.42} title="Mesa compartida">
          <Table />
        </At>
      )}
      {has('farolillos') &&
        [1050, 1185, 1425, 1565].map((x) => (
          <At key={x} x={x} y={706} s={0.55} title="Farolillo">
            <Lantern night={night} />
          </At>
        ))}
    </g>
  );
}
