import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';

const frontendRoot = path.dirname(fileURLToPath(import.meta.url));

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    {
      name: 'copy-portal-images',
      apply: 'build',
      closeBundle() {
        const source = path.resolve(frontendRoot, 'src/assets');
        const destination = path.resolve(frontendRoot, '../target/generated-resources/static/src/assets');
        if (fs.existsSync(source)) {
          fs.cpSync(source, destination, { recursive: true, force: true });
        }
      },
    },
  ],
  build: {
    outDir: path.resolve(frontendRoot, '../target/generated-resources/static'),
    emptyOutDir: true,
  },
  server: {
    port: 5173,
    proxy: {
      '/api': 'http://localhost:9000',
      '/admin': 'http://localhost:9000',
      '/oauth2': 'http://localhost:9000',
      '/login': 'http://localhost:9000',
      '/logout': 'http://localhost:9000',
    },
  },
});
