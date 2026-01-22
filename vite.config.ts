import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react()],
  define: {
    // Polyfill 'global' which is often required by ExcelJS and other node-centric libs
    global: 'window',
  },
});