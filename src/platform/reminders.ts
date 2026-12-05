import { addDays, dateOf, fromInstant, timeOf, toInstant, todayISO } from '../model/dates';
import type { EventIndex } from '../model/recurrence';
import type { ISODate } from '../model/types';

/**
 * Pianificazione dei promemoria (bug 3, E5): considera le ricorrenze, gli impegni
 * di tutti i giorni (non solo oggi) e i promemoria multipli. Funzione pura e testata.
 * Su APK il risultato viene consegnato al sistema (notifiche locali programmate);
 * sul web lo controlla un timer finché la pagina è aperta.
 */

export interface PlannedNotification {
  /** Id intero stabile (richiesto da Android): stesso impegno + occorrenza + anticipo → stesso id. */
  id: number;
  at: number;
  /** Ora locale di consegna (senza fuso): al cambio di fuso/ora legale Android ricalcola `at` da qui. */
  local: string;
  title: string;
  body: string;
  eventId?: string;
  date: ISODate;
  kind: 'reminder' | 'memories';
}

export const HORIZON_DAYS = 60;
/** Android limita il numero di allarmi per app: teniamo un margine. */
export const MAX_SCHEDULED = 400;

export function stableId(s: string): number {
  // FNV-1a a 31 bit positivi
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return (h >>> 1) & 0x7fffffff;
}

export function planReminders(
  index: EventIndex,
  now: number,
  texts: { body: (time: string) => string; bodyDayBefore: (time: string) => string; fallbackTitle: string },
  horizonDays = HORIZON_DAYS,
): PlannedNotification[] {
  const from = todayISO(new Date(now));
  const to = addDays(from, horizonDays + 1); // +1: promemoria «il giorno prima» per impegni oltre l'orizzonte
  const out: PlannedNotification[] = [];
  for (const o of index.between(from, to)) {
    if (dateOf(o.start) < from) continue; // iniziato ieri: già passato
    const start = toInstant(o.start);
    for (const before of o.reminders) {
      const at = start - before * 60_000;
      if (at <= now || at > now + horizonDays * 86_400_000) continue;
      out.push({
        id: stableId(`${o.eventId}|${o.originalDate}|${before}`),
        at,
        local: fromInstant(at),
        title: o.title || texts.fallbackTitle,
        body: before >= 1440 ? texts.bodyDayBefore(timeOf(o.start)) : texts.body(timeOf(o.start)),
        eventId: o.eventId,
        date: dateOf(o.start),
        kind: 'reminder',
      });
    }
  }
  return out.sort((a, b) => a.at - b.at).slice(0, MAX_SCHEDULED);
}

/** Notifiche «Oggi nel tempo» (F3): una al giorno, solo nei giorni che hanno ricordi. */
export function planMemories(
  datesWithContent: Set<ISODate>,
  now: number,
  time: string,
  texts: { title: string; body: (n: number) => string },
  horizonDays = 30,
): PlannedNotification[] {
  const out: PlannedNotification[] = [];
  const from = todayISO(new Date(now));
  const [h, m] = time.split(':').map(Number);
  for (let i = 0; i <= horizonDays; i++) {
    const day = addDays(from, i);
    const y = Number(day.slice(0, 4));
    let n = 0;
    for (const d of datesWithContent) if (d.slice(5) === day.slice(5) && Number(d.slice(0, 4)) < y) n++;
    if (!n) continue;
    const at = toInstant(`${day}T${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`);
    if (at <= now) continue;
    out.push({
      id: stableId('mem|' + day),
      at,
      local: fromInstant(at),
      title: texts.title,
      body: texts.body(n),
      date: day,
      kind: 'memories',
    });
  }
  return out;
}
