import { useEffect, useState } from 'react';
import { Cloud, CloudOff, FolderSearch, KeyRound, Link2, RefreshCw, Smartphone, Unlink } from 'lucide-react';
import { useStore } from '../store';
import { bridge } from '../lib/bridge';
import {
  authOutcome,
  disableDrive,
  drivePassword,
  getClientId,
  hasBuiltInClientId,
  isDriveEnabled,
  setClientId,
  startGoogleAuth,
} from '../lib/googleDrive';
import { resetRemote, saveBase } from '../lib/sync';
import { syncAdapter } from '../lib/syncPlatform';
import { driveTransport } from '../lib/googleDrive';
import type { SyncStatus } from '../useSync';
import { cx } from '../components/ui';

export function timeAgo(iso: string | null) {
  if (!iso) return 'nunca';
  const min = Math.round((Date.now() - new Date(iso).getTime()) / 60000);
  if (min < 1) return 'hace un momento';
  if (min < 60) return `hace ${min} min`;
  const h = Math.round(min / 60);
  if (h < 24) return `hace ${h} h`;
  return `hace ${Math.round(h / 24)} d`;
}

export function SyncBadge({ compact }: { compact?: boolean }) {
  const { sync } = useStore();
  if (sync.status === 'apagada') return null;
  const map: Record<SyncStatus, { icon: typeof Cloud; text: string; tone: string }> = {
    apagada: { icon: CloudOff, text: '', tone: '' },
    sincronizando: { icon: RefreshCw, text: 'Sincronizando…', tone: 'text-sky' },
    'al-dia': { icon: Cloud, text: `Sincronizado ${timeAgo(sync.lastAt)}`, tone: 'text-moss' },
    error: { icon: CloudOff, text: 'Sin sincronizar', tone: 'text-earth' },
    reconectar: { icon: CloudOff, text: 'Reconectar Drive', tone: 'text-earth' },
    contrasena: { icon: KeyRound, text: 'Revisa la contraseña', tone: 'text-sos' },
  };
  const m = map[sync.status];
  const Icon = m.icon;
  return (
    <span className={cx('flex items-center gap-1.5 text-xs font-bold', m.tone)} title={sync.error ?? m.text}>
      <Icon size={14} className={sync.status === 'sincronizando' ? 'animate-spin' : undefined} />
      {!compact && m.text}
    </span>
  );
}

function StatusLine() {
  const { sync } = useStore();
  const text: Record<SyncStatus, string> = {
    apagada: 'La sincronización aún no está activada en este dispositivo.',
    sincronizando: 'Sincronizando…',
    'al-dia': `Al día · última sincronización ${timeAgo(sync.lastAt)}${sync.remoteDevice ? ` (último cambio desde: ${sync.remoteDevice})` : ''}.`,
    error: sync.error ?? 'No se pudo sincronizar.',
    reconectar: 'El permiso de Google caducó. Toca "Volver a conectar".',
    contrasena: 'La contraseña no coincide con la del otro dispositivo.',
  };
  return (
    <div className="flex items-start gap-3 rounded-xl bg-surface2/60 p-3 text-sm">
      <SyncBadge compact />
      <span className="text-muted">{text[sync.status]}</span>
    </div>
  );
}

function PasswordFields({ onSave, label }: { onSave: (pw: string) => void | Promise<void>; label: string }) {
  const [a, setA] = useState('');
  const [b, setB] = useState('');
  const ok = a.length >= 8 && a === b;
  return (
    <div className="space-y-2">
      <input type="password" className="field" placeholder="Contraseña (mínimo 8 caracteres)" value={a} onChange={(e) => setA(e.target.value)} autoComplete="new-password" />
      <input type="password" className="field" placeholder="Repetir contraseña" value={b} onChange={(e) => setB(e.target.value)} autoComplete="new-password" />
      {b && a !== b && <p className="text-sm text-sos">No coinciden.</p>}
      <button className="btn-primary w-full sm:w-auto" disabled={!ok} onClick={() => onSave(a)}>
        <KeyRound size={16} /> {label}
      </button>
    </div>
  );
}

