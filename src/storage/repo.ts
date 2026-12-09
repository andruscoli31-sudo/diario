import type { IDBPDatabase } from 'idb';
import type {
  CalEvent,
  Category,
  Countdown,
  Counter,
  Day,
  Note,
  Photo,
  Place,
  Settings,
  Snapshot,
} from '../model/types';
import { withDefaults } from '../model/settings';
import type { ExtCalendar } from '../model/extcal';
import {
  exportRawKey,
  generateDEK,
  importRawKey,
  openBytes,
  openJSON,
  sealBytes,
  sealJSON,
  unwrapDEK,
  wrapDEK,
  type KeyEnvelope,
} from './crypto';
import {
  ALL_STORES,
  RECORD_STORES,
  openDiarioDB,
  type BlobRec,
  type DiarioDB,
  type Rec,
  type StoreName,
} from './db';

/** Contenuto di un giorno come salvato: un record per giorno (DECISIONS D9). */
export interface DayBundle {
  date: string;
  day: Day | null;
  notes: Note[];
}

export interface LoadedData {
  days: DayBundle[];
  events: CalEvent[];
  photos: Photo[];
  categories: Category[];
  places: Place[];
  countdowns: Countdown[];
  counters: Counter[];
  calendars: ExtCalendar[];
}

type EntityOf<S extends StoreName> = S extends 'days'
  ? DayBundle
  : S extends 'events'
    ? CalEvent
    : S extends 'photos'
      ? Photo
      : S extends 'categories'
        ? Category
        : S extends 'places'
          ? Place
          : S extends 'counters'
            ? Counter
            : S extends 'calendars'
              ? ExtCalendar
              : Countdown;

const keyOf = (store: StoreName, v: { date?: string; id?: string }) => (store === 'days' ? v.date! : v.id!);

export class LockedError extends Error {
  constructor() {
    super('Diario bloccato');
  }
}

/**
 * Repository: unico punto che legge e scrive IndexedDB.
 * Se è attiva la cifratura, cifra e decifra in modo trasparente.
 */
export class Repo {
  private dek: CryptoKey | null = null;
  private envelope: KeyEnvelope | null = null;

  private constructor(private db: IDBPDatabase<DiarioDB>) {}

  static async open(name?: string): Promise<Repo> {
    const db = await openDiarioDB(name);
    const r = new Repo(db);
    r.envelope = ((await db.get('meta', 'crypto'))?.v as KeyEnvelope | undefined) ?? null;
    return r;
  }

  close() {
    this.db.close();
  }

  get encrypted() {
    return !!this.envelope;
  }
  get locked() {
    return !!this.envelope && !this.dek;
  }

  /* ---------- Chiavi ---------- */

  async unlock(pin: string) {
    if (!this.envelope) return;
    this.dek = await unwrapDEK(this.envelope, pin);
  }
  /** Sblocco con la chiave grezza restituita dalla cassaforte biometrica. */
  async unlockWithRawKey(raw: Uint8Array) {
    this.dek = await importRawKey(raw);
  }
  /** Chiave grezza per la cassaforte biometrica: richiede il PIN. */
  async rawKeyForBiometric(pin: string): Promise<Uint8Array> {
    if (!this.envelope) throw new Error('Cifratura non attiva');
    return exportRawKey(await unwrapDEK(this.envelope, pin, true));
  }
  lock() {
    if (this.envelope) this.dek = null;
  }

  /** Attiva il PIN e cifra tutto (anche le foto). Riprendibile: i record misti si leggono comunque. */
  async enableEncryption(pin: string, onProgress?: (done: number, total: number) => void) {
    if (this.envelope) throw new Error('Cifratura già attiva');
    const dek = await generateDEK();
    const env = await wrapDEK(dek, pin);
    // Prima la chiave (così un'interruzione non lascia dati cifrati senza chiave), poi i dati.
    await this.db.put('meta', { k: 'crypto', v: env });
    this.envelope = env;
    this.dek = await importRawKey(await exportRawKey(dek));
    await this.recodeAll(onProgress);
  }

  async changePin(oldPin: string, newPin: string) {
    if (!this.envelope) throw new Error('Cifratura non attiva');
    const dek = await unwrapDEK(this.envelope, oldPin, true);
    const env = await wrapDEK(dek, newPin);
    await this.db.put('meta', { k: 'crypto', v: env });
    this.envelope = env;
  }

