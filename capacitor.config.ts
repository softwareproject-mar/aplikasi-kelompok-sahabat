import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.kopdit.obormas',
  appName: 'Kelompok Sahabat Obor Mas',
  webDir: 'dist',
  /** Mengurangi blokir mixed content untuk asset http di beberapa perangkat fisik. */
  server: {
    androidScheme: 'http',
  },
  plugins: {
    CapacitorHttp: {
      enabled: false,
    },
  },
};

export default config;
