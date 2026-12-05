import type { CapacitorConfig } from '@capacitor/cli';

/** Configurazione dell'app Android (stesso codice della PWA, cartella dist/web). */
const config: CapacitorConfig = {
  appId: 'app.diario.personale',
  appName: 'Diario',
  webDir: 'dist/web',
  android: {
    allowMixedContent: false,
    captureInput: true,
    webContentsDebuggingEnabled: false,
  },
  plugins: {
    SplashScreen: {
      launchAutoHide: false,
      backgroundColor: '#F7F2E9',
      androidScaleType: 'CENTER_CROP',
      showSpinner: false,
    },
    LocalNotifications: { smallIcon: 'ic_stat_diario', iconColor: '#B04832' },
  },
};

export default config;
