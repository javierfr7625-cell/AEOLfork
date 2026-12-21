import type { CapacitorConfig } from '@capacitor/cli';

// Configuración de la app de Android (Capacitor).
// Usa la misma web de la carpeta dist/ que la app de Windows.
const config: CapacitorConfig = {
  appId: 'com.aeolfork.permisob',
  appName: 'AEOLfork',
  webDir: 'dist',
  backgroundColor: '#f5f5f7',
  android: {
    // Sin internet: la app no carga nada de fuera
    allowMixedContent: false,
  },
  plugins: {
    SystemBars: {
      insetsHandling: 'native',
      initialViewportFitValueHint: 'cover',
    },
  },
};

export default config;
