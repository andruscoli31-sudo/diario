import type { SectionPrefs } from '../model/sections';
import { effect } from '@preact/signals';
import { t } from '../i18n';
import { dateOf, minutesOf, hhmm, todayISO } from '../model/dates';
import { newId } from '../model/ids';
import { PHOTO_QUALITY } from '../model/settings';
import type { ISODate, Photo, Snapshot } from '../model/types';
import { countSnapshot } from '../model/validate';
import { buildZip, encryptBackup, planMerge, type ParsedImport } from '../storage/backup';
import { migrateV4, type MigrationReport } from '../storage/migrations/v4';
import { DiarioNative, isNative } from '../platform/native';
import { notifier } from '../platform/notifications';
import { planCounters, planMemories, planReminders, planWriting } from '../platform/reminders';
import { activeCounters, counterValue } from '../model/counters';
import { isEmptyBundle } from '../storage/repo';
import type { Settings } from '../model/types';
import { processPhoto, makeThumb } from '../platform/image';
import { saveFile, stamp, writeDocument, listDocuments, deleteDocument } from '../platform/files';
import { toast } from '../ui/feedback';
import {
  addPhoto,
  allPhotos,
  contentDates,
  eventIndex,
  eventsRev,
  occurrencesOn,
  loadAllData,
  repo,
  resetMemory,
  settings,
  today,
  updateSettings,
  setNoteText,
  noteText,
  daySignal,
  counters,
} from './store';

declare const __APP_VERSION__: string;
export const APP_VERSION = typeof __APP_VERSION__ === 'string' ? __APP_VERSION__ : '5.0.0';

/* ================= Foto ================= */

export async function addPhotoFiles(date: ISODate, files: File[]) {
  const q = PHOTO_QUALITY[settings.peek().photoQuality];
  let ok = 0;
  for (const f of files) {
    try {
      const p = await processPhoto(f, q.maxSide, q.quality);
      const id = newId('p');
      const now = Date.now();
      const meta: Photo = {
        id,
        date,
        caption: '',
        width: p.width,
        height: p.height,
        mime: p.full.type,
        bytes: p.full.size,
        blobKey: id,
        thumbKey: id + '-t',
        createdAt: now,
        updatedAt: now,
      };
      await addPhoto(meta, p.full, p.thumb);
      ok++;
    } catch (e) {
      console.warn(e);
      toast(t().photos.failed, 'error');
    }
  }
  if (ok) toast(t().photos.added(ok));
}

/** Foto migrate dalla v4: crea le miniature mancanti in background. */
export async function ensureThumbnails() {
  for (const p of allPhotos()) {
    if (p.thumbKey !== p.blobKey) continue;
    try {
      const full = await repo.getBlob(p.blobKey);
      if (!full) continue;
      const { thumb, width, height } = await makeThumb(full);
      const next: Photo = {
        ...p,
        thumbKey: p.id + '-t',
        width,
        height,
        bytes: full.size,
        mime: full.type || 'image/jpeg',
      };
      await repo.putPhoto(next, full, thumb);
    } catch {
      /* riproverà al prossimo avvio */
    }
  }
}

/* ================= Promemoria ================= */

let schedTimer: ReturnType<typeof setTimeout> | undefined;
export function scheduleReminders(delay = 800) {
  clearTimeout(schedTimer);
  schedTimer = setTimeout(() => void rescheduleNow(), delay);
}

export async function rescheduleNow() {
  const s = settings.peek();
  const n = notifier();
  try {
    if ((await n.permission()) !== 'granted') {
      if (n.native) await n.replaceAll([]);
      return;
    }
    const tx = t();
    const list = s.remindersEnabled
      ? planReminders(eventIndex, Date.now(), {
          body: tx.notif.reminderBody,
          bodyDayBefore: tx.notif.reminderBodyDayBefore,
          fallbackTitle: tx.event.defaultTitle,
        })
      : [];
    const now = Date.now();
    if (s.memoriesNotification)
      list.push(
        ...planMemories(contentDates.peek(), now, s.memoriesNotificationTime, {
          title: tx.notif.memoriesTitle,
          body: tx.notif.memoriesBody,
        }),
      );
    const day = todayISO();
    if (s.writeReminder && s.writeReminderDays.length)
      list.push(
        ...planWriting(now, s.writeReminderTime, s.writeReminderDays, wroteOn(day), {
          title: tx.notif.writingTitle,
          body: tx.notif.writingBody,
        }),
      );
    const active = activeCounters(counters.peek());
    if (s.counterReminder && active.length) {
      const d = daySignal(day).peek()?.day;
      const updated = active.some((c) => counterValue(d, c.id) !== 0);
      list.push(
        ...planCounters(now, s.counterReminderTime, updated, {
          title: tx.notif.countersTitle,
          body: tx.notif.countersBody(active.map((c) => c.name).join(', ')),
        }),
      );
    }
    await n.replaceAll(list.sort((a, b) => a.at - b.at));
  } catch (e) {
    console.warn('Programmazione promemoria non riuscita', e);
  }
}

