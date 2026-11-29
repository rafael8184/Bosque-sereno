import { useEffect, useState } from 'react';
import { ArrowLeft, BookOpen, Brain, Check, Footprints, Lightbulb, NotebookPen, Trash2, Users } from 'lucide-react';
import { useStore } from '../store';
import { useReward } from '../components/Rewards';
import { SectionTitle, cx } from '../components/ui';
import { STEPS, SUPPORT_GROUPS } from '../content/steps';
import { emptyStep, uid } from '../lib/data';
import { formatDateTime } from '../lib/dates';
import type { StepStatus } from '../types';

const STATUS_LABEL: Record<StepStatus, string> = {
  pendiente: 'Por explorar',
  'en-proceso': 'Trabajándolo',
  integrado: 'Integrado',
};

function StepDetail({ n, onBack }: { n: number; onBack: () => void }) {
  const { data, update } = useStore();
  const reward = useReward();
  const step = STEPS[n - 1];
  const journal = data.steps[String(n)] ?? emptyStep();
  const [draft, setDraft] = useState(journal.draft);

  useEffect(() => {
    const id = window.setTimeout(() => {
      if (draft !== (data.steps[String(n)]?.draft ?? '')) {
        update((d) => {
          const j = d.steps[String(n)] ?? emptyStep();
          j.draft = draft;
          if (j.status === 'pendiente' && draft.trim()) j.status = 'en-proceso';
          j.updatedAt = new Date().toISOString();
          d.steps[String(n)] = j;
        });
      }
    }, 600);
    return () => window.clearTimeout(id);
  }, [draft, n, data.steps, update]);

  const setStatus = (status: StepStatus) => {
    update((d) => {
      const j = d.steps[String(n)] ?? emptyStep();
      j.status = status;
      d.steps[String(n)] = j;
    });
    if (status === 'integrado') reward({ title: `Paso ${n} integrado`, subtitle: step.principle, icon: 'leaf', sound: 'milestone', particles: 'leaves' });
  };

  const saveEntry = () => {
    if (!draft.trim()) return;
    update((d) => {
      const j = d.steps[String(n)] ?? emptyStep();
      j.entries.unshift({ id: uid('e'), at: new Date().toISOString(), text: draft.trim() });
      j.draft = '';
      if (j.status === 'pendiente') j.status = 'en-proceso';
      j.updatedAt = new Date().toISOString();
      d.steps[String(n)] = j;
    });
    setDraft('');
    reward({ title: 'Entrada guardada en tu bitácora', subtitle: 'Paso a paso, a tu ritmo.', icon: 'leaf', sound: 'commit', particles: 'none' });
  };

  return (
    <div className="mx-auto max-w-4xl animate-fade-up">
      <button className="btn-ghost -ml-2 mb-4 !px-2" onClick={onBack}>
        <ArrowLeft size={18} /> Los 12 Pasos
      </button>
      <div className="card p-5 md:p-8">
        <div className="flex items-start gap-5">
          <div className="grid h-16 w-16 shrink-0 place-items-center rounded-2xl bg-moss/15 text-2xl font-extrabold text-moss">{n}</div>
          <div>
            <div className="label">
              Paso {n} · {step.principle}
            </div>
            <h1 className="h-title mt-1">{step.name}</h1>
            <p className="mt-3 text-lg font-semibold italic leading-relaxed text-ink/90">“{step.phrase}”</p>
          </div>
        </div>

        <div className="mt-8 grid gap-4 md:grid-cols-2">
          <div className="rounded-2xl border border-line bg-surface2/50 p-5">
            <div className="label mb-2 flex items-center gap-2">
              <BookOpen size={14} /> Qué significa
            </div>
            <p className="text-sm leading-relaxed text-muted">{step.meaning}</p>
          </div>
          <div className="rounded-2xl border border-line bg-surface2/50 p-5">
            <div className="label mb-2 flex items-center gap-2">
              <Brain size={14} /> Con TDAH
            </div>
            <p className="text-sm leading-relaxed text-muted">{step.adhd}</p>
          </div>
        </div>

        <div className="mt-4 rounded-2xl border border-earth/40 bg-earth/10 p-5">
          <div className="label mb-1 flex items-center gap-2 !text-earth">
            <Lightbulb size={14} /> Práctica accionable
          </div>
          <p className="font-semibold">{step.practice}</p>
        </div>

        <div className="mt-6">
          <div className="label mb-2">Preguntas para reflexionar</div>
          <ul className="space-y-1.5">
            {step.questions.map((q) => (
              <li key={q} className="flex gap-2 text-muted">
                <span className="text-moss">•</span>
                <button className="text-left hover:text-ink" onClick={() => setDraft((d) => (d ? d + '\n\n' : '') + q + '\n')}>
                  {q}
                </button>
              </li>
            ))}
          </ul>
        </div>

        <div className="mt-6">
          <div className="label mb-2 flex items-center gap-2">
            <NotebookPen size={14} /> Diario privado (se guarda solo en este equipo)
          </div>
          <textarea
            className="field min-h-[160px] resize-y leading-relaxed"
            placeholder="Escribe a tu ritmo. Toca una pregunta para copiarla aquí."
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
          />
          <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
            <div className="flex gap-2">
              {(['pendiente', 'en-proceso', 'integrado'] as StepStatus[]).map((s) => (
                <button
                  key={s}
                  onClick={() => setStatus(s)}
                  className={cx('chip', (data.steps[String(n)]?.status ?? 'pendiente') === s && 'chip-on')}
                >
                  {s === 'integrado' && <Check size={14} />}
                  {STATUS_LABEL[s]}
                </button>
              ))}
            </div>
            <button className="btn-primary" disabled={!draft.trim()} onClick={saveEntry}>
              Guardar entrada
            </button>
          </div>
        </div>

        {journal.entries.length > 0 && (
          <div className="mt-8">
            <div className="label mb-3">Entradas anteriores</div>
            <div className="space-y-3">
              {journal.entries.map((e) => (
                <div key={e.id} className="group rounded-2xl border border-line bg-surface2/40 p-4">
                  <div className="mb-1 flex items-center justify-between text-xs font-bold text-faint">
                    {formatDateTime(e.at)}
                    <button
                      className="opacity-0 transition group-hover:opacity-100"
                      aria-label="Eliminar entrada"
                      onClick={() =>
                        update((d) => {
                          const j = d.steps[String(n)];
                          if (j) j.entries = j.entries.filter((x) => x.id !== e.id);
                        })
                      }
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                  <p className="whitespace-pre-wrap text-sm leading-relaxed">{e.text}</p>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export function Steps() {
  const { data } = useStore();
  const [open, setOpen] = useState<number | null>(null);
  if (open) return <StepDetail n={open} onBack={() => setOpen(null)} />;
  const integrated = STEPS.filter((s) => data.steps[String(s.n)]?.status === 'integrado').length;

  return (
    <div className="mx-auto max-w-[1180px]">
      <SectionTitle eyebrow="Bitácora" title="Los 12 Pasos">
        Adaptados a la recuperación de la conducta compulsiva con la pornografía. Sin prisa y sin orden obligatorio: un paso se trabaja durante
        semanas, y se vuelve a él muchas veces.
      </SectionTitle>
      <div className="mb-6 flex items-center gap-4 text-sm text-muted">
        <Footprints size={18} className="text-moss" />
        {integrated} de 12 pasos integrados
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {STEPS.map((s) => {
          const j = data.steps[String(s.n)];
          const status = j?.status ?? 'pendiente';
          return (
            <button
              key={s.n}
              onClick={() => setOpen(s.n)}
              className={cx(
                'card group flex flex-col p-5 text-left transition hover:-translate-y-0.5 hover:border-moss/50',
                status === 'integrado' && 'border-moss/40 bg-moss/5',
              )}
            >
              <div className="flex items-center justify-between">
                <span className="grid h-10 w-10 place-items-center rounded-xl bg-surface2 text-lg font-extrabold text-moss">{s.n}</span>
                <span
                  className={cx(
                    'rounded-full px-2.5 py-1 text-[11px] font-bold',
                    status === 'integrado' ? 'bg-moss/20 text-moss' : status === 'en-proceso' ? 'bg-earth/20 text-earth' : 'bg-surface2 text-faint',
                  )}
                >
                  {STATUS_LABEL[status]}
                </span>
              </div>
              <div className="mt-3 text-lg font-extrabold">{s.name}</div>
              <div className="label mt-0.5">{s.principle}</div>
              <p className="mt-2 line-clamp-3 text-sm text-muted">{s.phrase}</p>
              {j && j.entries.length > 0 && <div className="mt-3 text-xs font-semibold text-faint">{j.entries.length} entradas</div>}
            </button>
          );
        })}
      </div>
      <div className="card mt-6 flex items-start gap-4 p-5 text-sm text-muted">
        <Users className="mt-0.5 shrink-0 text-earth" size={20} />
        <p>{SUPPORT_GROUPS} Esta app acompaña, pero no sustituye a un terapeuta ni a un grupo.</p>
      </div>
    </div>
  );
}