  /** Disattiva il PIN: decifra tutto e poi elimina la chiave. */
  async disableEncryption(pin: string, onProgress?: (done: number, total: number) => void) {
    if (!this.envelope) return;
    this.dek = await unwrapDEK(this.envelope, pin);
    const key = this.dek;
    this.envelope = null;
    this.dek = null;
    try {
      await this.recodeAll(onProgress, key);
    } catch (e) {
      this.envelope = (await this.db.get('meta', 'crypto'))?.v as KeyEnvelope;
      this.dek = key;
      throw e;
    }
    await this.db.delete('meta', 'crypto');
  }

  /** Ricodifica tutti i record secondo lo stato attuale (cifrato o no), a blocchi. */
  private async recodeAll(onProgress?: (done: number, total: number) => void, readKey?: CryptoKey) {
    const stores = [...RECORD_STORES, 'blobs'] as const;
    let total = 0;
    for (const s of stores) total += await this.db.count(s);
    let done = 0;
    for (const s of stores) {
      const keys = await this.db.getAllKeys(s);
      for (let i = 0; i < keys.length; i += 25) {
        const batch = keys.slice(i, i + 25);
        const out: (Rec | BlobRec)[] = [];
        for (const k of batch) {
          const rec = await this.db.get(s, k);
          if (!rec) continue;
          if (s === 'blobs') {
            const b = rec as BlobRec;
            const blob = await this.decodeBlob(b, readKey);
            out.push(await this.encodeBlob(b.k, blob));
          } else {
            const r = rec as Rec;
            const v = await this.decode(r, readKey);
            out.push(await this.encode(s, v as EntityOf<typeof s>));
          }
        }
        const tx = this.db.transaction(s, 'readwrite');
        for (const r of out) void tx.store.put(r as Rec & BlobRec);
        await tx.done;
        done += batch.length;
        onProgress?.(done, total);
      }
    }
  }

  /* ---------- Codifica ---------- */

  private async encode<S extends StoreName>(store: S, v: EntityOf<S>): Promise<Rec> {
    const k = keyOf(store, v as { date?: string; id?: string });
    const rec: Rec = { k };
    if (store === 'photos') rec.date = (v as Photo).date;
    if (this.envelope) {
      if (!this.dek) throw new LockedError();
      const s = await sealJSON(this.dek, v);
      rec.iv = s.iv;
      rec.ct = s.ct;
    } else rec.d = v;
    return rec;
  }

  private async decode<T>(r: Rec, key: CryptoKey | null = this.dek): Promise<T> {
    if (r.ct && r.iv) {
      if (!key) throw new LockedError();
      return openJSON<T>(key, { iv: r.iv, ct: r.ct });
    }
    return r.d as T;
  }

  private async encodeBlob(k: string, blob: Blob): Promise<BlobRec> {
    if (this.envelope) {
      if (!this.dek) throw new LockedError();
      const s = await sealBytes(this.dek, await blob.arrayBuffer());
      return { k, mime: blob.type, iv: s.iv, ct: s.ct };
    }
    return { k, mime: blob.type, b: blob };
  }

  private async decodeBlob(r: BlobRec, key: CryptoKey | null = this.dek): Promise<Blob> {
    if (r.ct && r.iv) {
      if (!key) throw new LockedError();
      return new Blob([await openBytes(key, { iv: r.iv, ct: r.ct })], { type: r.mime });
    }
    return r.b!;
  }

  private async decodeAll<T>(recs: Rec[]): Promise<T[]> {
    return Promise.all(recs.map((r) => this.decode<T>(r)));
  }

  /* ---------- Lettura ---------- */

  async loadDay(date: string): Promise<DayBundle | null> {
    const r = await this.db.get('days', date);
    return r ? this.decode<DayBundle>(r) : null;
  }