/** Oggi c'è qualcosa di scritto (i soli contatori non contano come «scritto»)? */
function wroteOn(date: ISODate): boolean {
  const b = daySignal(date).peek();
  if (!b) return false;
  const day = b.day ? { ...b.day } : b.day;
  if (day) delete day.counters;
  return !isEmptyBundle({ ...b, day });
}

/**
 * Il permesso si chiede alla prima funzione che ne ha bisogno (punto 5): una sola volta da sé;
 * dopo, solo dal pulsante nelle impostazioni.
 */
export async function ensureNotifications(patch: Partial<Settings> = {}): Promise<void> {
  const first = !settings.peek().notifAsked;
  await updateSettings({ ...patch, notifAsked: true });
  const n = notifier();
  if (first && (await n.permission()) === 'prompt') await n.request();
  void rescheduleNow();
}

/** Ricalcola all'apertura, al cambio di impegni, al ritorno in primo piano e al cambio di fuso/ora legale. */
export function installReminderWatchers() {
  effect(() => {
    void eventsRev.value;
    void settings.value.remindersEnabled;
    void settings.value.memoriesNotification;
    void settings.value.memoriesNotificationTime;
    void settings.value.writeReminder;
    void settings.value.writeReminderTime;
    void settings.value.writeReminderDays;
    void settings.value.counterReminder;
    void settings.value.counterReminderTime;
    void settings.value.locale;
    void counters.value;
    scheduleReminders();
  });
  // scrivere o segnare un contatore oggi toglie l'avviso di oggi: si ricalcola quando cambia il giorno corrente
  let lastKey = '';
  effect(() => {
    const s = settings.value;
    if (!s.writeReminder && !s.counterReminder) return;
    const d = today.value;
    const day = daySignal(d).value?.day;
    // solo quando cambia davvero la risposta («scritto?», «segnato?»), non a ogni tasto
    const key = `${d}|${wroteOn(d)}|${activeCounters(counters.value).some((c) => counterValue(day, c.id) !== 0)}`;
    if (key === lastKey) return;
    const first = !lastKey;
    lastKey = key;
    if (!first) scheduleReminders(1500);
  });
  let tz = Intl.DateTimeFormat().resolvedOptions().timeZone + new Date().getTimezoneOffset();
  const check = () => {
    const now = Intl.DateTimeFormat().resolvedOptions().timeZone + new Date().getTimezoneOffset();
    if (now !== tz) {
      tz = now;
      scheduleReminders(0);
    }
    const d = todayISO();
    if (d !== today.peek()) today.value = d;
  };
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') {
      check();
      scheduleReminders(200);
    }
  });
  setInterval(check, 60_000);
}

/* ================= Widget (G1) ================= */

export function installWidgetUpdater() {
  if (!isNative()) return;
  effect(() => {
    void eventsRev.value;
    const d = today.value;
    const tx = t();
    const lines = occurrencesOn(d).map((o) => {
      const startsToday = dateOf(o.start) === d;
      if (o.external?.allDay) return `${tx.extcal.allDay}  ${o.title}`;
      return `${startsToday ? hhmm(minutesOf(o.start)) : '…'}  ${o.title}`;
    });
    void DiarioNative.updateWidget({
      title: tx.today.agenda,
      lines: lines.slice(0, 6),
      empty: tx.today.agendaEmpty,
      write: tx.nav.write,
    }).catch(() => {});
  });
}

/* ================= Esportazione e backup ================= */

