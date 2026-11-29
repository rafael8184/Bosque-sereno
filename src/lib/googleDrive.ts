/**
 * Acceso a Google Drive desde el iPhone (versión web instalable).
 * Usa OAuth de Google en modo "solo navegador" (sin servidores intermedios):
 * el permiso queda guardado únicamente en este teléfono.
 */
import { SYNC_FILE_NAME } from './syncCrypto';
import { NeedsAuthError, type SyncTransport } from './sync';

const SCOPE = 'https://www.googleapis.com/auth/drive';
const API = 'https://www.googleapis.com/drive/v3';
const UPLOAD = 'https://www.googleapis.com/upload/drive/v3';
const FOLDER_NAME = 'Bosque Sereno';

const K = {
  clientId: 'bosque-google-client-id',
  token: 'bosque-google-token',
  state: 'bosque-google-state',
  fileId: 'bosque-drive-file-id',
  password: 'bosque-sync-clave',
  lastSilent: 'bosque-google-silencioso',
  enabled: 'bosque-sync-activa',
  email: 'bosque-google-cuenta',
};

const ls = {
  get: (k: string) => {
    try {
      return localStorage.getItem(k);
    } catch {
      return null;
    }
  },
  set: (k: string, v: string) => {
    try {
      localStorage.setItem(k, v);
    } catch {
      /* sin almacenamiento */
    }
  },
  del: (k: string) => {
    try {
      localStorage.removeItem(k);
    } catch {
      /* sin almacenamiento */
    }
  },
};

/** ID de cliente OAuth de Google de esta app (es público por diseño: no es un secreto). */
const BUILT_IN_CLIENT_ID = '1015935559559-losapqo49hv1keb0jt7e4uo0907mr9dd.apps.googleusercontent.com';

function builtIn(): string {
  return (import.meta.env.VITE_GOOGLE_CLIENT_ID as string | undefined)?.trim() || BUILT_IN_CLIENT_ID;
}
export function getClientId(): string {
  return builtIn() || ls.get(K.clientId) || '';
}
export function hasBuiltInClientId() {
  return Boolean(builtIn());
}
export function setClientId(id: string) {
  ls.set(K.clientId, id.trim());
}

export const drivePassword = {
  get: () => ls.get(K.password),
  set: (pw: string) => ls.set(K.password, pw),
};

export function isDriveEnabled() {
  return ls.get(K.enabled) === '1';
}

export function disableDrive() {
  for (const k of [K.token, K.fileId, K.password, K.enabled, K.state, K.email]) ls.del(k);
}

function redirectUri() {
  return location.origin + location.pathname;
}

function token(): string | null {
  try {
    const t = JSON.parse(ls.get(K.token) ?? 'null') as { access_token: string; expires_at: number } | null;
    if (t && t.expires_at > Date.now() + 60_000) return t.access_token;
  } catch {
    /* token dañado */
  }
  return null;
}

export function hasValidToken() {
  return Boolean(token());
}

/** Lleva a la pantalla de Google. `silent` intenta renovar el permiso sin preguntar. */
export function startGoogleAuth(silent = false) {
  const clientId = getClientId();
  if (!clientId) throw new Error('Falta el ID de cliente de Google.');
  const state = crypto.getRandomValues(new Uint32Array(4)).join('-');
  ls.set(K.state, state);
  if (silent) ls.set(K.lastSilent, String(Date.now()));
  const params = new URLSearchParams({
    client_id: clientId,
    redirect_uri: redirectUri(),
    response_type: 'token',
    scope: SCOPE,
    include_granted_scopes: 'true',
    state,
    prompt: silent ? 'none' : 'consent',
  });
  const hint = ls.get(K.email);
  if (hint) params.set('login_hint', hint);
  location.assign(`https://accounts.google.com/o/oauth2/v2/auth?${params}`);
}

/** Procesa la vuelta desde Google (datos en el #fragmento de la dirección). */
export function handleAuthRedirect(): { status: 'none' | 'ok' | 'error'; error?: string } {
  if (!location.hash.includes('state=')) return { status: 'none' };
  const p = new URLSearchParams(location.hash.slice(1));
  history.replaceState(null, '', location.pathname + location.search);
  const expected = ls.get(K.state);
  ls.del(K.state);
  if (!expected || p.get('state') !== expected) return { status: 'error', error: 'Respuesta de Google no válida. Inténtalo de nuevo.' };
  const err = p.get('error');
  if (err) return { status: 'error', error: err };
  const at = p.get('access_token');
  if (!at) return { status: 'error', error: 'Google no devolvió permiso.' };
  const expires = Number(p.get('expires_in') ?? '3600');
  ls.set(K.token, JSON.stringify({ access_token: at, expires_at: Date.now() + expires * 1000 }));
  ls.set(K.enabled, '1');
  return { status: 'ok' };
}

