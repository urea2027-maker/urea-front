import type { CapacitorConfig } from '@capacitor/cli';

// Native shell for Android / iOS. The web build in `dist` is bundled inside the app.
// Add the platforms once, when the team is ready to ship to the stores:
//   npm i @capacitor/android @capacitor/ios && npx cap add android && npx cap add ios
const config: CapacitorConfig = {
  appId: 'com.urea.app',
  appName: 'Urea',
  webDir: 'dist',
};

export default config;