export async function exportZip(onProgress?: (d: number, t: number) => void, passphrase?: string) {
  const snap = await repo.snapshot('Diario ' + APP_VERSION);
  let bytes = await buildZip(snap, (k) => repo.getBlob(k), onProgress);
  let name = `diario-${stamp()}.zip`;
  if (passphrase) {
    bytes = await encryptBackup(bytes, passphrase);
    name = `diario-${stamp()}.diario`;
  }
  await saveFile(name, bytes, passphrase ? 'application/octet-stream' : 'application/zip');
}

/* Backup automatico (B6). Web: cartella scelta con File System Access; APK: Documenti/Diario. */
type DirHandle = FileSystemDirectoryHandle & {
  requestPermission?: (o: { mode: string }) => Promise<string>;
  queryPermission?: (o: { mode: string }) => Promise<string>;
};

export const canPickFolder = () => 'showDirectoryPicker' in window;

export async function chooseBackupFolder(): Promise<boolean> {
  try {
    const h = (await (
      window as unknown as { showDirectoryPicker: (o: object) => Promise<DirHandle> }
    ).showDirectoryPicker({ mode: 'readwrite', id: 'diario-backup' })) as DirHandle;
    await repo.putMeta('backupDir', h);
    return true;
  } catch {
    return false;
  }
}

export async function runBackup(manual = false): Promise<boolean> {
  try {
    const snap = await repo.snapshot('Diario ' + APP_VERSION + ' (backup automatico)');
    const bytes = await buildZip(snap, (k) => repo.getBlob(k));
    const name = `diario-backup-${stamp()}.zip`;
    if (isNative()) {
      await writeDocument(name, bytes);
      // tiene gli ultimi 5 backup
      const old = (await listDocuments()).filter((f) => f.startsWith('diario-backup-')).sort();
      for (const f of old.slice(0, Math.max(0, old.length - 5))) await deleteDocument(f);
    } else {
      const dir = await repo.getMeta<DirHandle>('backupDir');
      if (!dir) {
        if (manual) await saveFile(name, bytes, 'application/zip');
        else return false;
      } else {
        const perm = (await dir.queryPermission?.({ mode: 'readwrite' })) ?? 'granted';
        if (
          perm !== 'granted' &&
          (!manual || (await dir.requestPermission?.({ mode: 'readwrite' })) !== 'granted')
        )
          return false;
        const fh = await dir.getFileHandle(name, { create: true });
        const w = await fh.createWritable();
        await w.write(bytes as BlobPart);
        await w.close();
      }
    }
    const s = settings.peek();
    await updateSettings({ backup: { ...s.backup, lastAt: Date.now() } });
    return true;
  } catch (e) {
    console.warn('Backup non riuscito', e);
    return false;
  }
}

let remindedBackup = false;
export function installAutoBackup() {
  const tick = async () => {
    const b = settings.peek().backup;
    if (!b.enabled) return;
    if (b.lastAt && Date.now() - b.lastAt < b.everyDays * 86_400_000) return;
    const ok = await runBackup(false);
    // Web senza cartella scelta (o permesso scaduto): lo ricordiamo una volta per sessione.
    if (!ok && !remindedBackup) {
      remindedBackup = true;
      toast(t().data.backupDue, 'info', 8000);
    }
  };
  setTimeout(() => void tick(), 15_000);
  setInterval(() => void tick(), 3_600_000);
}

/* ================= Importazione (B2) ================= */

export async function previewImport(parsed: ParsedImport) {
  const existing = await repo.snapshot('');
  const keys = new Set(await repo.blobKeys());
  return planMerge(existing, parsed.snapshot, parsed.blobs, keys);
}

export async function applyImport(
  merged: Snapshot,
  blobs: Map<string, Blob>,
  newColors: string[] = [],
  sections: SectionPrefs | null = null,
) {
  if (newColors.length || sections) {
    const s = await repo.getSettings();
    const next = {
      ...s,
      customColors: [...s.customColors, ...newColors].slice(-24),
      ...(sections ? { sections } : {}),
      updatedAt: Date.now(),
    };
    await repo.putSettings(next);
    settings.value = next;
  }
  const needed = new Set(merged.photos.flatMap((p) => [p.blobKey, p.thumbKey]));
  const useBlobs = new Map([...blobs].filter(([k]) => needed.has(k)));
  await repo.writeSnapshot(merged, useBlobs, 'merge', false);
  resetMemory();
  await loadAllData();
  void ensureThumbnails();
}

/* ================= Dati della v4 sulla stessa origine ================= */

export interface V4Found {
  raw: string;
  days: number;
  photos: number;
  pref: string | null;
  conti: string | null;
}

