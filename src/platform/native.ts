import { Capacitor, registerPlugin } from '@capacitor/core';

/**
 * Ponte verso il plugin Android locale `DiarioNative` (android/app/src/main/java/.../DiarioNativePlugin.java).
 * Raccoglie in un solo posto tutto ciò che serve davvero di nativo (DECISIONS D15).
 */
export interface DiarioNativePlugin {
  /** FLAG_SECURE: blocca screenshot e anteprima nelle recenti. */
  setSecure(o: { enabled: boolean }): Promise<void>;
  /** Testo condiviso verso l'app (G2) e azione di avvio (scorciatoie G3, widget G1). Si consuma una volta. */
  consumeLaunch(): Promise<{ sharedText?: string; action?: 'new-note' | 'new-event' | 'today' }>;
  /** Apre una schermata di sistema. */
  openSettings(o: {
    target: 'autostart' | 'battery' | 'notifications' | 'exactAlarm' | 'app';
  }): Promise<{ opened: boolean }>;
  /** Apre un link https fuori dall'app (browser o app del servizio). */
  openUrl(o: { url: string }): Promise<void>;
  deviceInfo(): Promise<{ manufacturer: string; sdk: number; xiaomi: boolean }>;
  /** Widget (punto 10): tutto ciò che serve ad app chiusa. Contratto in docs/WIDGET-CONTRACT.md. */
  syncWidgets(o: WidgetPayload): Promise<void>;
  /** Tocchi su − e + fatti dal widget: restituiti e tolti dalla coda. */
  consumeCounterDeltas(): Promise<{ deltas: { date: string; id: string; delta: number }[] }>;
  /** Colori dinamici Material You (Android 12+). */
  dynamicColors(): Promise<{ available: boolean; light?: string; dark?: string }>;
  /** Dettatura con il riconoscimento vocale di sistema (C4). */
  dictate(o: { language: string }): Promise<{ text: string }>;
  /** Cassaforte biometrica: chiave del diario protetta dal Keystore con autenticazione biometrica. */
  vaultStatus(): Promise<{ available: boolean; stored: boolean }>;
  vaultStore(o: { key: string; title: string; cancel: string }): Promise<void>;
  vaultLoad(o: { title: string; cancel: string }): Promise<{ key: string }>;
  vaultClear(): Promise<void>;
  addListener(
    event: 'launch',
    fn: (d: { sharedText?: string; action?: string }) => void,
  ): Promise<{ remove: () => Promise<void> }>;
}

/** Contratto dei widget, versione 2 (docs/WIDGET-CONTRACT.md). */
export interface WidgetPayload {
  texts: {
    agendaTitle: string;
    agendaEmpty: string;
    write: string;
    countersTitle: string;
    countersEmpty: string;
    locked: string;
    minus: string;
    plus: string;
    dateFormat: string;
    locale: string;
  };
  agenda: Record<string, string[]>;
  locked: boolean;
  counters: { id: string; name: string; unit: string; step: number }[];
  counterValues: Record<string, Record<string, number>>;
}

export const isNative = () => Capacitor.isNativePlatform();
export const platformName = () => Capacitor.getPlatform();

export const DiarioNative = registerPlugin<DiarioNativePlugin>('DiarioNative');

/** Apre un link https fuori dall'app: sull'APK con un intent, sul web in una nuova scheda senza referrer. */
export async function openExternal(url: string): Promise<void> {
  if (!url.startsWith('https://')) return;
  if (isNative()) await DiarioNative.openUrl({ url });
  else window.open(url, '_blank', 'noopener,noreferrer');
}