  async loadAll(): Promise<LoadedData> {
    const tx = this.db.transaction([...RECORD_STORES], 'readonly');
    const [days, events, photos, categories, places, countdowns, counters, calendars] = await Promise.all(
      RECORD_STORES.map((s) => tx.objectStore(s).getAll()),
    );
    await tx.done;
    return {
      days: await this.decodeAll<DayBundle>(days!),
      events: await this.decodeAll<CalEvent>(events!),
      photos: await this.decodeAll<Photo>(photos!),
      categories: await this.decodeAll<Category>(categories!),
      places: await this.decodeAll<Place>(places!),
      countdowns: await this.decodeAll<Countdown>(countdowns!),
      counters: await this.decodeAll<Counter>(counters!),
      calendars: await this.decodeAll<ExtCalendar>(calendars!),
    };
  }

  async photosOn(date: string): Promise<Photo[]> {
    return this.decodeAll<Photo>(await this.db.getAllFromIndex('photos', 'date', date));
  }

  async getBlob(key: string): Promise<Blob | null> {
    const r = await this.db.get('blobs', key);
    return r ? this.decodeBlob(r) : null;
  }

  async blobKeys(): Promise<string[]> {
    return this.db.getAllKeys('blobs');
  }

  /* ---------- Scrittura ---------- */

  async put<S extends StoreName>(store: S, v: EntityOf<S>) {
    const rec = await this.encode(store, v);
    await this.db.put(store, rec);
  }

  async putMany<S extends StoreName>(store: S, list: EntityOf<S>[]) {
    const recs = await Promise.all(list.map((v) => this.encode(store, v)));
    const tx = this.db.transaction(store, 'readwrite');
    for (const r of recs) void tx.store.put(r);
    await tx.done;
  }

  async delete(store: StoreName, key: string) {
    await this.db.delete(store, key);
  }

  /** Salva un giorno; se è vuoto (niente umore, meteo, luoghi, note) lo elimina. Le foto hanno uno store proprio, quindi non si perdono mai (bug A1). */
  async putDay(b: DayBundle) {
    if (isEmptyBundle(b)) await this.db.delete('days', b.date);
    else await this.put('days', b);
  }

  async putPhoto(meta: Photo, full: Blob, thumb: Blob | null) {
    const recs = [await this.encodeBlob(meta.blobKey, full)];
    if (thumb && meta.thumbKey !== meta.blobKey) recs.push(await this.encodeBlob(meta.thumbKey, thumb));
    const rec = await this.encode('photos', meta);
    const tx = this.db.transaction(['photos', 'blobs'], 'readwrite');
    void tx.objectStore('photos').put(rec);
    for (const r of recs) void tx.objectStore('blobs').put(r);
    await tx.done;
  }

  /** Elimina definitivamente metadati e file di una foto (dopo la scadenza dell'annullamento). */
  async deletePhoto(p: Photo) {
    const tx = this.db.transaction(['photos', 'blobs'], 'readwrite');
    void tx.objectStore('photos').delete(p.id);
    void tx.objectStore('blobs').delete(p.blobKey);
    void tx.objectStore('blobs').delete(p.thumbKey);
    await tx.done;
  }

  /** Blob senza metadati (orfani). */
  async orphanBlobs(): Promise<string[]> {
    const photos = await this.decodeAll<Photo>(await this.db.getAll('photos'));
    const used = new Set(photos.flatMap((p) => [p.blobKey, p.thumbKey]));
    return (await this.db.getAllKeys('blobs')).filter((k) => !used.has(k));
  }

  /* ---------- Impostazioni (sempre in chiaro: servono prima dello sblocco) ---------- */

  async getSettings(): Promise<Settings> {
    const r = await this.db.get('meta', 'settings');
    return withDefaults(r?.v as Settings | undefined);
  }
  async putSettings(s: Settings) {
    await this.db.put('meta', { k: 'settings', v: s });
  }
  async getMeta<T>(k: string): Promise<T | undefined> {
    return (await this.db.get('meta', k))?.v as T | undefined;
  }
  async putMeta(k: string, v: unknown) {
    await this.db.put('meta', { k, v });
  }

  /* ---------- Istantanee: esportazione, importazione, migrazione ---------- */

  async snapshot(app: string): Promise<Snapshot> {
    const all = await this.loadAll();
    return {
      format: 'diario-snapshot',
      schema: 5,
      exportedAt: Date.now(),
      app,
      days: all.days.map((b) => b.day).filter((d): d is Day => !!d),
      notes: all.days.flatMap((b) => b.notes),
      events: all.events,
      photos: all.photos,
      categories: all.categories,
      places: all.places,
      countdowns: all.countdowns,
      counters: all.counters,
      calendars: all.calendars,
      settings: await this.getSettings(),
    };
  }