/** Renovación silenciosa al abrir la app, como mucho una vez cada 15 minutos. */
export function maybeSilentRefresh(): boolean {
  if (!isDriveEnabled() || hasValidToken() || !getClientId()) return false;
  const last = Number(ls.get(K.lastSilent) ?? '0');
  if (Date.now() - last < 15 * 60_000) return false;
  startGoogleAuth(true);
  return true;
}

async function api(url: string, init: RequestInit = {}): Promise<Response> {
  const t = token();
  if (!t) throw new NeedsAuthError();
  const res = await fetch(url, { ...init, headers: { ...(init.headers ?? {}), Authorization: `Bearer ${t}` } });
  if (res.status === 401) {
    ls.del(K.token);
    throw new NeedsAuthError();
  }
  if (res.status === 403) throw new Error('Google Drive rechazó el acceso. Revisa que la API de Google Drive esté activada.');
  return res;
}

async function rememberAccount() {
  if (ls.get(K.email)) return;
  try {
    const r = await api(`${API}/about?fields=user(emailAddress)`);
    if (r.ok) {
      const j = await r.json();
      if (j?.user?.emailAddress) ls.set(K.email, j.user.emailAddress);
    }
  } catch {
    /* opcional */
  }
}

async function findFileId(): Promise<string | null> {
  const cached = ls.get(K.fileId);
  if (cached) {
    const r = await api(`${API}/files/${cached}?fields=id,trashed`);
    if (r.ok) {
      const j = await r.json();
      if (!j.trashed) return cached;
    }
    ls.del(K.fileId);
  }
  const q = encodeURIComponent(`name='${SYNC_FILE_NAME}' and trashed=false`);
  const r = await api(`${API}/files?q=${q}&orderBy=modifiedTime desc&fields=files(id,modifiedTime)&pageSize=5`);
  if (!r.ok) throw new Error(`Google Drive respondió ${r.status}`);
  const j = await r.json();
  const id = j.files?.[0]?.id ?? null;
  if (id) ls.set(K.fileId, id);
  return id;
}

async function findOrCreateFolder(): Promise<string> {
  const q = encodeURIComponent(`name='${FOLDER_NAME}' and mimeType='application/vnd.google-apps.folder' and trashed=false and 'root' in parents`);
  const r = await api(`${API}/files?q=${q}&fields=files(id)&pageSize=1`);
  const j = await r.json();
  if (j.files?.[0]?.id) return j.files[0].id;
  const c = await api(`${API}/files?fields=id`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name: FOLDER_NAME, mimeType: 'application/vnd.google-apps.folder' }),
  });
  if (!c.ok) throw new Error(`No se pudo crear la carpeta en Drive (${c.status})`);
  return (await c.json()).id;
}

export const driveTransport: SyncTransport = {
  async read() {
    void rememberAccount();
    const id = await findFileId();
    if (!id) return null;
    const r = await api(`${API}/files/${id}?alt=media`);
    if (!r.ok) throw new Error(`No se pudo leer de Drive (${r.status})`);
    return r.text();
  },
  async write(content) {
    const id = await findFileId();
    if (id) {
      const r = await api(`${UPLOAD}/files/${id}?uploadType=media`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/octet-stream' },
        body: content,
      });
      if (!r.ok) throw new Error(`No se pudo guardar en Drive (${r.status})`);
      return;
    }
    const folder = await findOrCreateFolder();
    const boundary = 'bosque' + Math.random().toString(36).slice(2);
    const body =
      `--${boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n` +
      JSON.stringify({ name: SYNC_FILE_NAME, parents: [folder] }) +
      `\r\n--${boundary}\r\nContent-Type: application/octet-stream\r\n\r\n${content}\r\n--${boundary}--`;
    const r = await api(`${UPLOAD}/files?uploadType=multipart&fields=id`, {
      method: 'POST',
      headers: { 'Content-Type': `multipart/related; boundary=${boundary}` },
      body,
    });
    if (!r.ok) throw new Error(`No se pudo crear el archivo en Drive (${r.status})`);
    ls.set(K.fileId, (await r.json()).id);
  },
};

/** Resultado de la última vuelta desde Google (se procesa al arrancar la app). */
export const authOutcome: { status: 'none' | 'ok' | 'error'; error?: string } = { status: 'none' };
