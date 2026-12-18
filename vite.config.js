import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// GitHub Pages serves the app beneath /Prynce/.
// Capacitor loads the packaged app from the local WebView root, so Android
// must use relative asset URLs instead of the GitHub Pages subpath.
const isAndroidBuild = process.env.ACTIVE_ANDROID_BUILD === 'true';

export default defineConfig({
  plugins: [react()],
  base: isAndroidBuild ? './' : '/Prynce/'
});
