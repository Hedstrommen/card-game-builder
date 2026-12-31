import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { APPLICATION_BASE_PATH } from './src/config';

export default defineConfig({
  base: APPLICATION_BASE_PATH,
  plugins: [react()],
  server: {
    host: '127.0.0.1',
  },
  preview: {
    host: '127.0.0.1',
  },
});
