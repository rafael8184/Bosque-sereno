import { useEffect, useState, type ReactNode } from 'react';
import { Download, FolderOpen, KeyRound, Lock, Moon, ShieldCheck, Sun, Trash2, Upload, Volume2 } from 'lucide-react';
import { useStore } from '../store';
import { useReward } from '../components/Rewards';
import { Chip, Modal, SectionTitle, Toggle } from '../components/ui';
import { bridge, type AppInfo } from '../lib/bridge';
import { createInitialData, normalizeData } from '../lib/data';
import { addDays, formatLong, isValidKey } from '../lib/dates';
import { play } from '../lib/sound';
import { SyncSettings } from './SyncSettings';

function Row({ title, text, children }: { title: string; text?: string; children: ReactNode }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line/50 py-4 last:border-0 md:gap-6">
      <div>
        <div className="font-bold">{title}</div>
        {text && <div className="text-sm text-muted">{text}</div>}
      </div>
      <div className="flex shrink-0 items-center gap-2">{children}</div>
    </div>
  );
}

export function Settings() {
  const { data, update, replaceAll, progress } = useStore();
  const reward = useReward();
  const s = data.settings;
  const [info, setInfo] = useState<AppInfo | null>(null);
  const [exportPass, setExportPass] = useState('');
  const [exportOpen, setExportOpen] = useState(false);
  const [importPassOpen, setImportPassOpen] = useState(false);
  const [importPass, setImportPass] = useState('');
  const [importError, setImportError] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [resetOpen, setResetOpen] = useState(false);
  const [resetText, setResetText] = useState('');
  const [pinOpen, setPinOpen] = useState(false);
  const [pin1, setPin1] = useState('');
  const [pin2, setPin2] = useState('');
  const [startDate, setStartDate] = useState(data.journeyStart);

  useEffect(() => {
    void bridge.getInfo().then(setInfo);
  }, []);

  const set = (fn: (st: typeof s) => void) => update((d) => fn(d.settings));

  const doExport = async (encrypted: boolean) => {
    const json = JSON.stringify(data, null, 2);
    const res = await bridge.exportBackup(json, encrypted ? exportPass : undefined);
    setExportOpen(false);
    setExportPass('');
    if (res.status === 'ok') {
      reward({ title: 'Copia de seguridad guardada', subtitle: res.filePath ?? '', icon: 'sparkle', sound: 'commit', particles: 'none' });
    } else if (res.status === 'error') setMsg(`No se pudo guardar la copia: ${res.error}`);
  };

  const applyImport = (json: string) => {
    try {
      const next = normalizeData(JSON.parse(json));
      next.settings.onboarded = true;
      replaceAll(next);
      reward({ title: 'Copia importada', subtitle: 'Tu bosque fue restaurado.', icon: 'leaf', sound: 'milestone', particles: 'leaves' });
    } catch {
      setMsg('El archivo no parece una copia válida de Bosque Sereno.');
    }
  };

  const doImport = async (password?: string) => {
    const res = await bridge.importBackup(password);
    if (res.status === 'needs-password') {
      setImportPassOpen(true);
      return;
    }
    if (res.status === 'wrong-password') {
      setImportError(true);
      setImportPass('');
      return;
    }
    setImportError(false);
    setImportPassOpen(false);
    setImportPass('');
    if (res.status === 'ok' && res.json) applyImport(res.json);
    else if (res.status === 'error') setMsg(`No se pudo leer el archivo: ${res.error}`);
  };

  const savePin = async () => {
    if (!/^\d{4,8}$/.test(pin1) || pin1 !== pin2) return;
    const h = await bridge.hashPin(pin1);
    set((st) => (st.pin = h));
    setPinOpen(false);
    setPin1('');
    setPin2('');
    reward({ title: 'PIN activado', subtitle: 'Se pedirá al abrir la app.', icon: 'sparkle', sound: 'commit', particles: 'none' });
  };

  return (
    <div className="mx-auto max-w-3xl">
      <SectionTitle eyebrow="Tu espacio" title="Ajustes" />

      <div className="card mb-6 flex items-start gap-4 border-moss/40 p-5">
        <ShieldCheck className="mt-0.5 shrink-0 text-moss" size={24} />
        <div className="text-sm">
          <div className="font-bold text-ink">Privacidad absoluta</div>
          <p className="text-muted">
            Todo se guarda solo en este equipo. La app no tiene telemetría, no usa la nube y bloquea cualquier conexión a internet.
          </p>
          {info && <p className="mt-2 break-all font-mono text-xs text-faint">{info.dataPath}</p>}
        </div>
      </div>

      <SyncSettings />

      <div className="card mb-6 px-6 py-2">
        <Row title="Tu nombre" text="Opcional. Solo para saludarte.">
          <input className="field !w-56 !py-2" value={s.name} maxLength={40} placeholder="Sin nombre" onChange={(e) => set((st) => (st.name = e.target.value))} />
        </Row>
        <Row title="Tema" text="Oscuro relajante por defecto, o claro suave.">
          <Chip on={s.theme === 'dark'} onClick={() => set((st) => (st.theme = 'dark'))} icon={<Moon size={15} />}>
            Oscuro
          </Chip>
          <Chip on={s.theme === 'light'} onClick={() => set((st) => (st.theme = 'light'))} icon={<Sun size={15} />}>
            Claro
          </Chip>
        </Row>
        <Row title="Sonidos suaves" text="Campanas breves como micro-recompensa.">
          <input
            type="range"
            min={0}
            max={1}
            step={0.05}
            value={s.volume}
            disabled={!s.sound}
            onChange={(e) => set((st) => (st.volume = Number(e.target.value)))}
            onMouseUp={() => play('commit')}
            className="w-32 accent-[rgb(var(--moss))]"
            aria-label="Volumen"
          />
          <Volume2 size={18} className="text-faint" />
          <Toggle on={s.sound} label="Sonidos" onChange={(v) => set((st) => (st.sound = v))} />
        </Row>
        <Row title="Mi Aldea (antojos de comida)" text="Módulo para antojos de comida chatarra y cocinar en casa. Hace crecer una aldea vegana.">
          <Toggle on={s.foodEnabled} label="Mi Aldea" onChange={(v) => set((st) => (st.foodEnabled = v))} />
        </Row>
                <Row title="Sonido del surf del impulso" text="Olas, viento entre nubes o fogata: suben y bajan con la intensidad del impulso.">
          <Toggle on={s.waveSound} label="Sonido del surf" onChange={(v) => set((st) => (st.waveSound = v))} />
        </Row>
        <Row title="Reducir movimiento" text="Detiene las animaciones del bosque.">
          <Toggle on={s.reducedMotion} label="Reducir movimiento" onChange={(v) => set((st) => (st.reducedMotion = v))} />
        </Row>
        <Row title="Hemisferio" text="Para que las estaciones del bosque coincidan con las tuyas.">
          <Chip on={s.hemisphere === 'norte'} onClick={() => set((st) => (st.hemisphere = 'norte'))}>
            Norte
          </Chip>
          <Chip on={s.hemisphere === 'sur'} onClick={() => set((st) => (st.hemisphere = 'sur'))}>
            Sur
          </Chip>
        </Row>
        <Row title="Mi día termina a las…" text="Si te acuestas tarde, el día puede cerrar de madrugada.">
          <select className="field !w-36 !py-2" value={s.dayEndsAt} onChange={(e) => set((st) => (st.dayEndsAt = Number(e.target.value)))}>
            {[0, 1, 2, 3, 4, 5].map((h) => (
              <option key={h} value={h}>
                {h === 0 ? 'Medianoche' : `${h}:00 a. m.`}
              </option>
            ))}
          </select>
        </Row>
        <Row title="Inicio de mi camino" text={isValidKey(data.journeyStart) ? formatLong(data.journeyStart) : ''}>
          <input
            type="date"
            className="field !w-44 !py-2"
            value={startDate}
            max={progress.today}
            onChange={(e) => setStartDate(e.target.value)}
          />
          <button
            className="btn-soft !py-2"
            disabled={!isValidKey(startDate) || startDate === data.journeyStart || startDate > progress.today}
            onClick={() =>
              update((d) => {
                d.journeyStart = startDate;
                d.settings.lastConfirmedThrough = addDays(progress.today, -1);
              })
            }
          >
            Guardar
          </button>
        </Row>
      </div>

      <div className="card mb-6 px-6 py-2">
        <Row title="PIN de privacidad" text="Evita miradas casuales al abrir la app. (Para cifrado real, usa la copia cifrada.)">
          {s.pin ? (
            <button className="btn-soft !py-2" onClick={() => set((st) => (st.pin = null))}>
              Quitar PIN
            </button>
          ) : (
            <button className="btn-soft !py-2" onClick={() => setPinOpen(true)}>
              <Lock size={16} /> Activar PIN
            </button>
          )}
        </Row>
        <Row title="Exportar copia de seguridad" text="JSON legible o archivo cifrado con contraseña (AES-256).">
          <button className="btn-soft !py-2" onClick={() => doExport(false)}>
            <Download size={16} /> JSON
          </button>
          <button className="btn-primary !py-2" onClick={() => setExportOpen(true)}>
            <KeyRound size={16} /> Cifrada
          </button>
        </Row>
        <Row title="Importar copia" text="Reemplaza los datos actuales por los de la copia.">
          <button className="btn-soft !py-2" onClick={() => doImport()}>
            <Upload size={16} /> Importar
          </button>
        </Row>
        {bridge.isDesktop && (
          <Row title="Carpeta de datos" text="Incluye copias automáticas diarias de los últimos 14 días.">
            <button className="btn-soft !py-2" onClick={() => bridge.openDataFolder()}>
              <FolderOpen size={16} /> Abrir
            </button>
          </Row>
        )}
        <Row title="Borrar todos los datos" text="Empieza de cero. No se puede deshacer.">
          <button className="btn-ghost !py-2 text-sos" onClick={() => setResetOpen(true)}>
            <Trash2 size={16} /> Borrar
          </button>
        </Row>
      </div>

      <div className="card p-5 text-sm text-muted">
        <p>
          <strong className="text-ink">Bosque Sereno {info?.version ?? ''}</strong> es una herramienta de acompañamiento basada en los 12 Pasos, la
          terapia cognitivo-conductual, ACT, la prevención de recaídas basada en mindfulness y la ciencia de hábitos. No sustituye la ayuda de un
          profesional de la salud mental.
        </p>
        <p className="mt-2">
          Si en algún momento piensas en hacerte daño, contacta de inmediato a los servicios de emergencia de tu país o a una línea de crisis.
        </p>
      </div>

      <Modal open={!!msg} onClose={() => setMsg(null)}>
        <p className="pr-8 font-semibold">{msg}</p>
      </Modal>

      <Modal open={exportOpen} onClose={() => setExportOpen(false)} labelledBy="exp-title">
        <h2 id="exp-title" className="text-xl font-extrabold">
          Copia cifrada
        </h2>
        <p className="mt-1 text-sm text-muted">Elige una contraseña. Sin ella no se podrá abrir la copia: guárdala en un lugar seguro.</p>
        <input
          type="password"
          className="field mt-4"
          placeholder="Contraseña (mínimo 6 caracteres)"
          value={exportPass}
          onChange={(e) => setExportPass(e.target.value)}
          autoFocus
        />
        <button className="btn-primary mt-4 w-full" disabled={exportPass.length < 6} onClick={() => doExport(true)}>
          <KeyRound size={16} /> Guardar copia cifrada
        </button>
      </Modal>

      <Modal
        open={importPassOpen}
        onClose={() => {
          setImportPassOpen(false);
          setImportPass('');
          setImportError(false);
          void bridge.cancelImport();
        }}
        labelledBy="imp-title"
      >
        <h2 id="imp-title" className="text-xl font-extrabold">
          Copia cifrada
        </h2>
        <p className="mt-1 text-sm text-muted">Escribe la contraseña con la que se creó esta copia.</p>
        <input
          type="password"
          className="field mt-4"
          value={importPass}
          onChange={(e) => {
            setImportError(false);
            setImportPass(e.target.value);
          }}
          onKeyDown={(e) => e.key === 'Enter' && importPass && doImport(importPass)}
          autoFocus
        />
        {importError && <p className="mt-2 text-sm text-sos">Contraseña incorrecta. Inténtalo de nuevo.</p>}
        <button className="btn-primary mt-4 w-full" disabled={!importPass} onClick={() => doImport(importPass)}>
          Abrir copia
        </button>
      </Modal>

      <Modal open={pinOpen} onClose={() => setPinOpen(false)} labelledBy="pin-title">
        <h2 id="pin-title" className="text-xl font-extrabold">
          Activar PIN
        </h2>
        <p className="mt-1 text-sm text-muted">De 4 a 8 números. Si lo olvidas, podrás restaurar desde una copia de seguridad.</p>
        <input
          inputMode="numeric"
          type="password"
          className="field mt-4 text-center text-2xl tracking-[0.5em]"
          placeholder="PIN"
          value={pin1}
          onChange={(e) => setPin1(e.target.value.replace(/\D/g, '').slice(0, 8))}
          autoFocus
        />
        <input
          inputMode="numeric"
          type="password"
          className="field mt-3 text-center text-2xl tracking-[0.5em]"
          placeholder="Repetir"
          value={pin2}
          onChange={(e) => setPin2(e.target.value.replace(/\D/g, '').slice(0, 8))}
          onKeyDown={(e) => e.key === 'Enter' && savePin()}
        />
        {pin2 && pin1 !== pin2 && <p className="mt-2 text-sm text-sos">Los PIN no coinciden.</p>}
        <button className="btn-primary mt-4 w-full" disabled={!/^\d{4,8}$/.test(pin1) || pin1 !== pin2} onClick={savePin}>
          Guardar PIN
        </button>
      </Modal>

      <Modal open={resetOpen} onClose={() => setResetOpen(false)} labelledBy="reset-title">
        <h2 id="reset-title" className="text-xl font-extrabold">
          ¿Borrar todos los datos?
        </h2>
        <p className="mt-1 text-sm text-muted">
          Se borrarán tu bosque, tus diarios y tus registros de este equipo. Si quieres conservarlos, exporta antes una copia. Escribe{' '}
          <strong>BORRAR</strong> para confirmar.
        </p>
        <input className="field mt-4" value={resetText} onChange={(e) => setResetText(e.target.value)} />
        <button
          className="btn-sos mt-4 w-full"
          disabled={resetText.trim().toUpperCase() !== 'BORRAR'}
          onClick={() => {
            replaceAll(createInitialData());
            setResetOpen(false);
            setResetText('');
          }}
        >
          <Trash2 size={16} /> Borrar definitivamente
        </button>
      </Modal>
    </div>
  );
}