function DesktopSync() {
  const { sync, data } = useStore();
  const [st, setSt] = useState<{ folder: string | null; folderExists: boolean; hasPassword: boolean } | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const refresh = () => void bridge.sync!.status().then(setSt);
  useEffect(refresh, []);

  const find = async () => {
    const r = await bridge.sync!.findDrive();
    setMsg(r.status === 'ok' ? null : 'No encontré Google Drive para escritorio. Instálalo, inicia sesión y vuelve a intentarlo, o elige la carpeta a mano.');
    refresh();
  };
  const choose = async () => {
    await bridge.sync!.chooseFolder();
    refresh();
  };
  const savePw = async (pw: string) => {
    await bridge.sync!.setPassword(pw);
    saveBase(null);
    refresh();
    void sync.run();
  };
  const reset = async () => {
    const pw = await bridge.sync!.getPassword();
    if (!pw) return;
    const creds = await syncAdapter.credentials();
    if (!creds) return;
    await resetRemote(data, pw, creds.transport, 'PC');
    void sync.run();
  };

  if (!st) return null;
  return (
    <div className="space-y-5">
      <StatusLine />
      <div>
        <div className="font-bold">1 · Carpeta de Google Drive</div>
        <p className="mt-1 text-sm text-muted">
          Necesitas tener instalado <strong>Google Drive para escritorio</strong> con tu cuenta. Bosque Sereno guardará un archivo cifrado en
          "Mi unidad › Bosque Sereno" y Google Drive lo llevará a tu iPhone. La app sigue sin conectarse a internet.
        </p>
        {st.folder && <p className="mt-2 break-all font-mono text-xs text-faint">{st.folder}{!st.folderExists && ' (no encontrada)'}</p>}
        <div className="mt-3 flex flex-wrap gap-2">
          <button className="btn-primary !py-2" onClick={find}>
            <FolderSearch size={16} /> Buscar Google Drive
          </button>
          <button className="btn-soft !py-2" onClick={choose}>
            Elegir carpeta a mano
          </button>
        </div>
        {msg && <p className="mt-2 text-sm text-earth">{msg}</p>}
      </div>
      <div>
        <div className="font-bold">2 · Contraseña de sincronización {st.hasPassword && <span className="text-sm text-moss">✓ guardada</span>}</div>
        <p className="mt-1 text-sm text-muted">La misma que escribirás en el iPhone. Se guarda protegida por Windows en este equipo.</p>
        <div className="mt-3 max-w-md">
          <PasswordFields onSave={savePw} label={st.hasPassword ? 'Cambiar contraseña' : 'Guardar contraseña'} />
        </div>
      </div>
      {st.folder && st.hasPassword && (
        <div className="flex flex-wrap gap-2">
          <button className="btn-soft !py-2" onClick={() => void sync.run()}>
            <RefreshCw size={16} /> Sincronizar ahora
          </button>
          {sync.status === 'contrasena' && (
            <button className="btn-soft !py-2" onClick={reset}>
              Reemplazar la copia de la nube con esta PC
            </button>
          )}
          <button
            className="btn-ghost !py-2"
            onClick={async () => {
              await bridge.sync!.disable();
              saveBase(null);
              refresh();
              void sync.run();
            }}
          >
            <Unlink size={16} /> Desactivar
          </button>
        </div>
      )}
    </div>
  );
}

function PhoneSync() {
  const { sync, data } = useStore();
  const [clientId, setCid] = useState(getClientId());
  const [hasPw, setHasPw] = useState(Boolean(drivePassword.get()));
  const enabled = isDriveEnabled();

  const connect = () => {
    bridge.saveDataSync(JSON.stringify(data));
    startGoogleAuth(false);
  };

  return (
    <div className="space-y-5">
      <StatusLine />
      {authOutcome.status === 'error' && (
        <p className="rounded-xl border border-earth/50 bg-earth/10 p-3 text-sm">Google respondió: {authOutcome.error}. Inténtalo de nuevo.</p>
      )}
      {!hasBuiltInClientId() && (
        <div>
          <div className="font-bold">ID de cliente de Google</div>
          <p className="mt-1 text-sm text-muted">Pega aquí el ID que creaste en Google Cloud (termina en .apps.googleusercontent.com).</p>
          <div className="mt-2 flex gap-2">
            <input className="field" value={clientId} onChange={(e) => setCid(e.target.value)} placeholder="xxxx.apps.googleusercontent.com" />
            <button className="btn-soft" disabled={!clientId.trim()} onClick={() => setClientId(clientId)}>
              Guardar
            </button>
          </div>
        </div>
      )}
      <div>
        <div className="font-bold">1 · Contraseña de sincronización {hasPw && <span className="text-sm text-moss">✓ guardada</span>}</div>
        <p className="mt-1 text-sm text-muted">Escribe la misma contraseña que pusiste en la PC.</p>
        <div className="mt-3">
          <PasswordFields
            label={hasPw ? 'Cambiar contraseña' : 'Guardar contraseña'}
            onSave={(pw) => {
              drivePassword.set(pw);
              setHasPw(true);
              void sync.run();
            }}
          />
        </div>
      </div>
      <div>
        <div className="font-bold">2 · Google Drive</div>
        <p className="mt-1 text-sm text-muted">Google te pedirá permiso. Bosque Sereno solo usa el archivo cifrado de la carpeta "Bosque Sereno".</p>
        <div className="mt-3 flex flex-wrap gap-2">
          {(!enabled || sync.status === 'reconectar') && (
            <button className="btn-primary" disabled={!hasPw || !getClientId()} onClick={connect}>
              <Link2 size={16} /> {enabled ? 'Volver a conectar' : 'Conectar con Google Drive'}
            </button>
          )}
          {enabled && sync.status !== 'reconectar' && (
            <button className="btn-soft" onClick={() => void sync.run()}>
              <RefreshCw size={16} /> Sincronizar ahora
            </button>
          )}
          {enabled && (
            <button
              className="btn-ghost"
              onClick={() => {
                disableDrive();
                saveBase(null);
                setHasPw(false);
                void sync.run();
              }}
            >
              <Unlink size={16} /> Desconectar
            </button>
          )}
          {enabled && sync.status === 'contrasena' && (
            <button
              className="btn-soft"
              onClick={async () => {
                const pw = drivePassword.get();
                if (pw) await resetRemote(data, pw, driveTransport, syncAdapter.device);
                void sync.run();
              }}
            >
              Reemplazar la copia de la nube con este iPhone
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

export function SyncSettings() {
  return (
    <div className="card mb-6 p-6">
      <div className="mb-4 flex items-center gap-3">
        <div className="grid h-10 w-10 place-items-center rounded-xl bg-sky/15 text-sky">
          <Smartphone size={20} />
        </div>
        <div>
          <h2 className="text-lg font-extrabold">Sincronizar PC ↔ iPhone</h2>
          <p className="text-sm text-muted">Tu progreso viaja cifrado por tu Google Drive. Nadie más puede leerlo.</p>
        </div>
      </div>
      {syncAdapter.kind === 'carpeta' ? <DesktopSync /> : <PhoneSync />}
    </div>
  );
}
