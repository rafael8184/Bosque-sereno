import { createContext, useCallback, useContext, useRef, useState, type ReactNode } from 'react';
import { CloudSun, Droplets, Flower2, Leaf, Sparkles, Sun } from 'lucide-react';
import { play, type SoundKind } from '../lib/sound';

export type RewardIcon = 'flower' | 'leaf' | 'drop' | 'sun' | 'sparkle' | 'clear';

export interface RewardOptions {
  title: string;
  subtitle?: string;
  icon?: RewardIcon;
  sound?: SoundKind;
  particles?: 'petals' | 'leaves' | 'drops' | 'sparkles' | 'none';
}

interface Toast extends RewardOptions {
  id: number;
}
interface Particle {
  id: number;
  x: number;
  y: number;
  dx: number;
  dy: number;
  rot: number;
  char: string;
  color: string;
  size: number;
}

const RewardContext = createContext<(o: RewardOptions) => void>(() => undefined);
export const useReward = () => useContext(RewardContext);

const ICONS: Record<RewardIcon, typeof Leaf> = {
  flower: Flower2,
  leaf: Leaf,
  drop: Droplets,
  sun: Sun,
  sparkle: Sparkles,
  clear: CloudSun,
};

const PARTICLE_SETS: Record<string, { chars: string[]; colors: string[] }> = {
  petals: { chars: ['✿', '❀', '•'], colors: ['#f4a6c0', '#ffd66b', '#c5b3ff', '#ffffff'] },
  leaves: { chars: ['❦', '•', '✦'], colors: ['#7ec897', '#a7d98b', '#d9c26a'] },
  drops: { chars: ['●', '•'], colors: ['#8ecdf5', '#b9e2fa', '#ffffff'] },
  sparkles: { chars: ['✦', '✧', '•'], colors: ['#ffe08a', '#ffffff', '#ffd0a0'] },
};

export function RewardProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [particles, setParticles] = useState<Particle[]>([]);
  const counter = useRef(0);

  const reward = useCallback((o: RewardOptions) => {
    const id = ++counter.current;
    if (o.sound) play(o.sound);
    setToasts((t) => [...t.slice(-2), { ...o, id }]);
    window.setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 4200);

    const kind = o.particles ?? 'sparkles';
    if (kind !== 'none' && document.documentElement.dataset.motion !== 'reduced') {
      const set = PARTICLE_SETS[kind];
      const cx = window.innerWidth / 2;
      const cy = window.innerHeight - 140;
      const ps: Particle[] = Array.from({ length: 22 }).map((_, i) => {
        const angle = -Math.PI / 2 + (Math.random() - 0.5) * Math.PI * 1.2;
        const dist = 120 + Math.random() * 200;
        return {
          id: id * 100 + i,
          x: cx + (Math.random() - 0.5) * 60,
          y: cy,
          dx: Math.cos(angle) * dist,
          dy: Math.sin(angle) * dist,
          rot: (Math.random() - 0.5) * 360,
          char: set.chars[i % set.chars.length],
          color: set.colors[i % set.colors.length],
          size: 12 + Math.random() * 14,
        };
      });
      setParticles((p) => [...p, ...ps]);
      window.setTimeout(() => setParticles((p) => p.filter((x) => !ps.some((y) => y.id === x.id))), 1800);
    }
  }, []);

  return (
    <RewardContext.Provider value={reward}>
      {children}
      <div className="pointer-events-none fixed inset-0 z-[70] overflow-hidden" aria-hidden>
        {particles.map((p) => (
          <span
            key={p.id}
            className="particle"
            style={
              {
                left: p.x,
                top: p.y,
                color: p.color,
                fontSize: p.size,
                '--dx': `${p.dx}px`,
                '--dy': `${p.dy}px`,
                '--rot': `${p.rot}deg`,
              } as React.CSSProperties
            }
          >
            {p.char}
          </span>
        ))}
      </div>
      <div className="pointer-events-none fixed bottom-28 left-1/2 z-[80] md:bottom-8 flex -translate-x-1/2 flex-col items-center gap-3" aria-live="polite">
        {toasts.map((t) => {
          const Icon = ICONS[t.icon ?? 'sparkle'];
          return (
            <div
              key={t.id}
              className="card flex w-[min(520px,92vw)] items-center gap-4 border-moss/40 px-5 py-4 animate-pop sm:min-w-[320px]"
            >
              <div className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-moss/20 text-moss">
                <Icon size={22} />
              </div>
              <div>
                <div className="font-extrabold text-ink">{t.title}</div>
                {t.subtitle && <div className="text-sm text-muted">{t.subtitle}</div>}
              </div>
            </div>
          );
        })}
      </div>
    </RewardContext.Provider>
  );
}
