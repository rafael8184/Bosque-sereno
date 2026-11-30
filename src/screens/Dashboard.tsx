import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  CalendarCheck,
  CloudRain,
  Droplets,
  Flame,
  Flower2,
  LifeBuoy,
  Moon,
  ShieldCheck,
  Sparkles,
  Sun,
  Sunrise,
  TreePine,
} from 'lucide-react';
import { useStore } from '../store';
import { buildForest, STAGE_LABEL, type FlowerModel, type TreeModel } from '../lib/forest';
import { dayPhase, dayProgress, formatDateTime, formatTime, formatDuration, formatLong, formatShort, greeting, PHASE_LABEL, SEASON_LABEL, seasonFor } from '../lib/dates';
import { ForestScene } from '../components/forest/ForestScene';
import { TreeIcon } from '../components/forest/Trees';
import { Modal, ProgressBar, cx } from '../components/ui';
import { SPECIES_NAME } from '../content/milestones';
import { HALT_BY_KEY } from '../content/halt';
import { useReward } from '../components/Rewards';
import { computeHours, HOURS_PER_TREE } from '../lib/hours';
import { Sprout } from 'lucide-react';

function StatCard({
  label,
  value,
  hint,
  icon,
  highlight,
  className,
}: {
  label: string;
  value: number | string;
  hint?: string;
  icon: React.ReactNode;
  highlight?: boolean;
  className?: string;
}) {
  return (
    <div className={cx('card flex min-w-0 items-center gap-3 px-4 py-4 md:gap-4 md:px-5', highlight && 'border-moss/50 bg-moss/10', className)}>
      <div className={cx('grid h-12 w-12 shrink-0 place-items-center rounded-2xl', highlight ? 'bg-moss/25 text-moss' : 'bg-surface2 text-muted')}>
        {icon}
      </div>
      <div className="min-w-0">
        <div className="label leading-tight">{label}</div>
        <div className={cx('font-extrabold leading-tight', highlight ? 'text-4xl text-moss' : 'text-3xl text-ink')}>{value}</div>
        {hint && <div className="truncate text-xs font-semibold text-faint">{hint}</div>}
      </div>
    </div>
  );
}

