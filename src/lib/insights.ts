import type { AppData, HaltKey } from '../types';
import type { Progress } from './progress';
import { HALT_KEYS } from './data';
import { HALT_BY_KEY } from '../content/halt';
import { TRIGGER_TIMES } from '../content/habits';
import { addDays, dateFromKey, keyFromDate, MESES_CORTOS } from './dates';

export interface Insights {
  hours: number[]; // 24 contadores
  riskWindow: { from: number; to: number; count: number } | null;
  halt: { key: HaltKey; label: string; count: number }[];
  sos: {
    surfed: number;
    fell: number;
    incomplete: number;
    rate: number | null; // 0..1
    avgBefore: number | null;
    avgAfter: number | null;
  };
  months: { key: string; label: string; clean: number; cumulative: number; relapses: number }[];
  weekdays: number[]; // 0=domingo
  places: { label: string; count: number }[];
  devices: { label: string; count: number }[];
  messages: string[];
  totalEvents: number;
}

const avg = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : null);

function hourOfRelapse(r: AppData['relapses'][number]): number | null {
  const tt = TRIGGER_TIMES.find((t) => r.trigger.includes(`[${t.label}]`));
  if (tt) return tt.hour;
  if (keyFromDate(new Date(r.at)) === r.date) return new Date(r.at).getHours();
  return null;
}

export function computeInsights(data: AppData, progress: Progress, now: Date = new Date()): Insights {
  const hours = new Array(24).fill(0) as number[];
  const weekdays = new Array(7).fill(0) as number[];
  const haltCount: Record<HaltKey, number> = Object.fromEntries(HALT_KEYS.map((k) => [k, 0])) as Record<HaltKey, number>;
  const placeCount = new Map<string, number>();
  const deviceCount = new Map<string, number>();

  const bump = (iso: string) => {
    const d = new Date(iso);
    hours[d.getHours()]++;
    weekdays[d.getDay()]++;
  };

  for (const u of data.urges) {
    bump(u.at);
    u.halt.forEach((h) => haltCount[h]++);
  }
  for (const t of data.triggers) {
    bump(t.at);
    t.halt.forEach((h) => haltCount[h]++);
    if (t.place) placeCount.set(t.place, (placeCount.get(t.place) ?? 0) + 1);
    if (t.device) deviceCount.set(t.device, (deviceCount.get(t.device) ?? 0) + 1);
  }
  for (const r of data.relapses) {
    const h = hourOfRelapse(r);
    if (h !== null) hours[h]++;
    weekdays[dateFromKey(r.date).getDay()]++;
    r.emotion.forEach((e) => {
      const key = HALT_KEYS.find((k) => HALT_BY_KEY[k].label.toLowerCase() === e.toLowerCase());
      if (key) haltCount[key]++;
    });
  }

  // Ventana de 2 horas con más eventos
  let riskWindow: Insights['riskWindow'] = null;
  for (let h = 0; h < 24; h++) {
    const c = hours[h] + hours[(h + 1) % 24];
    if (c > 0 && (!riskWindow || c > riskWindow.count)) riskWindow = { from: h, to: (h + 2) % 24, count: c };
  }

  const halt = HALT_KEYS.map((key) => ({ key, label: HALT_BY_KEY[key].label, count: haltCount[key] })).sort(
    (a, b) => b.count - a.count,
  );

  const surfed = data.urges.filter((u) => u.outcome === 'surfeado').length;
  const fell = data.urges.filter((u) => u.outcome === 'caida').length;
  const incomplete = data.urges.filter((u) => u.outcome === 'incompleto').length;
  const withBoth = data.urges.filter((u) => u.intensityBefore && u.intensityAfter && u.outcome === 'surfeado');
  const sos = {
    surfed,
    fell,
    incomplete,
    rate: surfed + fell > 0 ? surfed / (surfed + fell) : null,
    avgBefore: avg(withBoth.map((u) => u.intensityBefore!)),
    avgAfter: avg(withBoth.map((u) => u.intensityAfter!)),
  };

  // Evolución mensual: últimos 6 meses (o desde el inicio si es más reciente)
  const cleanSet = new Set(progress.cleanDays);
  const months: Insights['months'] = [];
  const cur = new Date(now.getFullYear(), now.getMonth(), 1, 12);
  const startMonth = new Date(cur);
  startMonth.setMonth(startMonth.getMonth() - 5);
  const journey = dateFromKey(data.journeyStart);
  const firstMonth = new Date(journey.getFullYear(), journey.getMonth(), 1, 12);
  const from = firstMonth > startMonth ? firstMonth : startMonth;
  let cumulative = progress.cleanDays.filter((d) => d < keyFromDate(from)).length;
  for (const m = new Date(from); m <= cur; m.setMonth(m.getMonth() + 1)) {
    const y = m.getFullYear();
    const mo = m.getMonth();
    const prefix = `${y}-${String(mo + 1).padStart(2, '0')}`;
    let clean = 0;
    let k = keyFromDate(m);
    while (k.startsWith(prefix)) {
      if (cleanSet.has(k)) clean++;
      k = addDays(k, 1);
    }
    cumulative += clean;
    months.push({
      key: prefix,
      label: `${MESES_CORTOS[mo]}${mo === 0 ? ` ${String(y).slice(2)}` : ''}`,
      clean,
      cumulative,
      relapses: data.relapses.filter((r) => r.date.startsWith(prefix)).length,
    });
  }

  const top = (m: Map<string, number>) =>
    [...m.entries()]
      .map(([label, count]) => ({ label, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 4);

  const messages: string[] = [];
  const fmtH = (h: number) => `${String(h).padStart(2, '0')}:00`;
  if (riskWindow && riskWindow.count >= 2) {
    messages.push(
      `Tu franja de mayor riesgo es entre las ${fmtH(riskWindow.from)} y las ${fmtH(riskWindow.to)}. Un plan Si–Entonces para esa hora puede ayudarte mucho.`,
    );
  }
  if (halt[0] && halt[0].count >= 2) {
    messages.push(`${HALT_BY_KEY[halt[0].key].short} aparece con más frecuencia antes de tus impulsos. ${HALT_BY_KEY[halt[0].key].need.toLowerCase()}.`);
  }
  if (sos.avgBefore !== null && sos.avgAfter !== null && sos.avgBefore - sos.avgAfter >= 1) {
    messages.push(
      `Después de surfear, tu impulso baja en promedio de ${sos.avgBefore.toFixed(1)} a ${sos.avgAfter.toFixed(1)}. La ola siempre baja.`,
    );
  }
  if (progress.totalClean > 0) {
    messages.push(`Llevas ${progress.totalClean} ${progress.totalClean === 1 ? 'día' : 'días'} de libertad acumulados. Ese progreso es tuyo y nadie te lo quita.`);
  }

  return {
    hours,
    riskWindow,
    halt,
    sos,
    months,
    weekdays,
    places: top(placeCount),
    devices: top(deviceCount),
    messages,
    totalEvents: data.urges.length + data.triggers.length + data.relapses.length,
  };
}