export function detectLocalV4(): V4Found | null {
  try {
    const raw = localStorage.getItem('diario.v1');
    if (!raw) return null;
    const p = JSON.parse(raw) as { days?: Record<string, { ph?: string[] }> };
    const days = Object.keys(p.days ?? {}).length;
    const photos = Object.values(p.days ?? {}).reduce((a, d) => a + (d.ph?.length ?? 0), 0);
    return {
      raw,
      days,
      photos,
      pref: localStorage.getItem('diario.pref'),
      conti: localStorage.getItem('diario.conti'),
    };
  } catch {
    return null;
  }
}

function openV4PhotoDB(): Promise<IDBDatabase | null> {
  return new Promise((res) => {
    try {
      const r = indexedDB.open('diario-foto');
      r.onupgradeneeded = () => {
        // il database non esisteva: non crearlo
        r.transaction?.abort();
        res(null);
      };
      r.onsuccess = () => res(r.result.objectStoreNames.contains('f') ? r.result : null);
      r.onerror = () => res(null);
    } catch {
      res(null);
    }
  });
}

async function readV4Photo(db: IDBDatabase, id: string): Promise<Blob | null> {
  return new Promise((res) => {
    const q = db.transaction('f').objectStore('f').get(id);
    q.onsuccess = () => res((q.result as Blob) ?? null);
    q.onerror = () => res(null);
  });
}

/**
 * Migra i dati della v4 trovati sulla stessa origine, in un'unica transazione.
 * Non modifica né cancella i dati originali.
 */
export async function migrateLocalV4(
  found: V4Found,
): Promise<{ report: MigrationReport; missingPhotos: number }> {
  const input = {
    format: 'diario-v4-export',
    'diario.v1': found.raw,
    'diario.pref': found.pref,
    'diario.conti': found.conti,
    photos: {},
  };
  const { snapshot, report } = migrateV4(input);
  const blobs = new Map<string, Blob>();
  const db = await openV4PhotoDB();
  let missing = 0;
  for (const p of snapshot.photos) {
    const b = db ? await readV4Photo(db, p.blobKey) : null;
    if (b) blobs.set(p.blobKey, b);
    else missing++;
  }
  db?.close();
  const existing = await repo.snapshot('');
  const isEmpty = countSnapshot(existing).days === 0 && existing.events.length === 0;
  if (isEmpty) await repo.writeSnapshot(snapshot, blobs, 'replace');
  else {
    const plan = planMerge(existing, snapshot, blobs, new Set(await repo.blobKeys()));
    await repo.writeSnapshot(plan.merged, blobs, 'merge', false);
  }
  await repo.putMeta('v4migratedAt', Date.now());
  resetMemory();
  await loadAllData();
  void ensureThumbnails();
  return { report, missingPhotos: missing };
}

/** Cancella i dati della v4 (solo dopo conferma esplicita dell'utente). */
export async function deleteLocalV4() {
  localStorage.removeItem('diario.v1');
  localStorage.removeItem('diario.pref');
  localStorage.removeItem('diario.conti');
  await new Promise<void>((res) => {
    const r = indexedDB.deleteDatabase('diario-foto');
    r.onsuccess = r.onerror = r.onblocked = () => res();
  });
}

/* ================= Reset (A2) ================= */

export async function wipeEverything() {
  await repo.wipeAll();
  if (isNative()) {
    await DiarioNative.vaultClear().catch(() => {});
    await notifier()
      .replaceAll([])
      .catch(() => {});
  }
  resetMemory();
  settings.value = await repo.getSettings();
}

/* ================= Condivisione verso l'app (G2) ================= */

export function appendSharedText(text: string) {
  const d = today.peek();
  const cur = noteText(daySignal(d).peek(), 'free');
  setNoteText(d, 'free', cur ? cur.replace(/\s*$/, '') + '\n\n' + text : text);
  toast(t().share.received);
}

/* ================= Archiviazione persistente (B9) ================= */

export async function persistenceStatus(): Promise<'on' | 'off' | 'unsupported'> {
  if (isNative()) return 'on';
  if (!navigator.storage?.persisted) return 'unsupported';
  return (await navigator.storage.persisted()) ? 'on' : 'off';
}
export async function requestPersistence(): Promise<boolean> {
  try {
    return await navigator.storage.persist();
  } catch {
    return false;
  }
}
