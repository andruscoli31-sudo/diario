import { t } from '../i18n';
import { isNative, DiarioNative } from './native';
import type { PlannedNotification } from './reminders';

/**
 * Notifiche: implementazione nativa (programmate dal sistema, funzionano ad app chiusa)
 * e web (timer finché la pagina è aperta, limite dichiarato all'utente).
 */

export type Permission = 'granted' | 'denied' | 'prompt' | 'unsupported';

export interface Notifier {
  permission(): Promise<Permission>;
  request(): Promise<Permission>;
  /** Sostituisce tutte le notifiche programmate con queste. */
  replaceAll(list: PlannedNotification[]): Promise<void>;
  exactAlarms(): Promise<'granted' | 'denied' | 'na'>;
  openExactAlarmSettings(): Promise<void>;
  openNotificationSettings(): Promise<void>;
  readonly native: boolean;
}

/* ---------------- Web ---------------- */

class WebNotifier implements Notifier {
  readonly native = false;
  private list: PlannedNotification[] = [];
  private fired = new Set<number>();
  private timer: ReturnType<typeof setInterval> | null = null;

  async permission(): Promise<Permission> {
    if (!('Notification' in window)) return 'unsupported';
    return Notification.permission === 'default' ? 'prompt' : (Notification.permission as Permission);
  }
  async request(): Promise<Permission> {
    if (!('Notification' in window)) return 'unsupported';
    const p = await Notification.requestPermission();
    return p === 'default' ? 'prompt' : (p as Permission);
  }
  async replaceAll(list: PlannedNotification[]) {
    this.list = list;
    if (!this.timer) this.timer = setInterval(() => this.tick(), 20_000);
    this.tick();
  }
  private tick() {
    if (!('Notification' in window) || Notification.permission !== 'granted') return;
    const now = Date.now();
    for (const n of this.list) {
      // finestra di 2 minuti: se la pagina era sospesa più a lungo, il promemoria è considerato perso
      if (n.at <= now && now - n.at < 120_000 && !this.fired.has(n.id)) {
        this.fired.add(n.id);
        void show(n.title, n.body, n.id);
      }
    }
  }
  async exactAlarms() {
    return 'na' as const;
  }
  async openExactAlarmSettings() {}
  async openNotificationSettings() {}
}

async function show(title: string, body: string, tag: number) {
  try {
    const reg = await navigator.serviceWorker?.getRegistration();
    if (reg)
      await reg.showNotification(title, {
        body,
        tag: String(tag),
        icon: './icons/icon-192.png',
        badge: './icons/badge-96.png',
      });
    else new Notification(title, { body, tag: String(tag) });
  } catch {
    /* notifiche non disponibili */
  }
}

/* ---------------- Android ---------------- */

const CHANNEL = 'promemoria';

class NativeNotifier implements Notifier {
  readonly native = true;
  private ln = import('@capacitor/local-notifications').then((m) => m.LocalNotifications);
  private channelReady = false;

  async permission(): Promise<Permission> {
    const s = await (await this.ln).checkPermissions();
    return s.display === 'granted' ? 'granted' : s.display === 'denied' ? 'denied' : 'prompt';
  }
  async request(): Promise<Permission> {
    const s = await (await this.ln).requestPermissions();
    return s.display === 'granted' ? 'granted' : s.display === 'denied' ? 'denied' : 'prompt';
  }
  async replaceAll(list: PlannedNotification[]) {
    const ln = await this.ln;
    if (!this.channelReady) {
      await ln.createChannel({
        id: CHANNEL,
        name: t().notif.channelName,
        description: t().notif.channelDescription,
        importance: 4,
        visibility: 0,
      });
      this.channelReady = true;
    }
    const pending = await ln.getPending();
    const keep = new Set(list.map((n) => n.id));
    const cancel = pending.notifications.filter((n) => !keep.has(n.id)).map((n) => ({ id: n.id }));
    if (cancel.length) await ln.cancel({ notifications: cancel });
    if (!list.length) return;
    // Se il permesso per gli allarmi precisi manca, Android consegna comunque in modo inesatto (alternativa dichiarata).
    await ln.schedule({
      notifications: list.map((n) => ({
        id: n.id,
        title: n.title,
        body: n.body,
        channelId: CHANNEL,
        smallIcon: 'ic_stat_diario',
        schedule: { at: new Date(n.at), allowWhileIdle: true },
        extra: { date: n.date, eventId: n.eventId ?? null, kind: n.kind, local: n.local },
      })),
    });
  }
  async exactAlarms() {
    try {
      const s = await (await this.ln).checkExactNotificationSetting();
      return s.exact_alarm === 'granted' ? ('granted' as const) : ('denied' as const);
    } catch {
      return 'na' as const;
    }
  }
  async openExactAlarmSettings() {
    try {
      await (await this.ln).changeExactNotificationSetting();
    } catch {
      await DiarioNative.openSettings({ target: 'exactAlarm' });
    }
  }
  async openNotificationSettings() {
    await DiarioNative.openSettings({ target: 'notifications' });
  }
}

let instance: Notifier | null = null;
export function notifier(): Notifier {
  return (instance ??= isNative() ? new NativeNotifier() : new WebNotifier());
}

/** Al tocco di una notifica: apre il giorno. */
export async function onNotificationTap(fn: (date: string) => void) {
  if (!isNative()) return;
  const { LocalNotifications } = await import('@capacitor/local-notifications');
  await LocalNotifications.addListener('localNotificationActionPerformed', (a) => {
    const d = (a.notification.extra as { date?: string } | undefined)?.date;
    if (d) fn(d);
  });
}