export function Dashboard() {
  const { data, progress, now, go, openSOS, openRelapse, update } = useStore();
  const reward = useReward();
  const [tree, setTree] = useState<TreeModel | null>(null);
  const [flower, setFlower] = useState<FlowerModel | null>(null);

  const hours = useMemo(() => computeHours(data, now), [data, now]);
  const model = useMemo(() => buildForest(data, progress, hours), [data, progress, hours]);
  const treeCount = hours.births.length;

  // Celebrar los árboles nuevos (también los que crecieron mientras la app estaba cerrada)
  const seenRef = useRef<number | null>(null);
  useEffect(() => {
    let seen = seenRef.current;
    if (seen === null) {
      try {
        const raw = localStorage.getItem('bosque-arboles-vistos');
        seen = raw === null ? treeCount : Number(raw);
      } catch {
        seen = treeCount;
      }
    }
    if (treeCount > seen && !progress.fog) {
      const n = treeCount - seen;
      reward({
        title: n === 1 ? 'Nació un árbol nuevo' : `Nacieron ${n} árboles nuevos`,
        subtitle: n === 1 ? `${HOURS_PER_TREE} horas más de libertad. Ya son ${treeCount} árboles.` : `Mientras no estabas, tu bosque siguió creciendo: ${treeCount} árboles.`,
        icon: 'leaf',
        sound: 'commit',
        particles: 'leaves',
      });
    }
    seenRef.current = treeCount;
    try {
      localStorage.setItem('bosque-arboles-vistos', String(treeCount));
    } catch {
      /* opcional */
    }
  }, [treeCount, reward, progress.fog]);

  const minsToNext = Math.max(0, Math.ceil((hours.nextTreeAt - now.getTime()) / 60000));
  const nextLabel = minsToNext >= 60 ? `${Math.floor(minsToNext / 60)} h ${String(minsToNext % 60).padStart(2, '0')} min` : `${minsToNext} min`;
  const phase = dayPhase(now);
  const season = seasonFor(now, data.settings.hemisphere);
  const { progress: dayP, msLeft } = dayProgress(data.settings.dayEndsAt, now);
  const today = data.days[progress.today];
  const hour = now.getHours();

  const name = data.settings.name.trim();

  // Acción principal contextual (una sola)
  let primary: { title: string; text: string; icon: React.ReactNode; onClick: () => void; cta: string } | null = null;
  if (progress.fog) {
    primary = {
      title: 'Disipar la neblina',
      text: 'Tres pasos breves y sin juicio. Tu bosque sigue intacto.',
      icon: <CloudRain size={22} />,
      onClick: () => openRelapse(),
      cta: 'Empezar',
    };
  } else if (!today?.morning && hour < 16) {
    primary = {
      title: 'Ritual de la mañana',
      text: '1 minuto: compromiso de 24 horas y una micro-intención.',
      icon: <Sunrise size={22} />,
      onClick: () => go('ritual', 'manana'),
      cta: 'Empezar',
    };
  } else if (!today?.evening && !progress.todayHasRelapse && hour >= 18) {
    primary = {
      title: 'Cierre del día',
      text: '2 minutos de inventario para regar los árboles de hoy.',
      icon: <Moon size={22} />,
      onClick: () => go('ritual', 'noche'),
      cta: 'Cerrar mi día',
    };
  } else if (!today?.morning) {
    primary = {
      title: 'Compromiso de hoy',
      text: 'Nunca es tarde para elegir: solo por hoy.',
      icon: <Sun size={22} />,
      onClick: () => go('ritual', 'manana'),
      cta: 'Comprometerme',
    };
  } else if (!today?.evening && !progress.todayHasRelapse) {
    primary = {
      title: 'Cuando llegue la noche',
      text: 'Cierra tu día con el inventario breve y riega tus árboles.',
      icon: <Moon size={22} />,
      onClick: () => go('ritual', 'noche'),
      cta: 'Ir al cierre',
    };
  }

  const confirmDays = () => {
    update((d) => {
      d.settings.lastConfirmedThrough = progress.unconfirmedDays[progress.unconfirmedDays.length - 1];
      for (const k of progress.unconfirmedDays) {
        d.days[k] = { ...(d.days[k] ?? { date: k }), confirmedClean: true };
      }
    });
    reward({ title: '¡Días confirmados!', subtitle: 'Cada uno ya es un árbol en tu bosque.', icon: 'leaf', sound: 'commit', particles: 'leaves' });
  };

  const unconf = progress.unconfirmedDays;

  return (
    <div className="mx-auto flex max-w-[1180px] flex-col gap-5">
      {/* Encabezado + Solo por hoy */}
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="label">{formatLong(progress.today)}</div>
          <h1 className="h-title mt-1">
            {greeting(now)}
            {name ? `, ${name}` : ''}
          </h1>
        </div>
        <div className="card w-full px-5 py-3.5 md:w-[380px]">
          <div className="mb-2 flex items-center justify-between text-sm">
            <span className="font-extrabold text-ink">Solo por hoy</span>
            <span className="font-semibold text-muted">
              {progress.todayClosedClean ? 'Día cerrado en libertad ✓' : `Faltan ${formatDuration(msLeft)}`}
            </span>
          </div>
          <ProgressBar value={progress.todayClosedClean ? 1 : dayP} />
          <div className="mt-2 flex gap-3 text-xs font-semibold text-faint">
            <span className={cx('flex items-center gap-1', today?.morning && 'text-moss')}>
              <Sunrise size={14} /> Mañana {today?.morning ? '✓' : '—'}
            </span>
            <span className={cx('flex items-center gap-1', today?.evening && 'text-moss')}>
              <Moon size={14} /> Noche {today?.evening ? '✓' : '—'}
            </span>
          </div>
        </div>
      </header>

      {/* Avisos amables */}
      {unconf.length > 0 && !progress.fog && (
        <div className="card flex flex-wrap items-center gap-4 border-sky/40 px-5 py-4 animate-fade-up">
          <CalendarCheck className="text-sky" size={22} />
          <div className="min-w-[260px] flex-1 text-sm">
            <div className="font-bold text-ink">
              {unconf.length === 1
                ? `No registraste el ${formatShort(unconf[0])}.`
                : `No registraste ${unconf.length} días (${formatShort(unconf[0])} – ${formatShort(unconf[unconf.length - 1])}).`}
            </div>
            <div className="text-muted">Se cuentan como días libres. ¿Fue así?</div>
          </div>
          <button className="btn-primary !py-2.5" onClick={confirmDays}>
            Sí, fueron libres
          </button>
          <button className="btn-soft !py-2.5" onClick={() => openRelapse({ date: unconf[unconf.length - 1] })}>
            Hubo una caída
          </button>
        </div>
      )}

      {/* Bosque */}
      <section className="card relative overflow-hidden !p-0">
        <ForestScene
          model={model}
          phase={phase}
          season={season}
          now={now}
          onTree={setTree}
          onFlower={setFlower}
          className="block h-[clamp(280px,48vh,520px)] w-full"
        />
        <div className="pointer-events-none absolute left-4 top-4 flex gap-2">
          <span className="rounded-full bg-black/35 px-3 py-1 text-xs font-bold text-white backdrop-blur">
            {SEASON_LABEL[season]} · {PHASE_LABEL[phase]}
          </span>
          {model.fog && (
            <span className="rounded-full bg-black/35 px-3 py-1 text-xs font-bold text-white backdrop-blur">Neblina temporal</span>
          )}
        </div>
        {progress.next && (
          <div className="pointer-events-none absolute right-3 top-3 w-[130px] rounded-2xl px-3 py-2 sm:px-4 sm:py-3 sm:right-4 sm:top-4 sm:w-[260px] bg-black/35 px-4 py-3 text-white backdrop-blur">
            <div className="text-[10px] font-bold uppercase tracking-wide text-white/70 sm:text-[11px] sm:tracking-[0.14em]">Próximo hito · {progress.next.days} {progress.next.days === 1 ? 'día' : 'días'}</div>
            <div className="mt-0.5 hidden text-xs font-bold sm:block sm:text-sm">
              {progress.next.speciesName} + {progress.next.elementName}
            </div>
            <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/20">
              <div
                className="h-full rounded-full bg-white/90"
                style={{ width: `${Math.round((progress.totalClean / progress.next.days) * 100)}%` }}
              />
            </div>
            <div className="mt-1 text-xs text-white/80">
              {progress.toNext === 1 ? 'Falta 1 día' : `Faltan ${progress.toNext} días`}
            </div>
          </div>
        )}
        <div className="pointer-events-none absolute bottom-3 left-3 w-[165px] rounded-2xl bg-black/35 px-3 py-2 text-white backdrop-blur sm:bottom-4 sm:left-4 sm:w-[240px]">
          <div className="flex items-center gap-2 text-xs font-bold sm:text-sm">
            <Sprout size={16} className="shrink-0 text-[#a7e3bb]" />
            {`${treeCount === 0 ? 'Tu primer árbol' : 'Próximo árbol'} en ${nextLabel}`}
          </div>
          <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-white/20">
            <div className="h-full rounded-full bg-[#a7e3bb] transition-[width] duration-1000" style={{ width: `${Math.round(hours.nextProgress * 100)}%` }} />
          </div>
          <div className="mt-1 text-[11px] text-white/75">
            {treeCount} {treeCount === 1 ? 'árbol' : 'árboles'}
            <span className="hidden sm:inline"> · uno cada {HOURS_PER_TREE} h de libertad</span>
          </div>
        </div>
      </section>

      {/* Indicadores + SOS */}
      <section className="grid grid-cols-2 gap-3 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_minmax(0,1fr)_minmax(0,1.35fr)] lg:gap-4">
        <StatCard
          highlight
          className="col-span-2 lg:col-span-1"
          label="Días en libertad"
          value={progress.totalClean}
          hint={`${treeCount} ${treeCount === 1 ? 'árbol' : 'árboles'} en tu bosque`}
          icon={<TreePine size={24} />}
        />
        <StatCard
          label="Racha actual"
          value={progress.currentStreak >= 1 ? progress.currentStreak : `${Math.floor(hours.streakHours)} h`}
          hint={
            progress.currentStreak >= 1
              ? `${progress.currentStreak === 1 ? 'día seguido' : 'días seguidos'}${progress.bestStreak > progress.currentStreak ? ` · mejor ${progress.bestStreak}` : ''}`
              : 'horas seguidas'
          }
          icon={<Flame size={22} />}
        />
        <StatCard
          label="Olas surfeadas"
          value={progress.surfed}
          hint="Impulsos superados"
          icon={<Flower2 size={22} />}
        />
        <button
          onClick={openSOS}
          className="group col-span-2 flex items-center justify-center gap-4 rounded-2xl bg-sos lg:col-span-1 px-6 py-4 text-left text-sosink shadow-soft transition hover:brightness-110 active:scale-[0.99] animate-pulse-soft"
        >
          <LifeBuoy size={40} className="shrink-0 transition group-hover:rotate-12" />
          <div>
            <div className="text-lg font-extrabold leading-tight">SOS: Tengo un impulso ahora</div>
            <div className="text-sm font-semibold opacity-80">Respira y surfea la ola · F1</div>
          </div>
        </button>
      </section>

      {/* Acción principal contextual */}
      {primary ? (
        <section className="card flex flex-wrap items-center gap-4 px-5 py-5 md:gap-5 md:px-6">
          <div className="grid h-12 w-12 place-items-center rounded-2xl bg-earth/20 text-earth">{primary.icon}</div>
          <div className="flex-1">
            <div className="text-lg font-extrabold">{primary.title}</div>
            <div className="text-sm text-muted">{primary.text}</div>
          </div>
          <button className="btn-primary" onClick={primary.onClick}>
            {primary.cta} <ArrowRight size={18} />
          </button>
        </section>
      ) : (
        <section className="card flex items-center gap-5 px-6 py-5">
          <div className="grid h-12 w-12 place-items-center rounded-2xl bg-moss/20 text-moss">
            <Sparkles size={22} />
          </div>
          <div className="flex-1">
            <div className="text-lg font-extrabold">Hoy hiciste lo importante</div>
            <div className="text-sm text-muted">Descansa. Mañana, otra vez: solo por hoy.</div>
          </div>
          <div className="flex items-center gap-2 text-sm font-bold text-muted">
            <ShieldCheck size={18} className="text-moss" /> Fortaleza {progress.fortaleza}
          </div>
        </section>
      )}

      <button onClick={() => openRelapse()} className="btn-ghost mx-auto text-sm md:hidden">
        <CloudRain size={16} /> Registrar una caída
      </button>

      {/* Ficha de árbol */}
      <Modal open={!!tree} onClose={() => setTree(null)} labelledBy="tree-title">
        {tree && (
          <div>
            <div className="flex items-center gap-5">
              <div className="grid h-28 w-28 shrink-0 place-items-center rounded-2xl bg-surface2">
                <TreeIcon species={tree.species} season={season} size={96} />
              </div>
              <div>
                <div className="label">
                  Árbol nº {tree.number} · {tree.hours} h de libertad
                </div>
                <h2 id="tree-title" className="text-2xl font-extrabold">
                  {SPECIES_NAME[tree.species]}
                </h2>
                <div className="text-sm text-muted">
                  Nació el {formatLong(tree.date)} a las {formatTime(tree.bornAt)}
                </div>
              </div>
            </div>
            <div className="mt-5 flex flex-wrap gap-2 text-sm">
              <span className="chip !cursor-default">{STAGE_LABEL[tree.stage]}</span>
              {tree.watered && (
                <span className="chip chip-on !cursor-default">
                  <Droplets size={14} /> Regado con el inventario
                </span>
              )}
              {tree.committed && (
                <span className="chip chip-on !cursor-default">
                  <Sunrise size={14} /> Compromiso matutino
                </span>
              )}
            </div>
            {tree.milestone && (
              <div className="mt-5 rounded-2xl border border-earth/40 bg-earth/10 p-4">
                <div className="label !text-earth">Árbol hito · {tree.milestone.days} {tree.milestone.days === 1 ? 'día' : 'días'} de libertad</div>
                <div className="mt-1 font-semibold">{tree.milestone.message}</div>
              </div>
            )}
            <div className="mt-5 space-y-3">
              {tree.record?.morning?.intention && (
                <div>
                  <div className="label">Intención de ese día</div>
                  <div className="mt-1">{tree.record.morning.intention}</div>
                </div>
              )}
              {tree.record?.evening?.wentWell && (
                <div>
                  <div className="label">Lo que salió bien</div>
                  <div className="mt-1">{tree.record.evening.wentWell}</div>
                </div>
              )}
              {tree.record?.evening?.gratitude && (
                <div>
                  <div className="label">Gratitud</div>
                  <div className="mt-1">{tree.record.evening.gratitude}</div>
                </div>
              )}
              {!tree.record?.morning && !tree.record?.evening && (
                <p className="text-sm text-muted">Un día libre, vivido en silencio. También cuenta, y mucho.</p>
              )}
            </div>
          </div>
        )}
      </Modal>

      {/* Ficha de flor */}
      <Modal open={!!flower} onClose={() => setFlower(null)} labelledBy="flower-title">
        {flower && (
          <div>
            <div className="label">Ola surfeada nº {flower.index}</div>
            <h2 id="flower-title" className="text-2xl font-extrabold">
              Una flor por cada impulso superado
            </h2>
            <div className="mt-1 text-sm text-muted">{formatDateTime(flower.urge.at)}</div>
            <div className="mt-5 space-y-3">
              {flower.urge.intensityBefore && (
                <div>
                  <div className="label">Intensidad</div>
                  <div className="mt-1 font-semibold">
                    {flower.urge.intensityBefore}
                    {flower.urge.intensityAfter ? ` → ${flower.urge.intensityAfter}` : ''} de 10
                  </div>
                </div>
              )}
              {flower.urge.halt.length > 0 && (
                <div>
                  <div className="label">Lo que necesitaba</div>
                  <div className="mt-1">{flower.urge.halt.map((h) => HALT_BY_KEY[h].label).join(' · ')}</div>
                </div>
              )}
              {flower.urge.action && (
                <div>
                  <div className="label">Lo que hice</div>
                  <div className="mt-1">{flower.urge.action}</div>
                </div>
              )}
              <p className="text-sm text-muted">La ola subió, llegó a la cresta y bajó. Tú seguiste aquí.</p>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
