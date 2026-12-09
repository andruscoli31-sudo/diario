import { openDB, type DBSchema, type IDBPDatabase } from 'idb';
import type { KeyEnvelope } from './crypto';

/**
 * Schema IndexedDB della v5 (B5). Ogni record è «in chiaro» (`d`) oppure cifrato (`iv` + `ct`).
 * Le chiavi (data, id) restano in chiaro per poter leggere per giorno senza decifrare tutto.
 * Un database parzialmente convertito si legge comunque: ogni record dice da sé come è salvato.
 */

export const DB_NAME = 'diario5';
export const DB_VERSION = 2;

export interface Rec<T = unknown> {
  k: string;
  /** Solo nello store photos: data per l'indice. */
  date?: string;
  d?: T;
  iv?: Uint8Array;
  ct?: ArrayBuffer;
}

export interface BlobRec {
  k: string;
  mime: string;
  b?: Blob;
  iv?: Uint8Array;
  ct?: ArrayBuffer;
}

export interface MetaRec {
  k: string;
  v: unknown;
}

export interface DiarioDB extends DBSchema {
  days: { key: string; value: Rec };
  events: { key: string; value: Rec };
  photos: { key: string; value: Rec; indexes: { date: string } };
  blobs: { key: string; value: BlobRec };
  categories: { key: string; value: Rec };
  places: { key: string; value: Rec };
  countdowns: { key: string; value: Rec };
  counters: { key: string; value: Rec };
  calendars: { key: string; value: Rec };
  meta: { key: string; value: MetaRec };
}

export type StoreName =
  | 'days'
  | 'events'
  | 'photos'
  | 'categories'
  | 'places'
  | 'countdowns'
  | 'counters'
  | 'calendars';
export const RECORD_STORES: StoreName[] = [
  'days',
  'events',
  'photos',
  'categories',
  'places',
  'countdowns',
  'counters',
  'calendars',
];
export const ALL_STORES = [...RECORD_STORES, 'blobs', 'meta'] as const;

export async function openDiarioDB(name = DB_NAME): Promise<IDBPDatabase<DiarioDB>> {
  return openDB<DiarioDB>(name, DB_VERSION, {
    upgrade(db, oldVersion) {
      // Le versioni successive aggiungono qui i loro passi: if (oldVersion < 2) { ... }
      if (oldVersion < 1) {
        db.createObjectStore('days', { keyPath: 'k' });
        db.createObjectStore('events', { keyPath: 'k' });
        const ph = db.createObjectStore('photos', { keyPath: 'k' });
        ph.createIndex('date', 'date');
        db.createObjectStore('blobs', { keyPath: 'k' });
        db.createObjectStore('categories', { keyPath: 'k' });
        db.createObjectStore('places', { keyPath: 'k' });
        db.createObjectStore('countdowns', { keyPath: 'k' });
        db.createObjectStore('meta', { keyPath: 'k' });
      }
      if (oldVersion < 2) {
        // seconda mandata: contatori del diario e calendari esterni (solo nuovi store, nessun dato toccato)
        db.createObjectStore('counters', { keyPath: 'k' });
        db.createObjectStore('calendars', { keyPath: 'k' });
      }
    },
    blocked() {
      console.warn('Database bloccato da un’altra scheda aperta');
    },
  });
}

export type { KeyEnvelope };
