import { describe, expect, it } from 'vitest';
import { EventIndex } from '../../src/model/recurrence';
import { planMemories, planReminders, stableId } from '../../src/platform/reminders';
import type { CalEvent } from '../../src/model/types';

const texts = {
  body: (t: string) => `Alle ${t}`,
  bodyDayBefore: (t: string) => `Domani alle ${t}`,
  fallbackTitle: 'Impegno',
};
const ev = (p: Partial<CalEvent>): CalEvent => ({
  id: 'e',
  title: 'Yoga',
  note: '',
  start: '2026-12-01T18:00',
  end: '2026-12-01T19:00',
  categoryId: null,
  reminders: [10],
  createdAt: 0,
  updatedAt: 0,
  ...p,
});
const at = (s: string) => new Date(s).getTime();

describe('promemoria (bug 3)', () => {
  it('include le ricorrenze e i giorni futuri, non solo gli impegni di oggi', () => {
    const idx = new EventIndex([ev({ rule: { freq: 'weekly', interval: 1 } })]);
    const now = at('2026-12-05T12:00');
    const p = planReminders(idx, now, texts);
    // martedì 1/12 settimanale: 8/12, 15/12, ... per 60 giorni → 9 occorrenze
    expect(p.length).toBe(9);
    expect(new Date(p[0]!.at).toString()).toContain('Dec 08 2026 17:50');
    expect(p[0]!.body).toBe('Alle 18:00');
  });
  it('promemoria multipli e «il giorno prima»', () => {
    const idx = new EventIndex([
      ev({ start: '2026-12-10T09:00', end: '2026-12-10T10:00', reminders: [10, 60, 1440] }),
    ]);
    const p = planReminders(idx, at('2026-12-05T12:00'), texts);
    expect(p.map((x) => x.body)).toEqual(['Domani alle 09:00', 'Alle 09:00', 'Alle 09:00']);
  });
  it('salta le eccezioni e i promemoria già passati', () => {
    const idx = new EventIndex([
      ev({
        start: '2026-12-05T12:05',
        end: '2026-12-05T13:00',
        rule: { freq: 'daily', interval: 1, until: '2026-12-07' },
        exceptions: { '2026-12-06': { skip: true } },
      }),
    ]);
    const p = planReminders(idx, at('2026-12-05T12:00'), texts);
    expect(p.map((x) => x.date)).toEqual(['2026-12-07']); // oggi 11:55 è passato, il 6 è saltato
  });
  it('id stabili per ricalcoli successivi', () => {
    expect(stableId('a|2026-12-05|10')).toBe(stableId('a|2026-12-05|10'));
    expect(stableId('a|2026-12-05|10')).not.toBe(stableId('a|2026-12-05|60'));
    expect(stableId('x')).toBeGreaterThanOrEqual(0);
  });
  it('ricordi solo nei giorni con date passate', () => {
    const p = planMemories(
      new Set(['2024-12-06', '2025-12-06', '2026-12-06', '2025-01-01']),
      at('2026-12-05T12:00'),
      '20:00',
      { title: 'T', body: (n) => `${n}` },
    );
    expect(p.find((x) => x.date === '2026-12-06')!.body).toBe('2');
    expect(p.find((x) => x.date === '2027-01-01')!.body).toBe('1');
  });
});
