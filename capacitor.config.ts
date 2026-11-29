import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'id.vireon.library',
  appName: 'VIREON Library',
  webDir: 'dist',
  android: {
    // Supabase is served over HTTPS; keep mixed content off.
    allowMixedContent: false,
  },
  plugins: {
    SplashScreen: {
      launchShowDuration: 900,
      backgroundColor: '#ffffff',
      showSpinner: false,
    },
  },
};

export default config;
