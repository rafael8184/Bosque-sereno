import { useEffect, useRef, type ReactNode } from 'react';
import { X } from 'lucide-react';
import { play } from '../lib/sound';

export function cx(...parts: (string | false | null | undefined)[]) {
  return parts.filter(Boolean).join(' ');
}

export function Chip({
  on,
  onClick,
  children,
  icon,
  className,
  title,
}: {
  on?: boolean;
  onClick?: () => void;
  children: ReactNode;
  icon?: ReactNode;
  className?: string;
  title?: string;
}) {
  return (
    <button
      type="button"
      title={title}
      aria-pressed={on}
      className={cx('chip', on && 'chip-on', className)}
      onClick={() => {
        play('tap');
        onClick?.();
      }}
    >
      {icon}
      {children}
    </button>
  );
}

export function Modal({
  open,
  onClose,
  children,
  wide,
  labelledBy,
}: {
  open: boolean;
  onClose: () => void;
  children: ReactNode;
  wide?: boolean;
  labelledBy?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    ref.current?.focus();
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-6 backdrop-blur-sm animate-fade-in"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        ref={ref}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-labelledby={labelledBy}
        className={cx('card relative max-h-[88vh] w-full overflow-y-auto p-7 outline-none animate-fade-up', wide ? 'max-w-3xl' : 'max-w-lg')}
      >
        <button className="btn-ghost absolute right-3 top-3 !p-2" onClick={onClose} aria-label="Cerrar">
          <X size={20} />
        </button>
        {children}
      </div>
    </div>
  );
}

export function StepDots({ total, current }: { total: number; current: number }) {
  return (
    <div className="flex items-center gap-2" aria-label={`Paso ${current + 1} de ${total}`}>
      {Array.from({ length: total }).map((_, i) => (
        <span
          key={i}
          className={cx(
            'h-2 rounded-full transition-all duration-300',
            i === current ? 'w-8 bg-moss' : i < current ? 'w-2 bg-moss/60' : 'w-2 bg-line',
          )}
        />
      ))}
    </div>
  );
}

export function SectionTitle({ eyebrow, title, children }: { eyebrow?: string; title: string; children?: ReactNode }) {
  return (
    <div className="mb-6">
      {eyebrow && <div className="label mb-1">{eyebrow}</div>}
      <h1 className="h-title">{title}</h1>
      {children && <p className="mt-2 max-w-2xl text-muted">{children}</p>}
    </div>
  );
}

export function Tabs<T extends string>({
  tabs,
  value,
  onChange,
}: {
  tabs: { key: T; label: string; icon?: ReactNode }[];
  value: T;
  onChange: (v: T) => void;
}) {
  return (
    <div className="mb-6 flex flex-wrap gap-2 rounded-2xl border border-line/70 bg-surface p-1.5" role="tablist">
      {tabs.map((t) => (
        <button
          key={t.key}
          role="tab"
          aria-selected={value === t.key}
          onClick={() => onChange(t.key)}
          className={cx(
            'flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-bold transition',
            value === t.key ? 'bg-surface2 text-ink shadow-soft' : 'text-muted hover:text-ink',
          )}
        >
          {t.icon}
          {t.label}
        </button>
      ))}
    </div>
  );
}

export function Toggle({ on, onChange, label }: { on: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-label={label}
      onClick={() => onChange(!on)}
      className={cx('relative h-7 w-12 shrink-0 rounded-full border transition', on ? 'border-moss bg-moss/80' : 'border-line bg-surface2')}
    >
      <span
        className={cx('absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all', on ? 'left-[1.45rem]' : 'left-0.5')}
      />
    </button>
  );
}

export function ProgressBar({ value, className, tone = 'moss' }: { value: number; className?: string; tone?: 'moss' | 'earth' }) {
  return (
    <div className={cx('h-2.5 w-full overflow-hidden rounded-full bg-surface2', className)}>
      <div
        className={cx('h-full rounded-full transition-[width] duration-700', tone === 'moss' ? 'bg-moss' : 'bg-earth')}
        style={{ width: `${Math.round(Math.min(1, Math.max(0, value)) * 100)}%` }}
      />
    </div>
  );
}
