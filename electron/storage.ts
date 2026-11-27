import { promises as fsp, existsSync, readFileSync, writeFileSync, renameSync, copyFileSync, mkdirSync } from 'fs';
import path from 'path';

/**
 * Almacenamiento local en un único archivo JSON dentro de la carpeta de datos
 * del usuario (app.getPath('userData')). Nada sale del equipo.
 *
 * - Escritura atómica: se escribe un archivo temporal y luego se renombra.
 * - Copia ".bak" con la versión anterior, para recuperarse de un archivo dañado.
 * - Instantánea diaria automática en "copias-automaticas" (se guardan las 14 más recientes).
 */
export class LocalStore {
  readonly file: string;
  readonly backupFile: string;
  readonly snapshotsDir: string;
  private queue: Promise<unknown> = Promise.resolve();

  constructor(readonly dir: string) {
    this.file = path.join(dir, 'bosque-sereno-datos.json');
    this.backupFile = this.file + '.bak';
    this.snapshotsDir = path.join(dir, 'copias-automaticas');
  }

  async load(): Promise<{ json: string | null; recovered: boolean; error?: string }> {
    for (const [candidate, recovered] of [
      [this.file, false],
      [this.backupFile, true],
    ] as const) {
      try {
        if (!existsSync(candidate)) continue;
        const raw = await fsp.readFile(candidate, 'utf8');
        JSON.parse(raw); // valida
        return { json: raw, recovered };
      } catch {
        // probamos con la siguiente opción
      }
    }
    return { json: null, recovered: false };
  }

  save(json: string): Promise<{ ok: boolean; error?: string }> {
    const job = this.queue.then(() => this.write(json));
    this.queue = job.catch(() => undefined);
    return job;
  }

  /** Escritura síncrona para el cierre de la ventana (no puede esperar promesas). */
  saveSync(json: string): boolean {
    try {
      JSON.parse(json);
      mkdirSync(this.dir, { recursive: true });
      if (existsSync(this.file)) copyFileSync(this.file, this.backupFile);
      const tmp = this.file + '.tmp';
      writeFileSync(tmp, json, 'utf8');
      renameSync(tmp, this.file);
      return true;
    } catch {
      return false;
    }
  }

  private async write(json: string): Promise<{ ok: boolean; error?: string }> {
    try {
      JSON.parse(json);
    } catch {
      return { ok: false, error: 'Datos inválidos' };
    }
    try {
      await fsp.mkdir(this.dir, { recursive: true });
      if (existsSync(this.file)) {
        await fsp.copyFile(this.file, this.backupFile).catch(() => undefined);
      }
      const tmp = this.file + '.tmp';
      await fsp.writeFile(tmp, json, 'utf8');
      await renameWithRetry(tmp, this.file);
      await this.dailySnapshot(json).catch(() => undefined);
      return { ok: true };
    } catch (e) {
      return { ok: false, error: e instanceof Error ? e.message : String(e) };
    }
  }

  private async dailySnapshot(json: string) {
    const d = new Date();
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    await fsp.mkdir(this.snapshotsDir, { recursive: true });
    const target = path.join(this.snapshotsDir, `bosque-${key}.json`);
    await fsp.writeFile(target, json, 'utf8');
    const files = (await fsp.readdir(this.snapshotsDir))
      .filter((f) => /^bosque-\d{4}-\d{2}-\d{2}\.json$/.test(f))
      .sort();
    const excess = files.length - 14;
    for (let i = 0; i < excess; i++) {
      await fsp.unlink(path.join(this.snapshotsDir, files[i])).catch(() => undefined);
    }
  }
}

async function renameWithRetry(from: string, to: string) {
  // En Windows, un antivirus o el indexador pueden bloquear el archivo un instante.
  let lastError: unknown;
  for (let i = 0; i < 6; i++) {
    try {
      await fsp.rename(from, to);
      return;
    } catch (e) {
      lastError = e;
      await new Promise((r) => setTimeout(r, 60 * (i + 1)));
    }
  }
  // Último recurso: escribir directamente.
  try {
    await fsp.writeFile(to, readFileSync(from, 'utf8'), 'utf8');
    await fsp.unlink(from).catch(() => undefined);
  } catch {
    throw lastError;
  }
}
