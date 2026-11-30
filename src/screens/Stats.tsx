import { useMemo, useState, type ReactNode } from 'react';
import { Clock, Flower2, HeartPulse, Lightbulb, TreePine } from 'lucide-react';
import { useStore } from '../store';
import { computeInsights } from '../lib/insights';
import { SectionTitle } from '../components/ui';

interface Tip {
  x: number;
  y: number;
  text: string;
}

function ChartCard({
  title,
  subtitle,
  icon,
  children,
  table,
}: {
  title: string;
  subtitle?: string;
  icon: ReactNode;
  children: ReactNode;
  table?: { head: string[]; rows: (string | number)[][] };
}) {
  return (
    <div className="card relative flex flex-col p-6">
      <div className="mb-4 flex items-start gap-3">
        <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-surface2 text-moss">{icon}</div>
        <div>
          <h2 className="text-lg font-extrabold leading-tight">{title}</h2>
          {subtitle && <p className="text-sm text-muted">{subtitle}</p>}
        </div>
      </div>
      <div className="flex-1">{children}</div>
      {table && table.rows.length > 0 && (
        <details className="mt-3 text-sm">
          <summary className="cursor-pointer text-xs font-bold text-faint hover:text-muted">Ver como tabla</summary>
          <table className="mt-2 w-full text-left">
            <thead>
              <tr className="text-faint">
                {table.head.map((h) => (
                  <th key={h} className="py-1 pr-3 font-bold">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {table.rows.map((r, i) => (
                <tr key={i} className="border-t border-line/50 text-muted">
                  {r.map((c, j) => (
                    <td key={j} className="py-1 pr-3">
                      {c}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </details>
      )}
    </div>
  );
}

function Tooltip({ tip }: { tip: Tip | null }) {
  if (!tip) return null;
  return (
    <div
      className="pointer-events-none absolute z-10 -translate-x-1/2 -translate-y-full whitespace-nowrap rounded-lg border border-line bg-surface px-3 py-1.5 text-xs font-bold text-ink shadow-soft"
      style={{ left: tip.x, top: tip.y - 8 }}
    >
      {tip.text}
    </div>
  );
}

function Empty({ children }: { children: ReactNode }) {
  return <div className="grid h-[200px] place-items-center rounded-xl border border-dashed border-line px-6 text-center text-sm text-faint">{children}</div>;
}

/** Barras verticales de una sola serie, con barras resaltadas opcionales. */
function Bars({
  values,
  labels,
  highlight,
  tipText,
  height = 200,
  labelEvery = 1,
  valueLabel,
}: {
  values: number[];
  labels: string[];
  highlight?: (i: number) => boolean;
  tipText: (i: number) => string;
  height?: number;
  labelEvery?: number;
  valueLabel?: (i: number) => string | null;
}) {
  const [tip, setTip] = useState<Tip | null>(null);
  const W = 600;
  const top = 18;
  const bottom = 26;
  const H = height;
  const plotH = H - top - bottom;
  const max = Math.max(1, ...values);
  const slot = W / values.length;
  const barW = Math.max(4, slot - 2); // 2px de separación entre barras
  const ticks = [0, Math.ceil(max / 2), max].filter((v, i, a) => a.indexOf(v) === i);

  return (
    <div className="relative" onMouseLeave={() => setTip(null)}>
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full" style={{ height }} role="img">
        {ticks.map((t) => {
          const y = top + plotH - (t / max) * plotH;
          return (
            <g key={t}>
              <line x1={0} x2={W} y1={y} y2={y} stroke="rgb(var(--line))" strokeWidth={1} opacity={0.6} />
              <text x={0} y={y - 3} fontSize={10} fill="rgb(var(--faint))">
                {t}
              </text>
            </g>
          );
        })}
        {values.map((v, i) => {
          const h = (v / max) * plotH;
          const x = i * slot + (slot - barW) / 2;
          const y = top + plotH - h;
          const hl = highlight?.(i);
          const r = Math.min(4, barW / 2, h);
          const vl = valueLabel?.(i);
          return (
            <g key={i}>
              {v > 0 && (
                <path
                  d={`M${x},${top + plotH} L${x},${y + r} Q${x},${y} ${x + r},${y} L${x + barW - r},${y} Q${x + barW},${y} ${x + barW},${y + r} L${x + barW},${top + plotH} Z`}
                  fill={hl ? 'rgb(var(--earth))' : highlight ? 'rgb(var(--chart-neutral))' : 'rgb(var(--moss))'}
                />
              )}
              {vl && v > 0 && (
                <text x={x + barW / 2} y={y - 5} textAnchor="middle" fontSize={11} fontWeight={700} fill="rgb(var(--ink))">
                  {vl}
                </text>
              )}
              {i % labelEvery === 0 && (
                <text x={i * slot + slot / 2} y={H - 8} textAnchor="middle" fontSize={11} fill="rgb(var(--faint))">
                  {labels[i]}
                </text>
              )}
              <rect
                x={i * slot}
                y={top}
                width={slot}
                height={plotH}
                fill="transparent"
                onMouseEnter={(e) => {
                  const svg = (e.currentTarget.ownerSVGElement as SVGSVGElement).getBoundingClientRect();
                  setTip({ x: ((i * slot + slot / 2) / W) * svg.width, y: (y / H) * svg.height, text: tipText(i) });
                }}
              />
            </g>
          );
        })}
        <line x1={0} x2={W} y1={top + plotH} y2={top + plotH} stroke="rgb(var(--line))" strokeWidth={1} />
      </svg>
      <Tooltip tip={tip} />
    </div>
  );
}

export function Stats() {
  const { data, progress, now } = useStore();
  const ins = useMemo(() => computeInsights(data, progress, now), [data, progress, now]);
  const hasHours = ins.hours.some((h) => h > 0);
  const hasHalt = ins.halt.some((h) => h.count > 0);
  const riskSet = new Set<number>(ins.riskWindow ? [ins.riskWindow.from, (ins.riskWindow.from + 1) % 24] : []);
  const maxHalt = Math.max(1, ...ins.halt.map((h) => h.count));
  const fmtH = (h: number) => `${String(h).padStart(2, '0')}:00`;

  return (
    <div className="mx-auto max-w-[1180px]">
      <SectionTitle eyebrow="Insights conductuales" title="Estadísticas">
        Patrones, no juicios. Cuanto más uses el SOS, el ritual y el registro de disparadores, más claro se vuelve tu mapa.
      </SectionTitle>

      {ins.messages.length > 0 && (
        <div className="card mb-6 space-y-2 p-5">
          {ins.messages.map((m) => (
            <div key={m} className="flex gap-3 text-sm">
              <Lightbulb size={18} className="mt-0.5 shrink-0 text-earth" />
              <span>{m}</span>
            </div>
          ))}
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        <ChartCard
          title="Horas de mayor riesgo"
          subtitle={ins.riskWindow ? `Franja más activa: ${fmtH(ins.riskWindow.from)} – ${fmtH(ins.riskWindow.to)}` : 'Impulsos, disparadores y caídas por hora'}
          icon={<Clock size={20} />}
          table={{
            head: ['Hora', 'Eventos'],
            rows: ins.hours.map((c, h) => [fmtH(h), c] as (string | number)[]).filter((r) => (r[1] as number) > 0),
          }}
        >
          {hasHours ? (
            <Bars
              values={ins.hours}
              labels={ins.hours.map((_, h) => String(h))}
              labelEvery={3}
              highlight={ins.riskWindow ? (i) => riskSet.has(i) : undefined}
              valueLabel={(i) => (riskSet.has(i) ? String(ins.hours[i]) : null)}
              tipText={(i) => `${fmtH(i)} · ${ins.hours[i]} ${ins.hours[i] === 1 ? 'evento' : 'eventos'}`}
            />
          ) : (
            <Empty>Aún no hay datos. Cada impulso en SOS o disparador registrado aparecerá aquí por hora.</Empty>
          )}
        </ChartCard>

        <ChartCard
          title="Estados HALT+ antes de un impulso"
          subtitle="Lo que tu cerebro necesitaba realmente"
          icon={<HeartPulse size={20} />}
          table={{ head: ['Estado', 'Veces'], rows: ins.halt.map((h) => [h.label, h.count]) }}
        >
          {hasHalt ? (
            <div className="space-y-2.5">
              {ins.halt.map((h) => (
                <div key={h.key} className="grid grid-cols-[112px_1fr_32px] items-center gap-3 text-sm" title={`${h.label}: ${h.count}`}>
                  <span className="font-semibold text-muted">{h.label}</span>
                  <div className="h-3.5 rounded-r bg-surface2/60">
                    <div className="h-full rounded-r-[4px] bg-moss transition-[width] duration-700" style={{ width: `${(h.count / maxHalt) * 100}%` }} />
                  </div>
                  <span className="text-right font-bold text-ink">{h.count}</span>
                </div>
              ))}
            </div>
          ) : (
            <Empty>Cuando marques cómo te sientes en el SOS o en un disparador, verás aquí qué necesidad aparece más.</Empty>
          )}
        </ChartCard>

        <ChartCard
          title="Tasa de éxito en modo SOS"
          subtitle="Olas surfeadas frente a caídas tras abrir el SOS"
          icon={<Flower2 size={20} />}
          table={{
            head: ['Resultado', 'Veces'],
            rows: [
              ['Surfeadas', ins.sos.surfed],
              ['Caídas', ins.sos.fell],
              ['Sin completar', ins.sos.incomplete],
            ],
          }}
        >
          {ins.sos.rate !== null ? (
            <div>
              <div className="flex items-end gap-3">
                <div className="text-6xl font-extrabold leading-none text-ink">{Math.round(ins.sos.rate * 100)}%</div>
                <div className="pb-1 text-sm text-muted">de las veces la ola bajó sin caer</div>
              </div>
              <div className="mt-6 flex h-4 w-full gap-[2px] overflow-hidden rounded-[4px]">
                {ins.sos.surfed > 0 && <div className="h-full bg-moss" style={{ flex: ins.sos.surfed }} />}
                {ins.sos.fell > 0 && <div className="h-full" style={{ flex: ins.sos.fell, background: 'rgb(var(--chart-neutral))' }} />}
              </div>
              <div className="mt-3 flex gap-5 text-sm">
                <span className="flex items-center gap-2 text-muted">
                  <span className="h-3 w-3 rounded-sm bg-moss" /> Surfeadas <strong className="text-ink">{ins.sos.surfed}</strong>
                </span>
                <span className="flex items-center gap-2 text-muted">
                  <span className="h-3 w-3 rounded-sm" style={{ background: 'rgb(var(--chart-neutral))' }} /> Caídas <strong className="text-ink">{ins.sos.fell}</strong>
                </span>
                {ins.sos.incomplete > 0 && <span className="text-faint">Sin completar: {ins.sos.incomplete}</span>}
              </div>
              {ins.sos.avgBefore !== null && ins.sos.avgAfter !== null && (
                <div className="mt-5 rounded-xl bg-surface2/60 p-4 text-sm">
                  Intensidad media del impulso: <strong>{ins.sos.avgBefore.toFixed(1)}</strong> al empezar →{' '}
                  <strong className="text-moss">{ins.sos.avgAfter.toFixed(1)}</strong> al terminar.
                </div>
              )}
            </div>
          ) : (
            <Empty>Usa el botón SOS la próxima vez que llegue un impulso. Aquí verás cuántas olas has surfeado.</Empty>
          )}
        </ChartCard>

        <ChartCard
          title="Evolución mensual del bosque"
          subtitle={`Días libres por mes · total acumulado: ${progress.totalClean}`}
          icon={<TreePine size={20} />}
          table={{ head: ['Mes', 'Días libres', 'Acumulado', 'Caídas'], rows: ins.months.map((m) => [m.label, m.clean, m.cumulative, m.relapses]) }}
        >
          {ins.months.some((m) => m.clean > 0) ? (
            <Bars
              values={ins.months.map((m) => m.clean)}
              labels={ins.months.map((m) => m.label)}
              valueLabel={(i) => String(ins.months[i].clean)}
              tipText={(i) => `${ins.months[i].label}: ${ins.months[i].clean} días libres · ${ins.months[i].cumulative} acumulados`}
            />
          ) : (
            <Empty>Aquí verás los días libres de cada mes cuando cierres tu primer día.</Empty>
          )}
        </ChartCard>
      </div>

      {(ins.places.length > 0 || ins.devices.length > 0) && (
        <div className="card mt-6 grid gap-6 p-6 text-sm sm:grid-cols-2">
          <div>
            <div className="label mb-2">Lugares más frecuentes</div>
            {ins.places.map((p) => (
              <div key={p.label} className="flex justify-between border-b border-line/40 py-1.5">
                <span className="text-muted">{p.label}</span>
                <strong>{p.count}</strong>
              </div>
            ))}
          </div>
          <div>
            <div className="label mb-2">Dispositivos más frecuentes</div>
            {ins.devices.map((p) => (
              <div key={p.label} className="flex justify-between border-b border-line/40 py-1.5">
                <span className="text-muted">{p.label}</span>
                <strong>{p.count}</strong>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