  /**
   * Scrive un'istantanea in un'unica transazione su tutti gli store (migrazione e importazione).
   * La cifratura avviene prima di aprire la transazione; se qualcosa fallisce, non viene scritto nulla.
   * mode 'replace' svuota prima gli store; 'merge' aggiunge e sovrascrive per id.
   */
  async writeSnapshot(s: Snapshot, blobs: Map<string, Blob>, mode: 'replace' | 'merge', settings = true) {
    const notesByDay = new Map<string, Note[]>();
    for (const n of s.notes) {
      const l = notesByDay.get(n.date);
      if (l) l.push(n);
      else notesByDay.set(n.date, [n]);
    }
    const dates = new Set([...s.days.map((d) => d.date), ...notesByDay.keys()]);
    const dayMap = new Map(s.days.map((d) => [d.date, d]));
    let existing = new Map<string, DayBundle>();
    if (mode === 'merge') {
      const recs = await this.db.getAll('days');
      existing = new Map((await this.decodeAll<DayBundle>(recs)).map((b) => [b.date, b]));
    }
    const bundles: DayBundle[] = [...dates].map((date) => {
      const prev = existing.get(date);
      const incoming = notesByDay.get(date) ?? [];
      const notes = prev ? mergeById(prev.notes, incoming) : incoming;
      return { date, day: dayMap.get(date) ?? prev?.day ?? null, notes };
    });
    const enc = {
      days: await Promise.all(bundles.filter((b) => !isEmptyBundle(b)).map((b) => this.encode('days', b))),
      events: await Promise.all(s.events.map((v) => this.encode('events', v))),
      photos: await Promise.all(s.photos.map((v) => this.encode('photos', v))),
      categories: await Promise.all(s.categories.map((v) => this.encode('categories', v))),
      places: await Promise.all(s.places.map((v) => this.encode('places', v))),
      countdowns: await Promise.all(s.countdowns.map((v) => this.encode('countdowns', v))),
      counters: await Promise.all((s.counters ?? []).map((v) => this.encode('counters', v))),
      calendars: await Promise.all((s.calendars ?? []).map((v) => this.encode('calendars', v))),
    };
    const blobRecs = await Promise.all([...blobs].map(([k, b]) => this.encodeBlob(k, b)));
    const tx = this.db.transaction([...ALL_STORES], 'readwrite');
    if (mode === 'replace')
      for (const st of [...RECORD_STORES, 'blobs'] as const) void tx.objectStore(st).clear();
    for (const st of RECORD_STORES) for (const r of enc[st]) void tx.objectStore(st).put(r);
    for (const r of blobRecs) void tx.objectStore('blobs').put(r);
    if (settings && s.settings)
      void tx.objectStore('meta').put({ k: 'settings', v: withDefaults(s.settings) });
    await tx.done;
  }

  /** Reset completo (bug A2): tutti gli store, chiave di cifratura e impostazioni. */
  async wipeAll() {
    const tx = this.db.transaction([...ALL_STORES], 'readwrite');
    for (const s of ALL_STORES) void tx.objectStore(s).clear();
    await tx.done;
    this.envelope = null;
    this.dek = null;
  }

  async counts() {
    const out: Record<string, number> = {};
    for (const s of ALL_STORES) out[s] = await this.db.count(s);
    return out;
  }
}

export function isEmptyBundle(b: DayBundle): boolean {
  const d = b.day;
  const dayEmpty =
    !d ||
    (!d.mood &&
      !d.weather &&
      !(d.placeIds && d.placeIds.length) &&
      !d.song &&
      !Object.values(d.counters ?? {}).some((v) => v !== 0));
  return dayEmpty && !b.notes.some((n) => n.text.trim());
}

function mergeById<T extends { id: string; updatedAt: number }>(a: T[], b: T[]): T[] {
  const m = new Map(a.map((x) => [x.id, x]));
  for (const x of b) {
    const cur = m.get(x.id);
    if (!cur || x.updatedAt >= cur.updatedAt) m.set(x.id, x);
  }
  return [...m.values()];
}
