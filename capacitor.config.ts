import type { CapacitorConfig } from '@capacitor/cli'

const config: CapacitorConfig = {
  appId: 'ee.forgr.mondayquest',
  appName: 'Monday Quest',
  webDir: 'dist',
  backgroundColor: '#f6f4ef',
  ios: {
    contentInset: 'never',
    // Long-press on a link opens the app's screen, not a Safari preview.
    allowsLinkPreview: false,
    backgroundColor: '#f6f4ef',
  },
  android: {
    backgroundColor: '#f6f4ef',
  },
  plugins: {
    CameraPreview: {
      iosCallKit: false,
    },
    SplashScreen: {
      launchAutoHide: false,
      backgroundColor: '#f6f4ef',
      showSpinner: false,
      // Capacitor 9 changed the Android default to 0; keep the 200 ms fade the app shipped with.
      launchFadeOutDuration: 200,
    },
    SystemBars: {
      // Capacitor 9 defaults to 'native' on Android; keep the Capacitor 8 behavior (web view
      // edge to edge, safe areas handled in CSS by src/styles/main.css).
      insetsHandling: 'css',
    },
    CapacitorUpdater: {
      autoUpdate: true,
      appReadyTimeout: 10000,
      responseTimeout: 20,
    },
    StatusBar: {
      style: 'LIGHT',
      overlaysWebView: true,
    },
  },
}

export default config
