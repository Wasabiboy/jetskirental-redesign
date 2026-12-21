import fs from 'node:fs';
import path from 'node:path';
import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';

function projectAssets(): Plugin {
  const assetsRoot = path.resolve('assets');

  return {
    name: 'project-assets',
    configureServer(server) {
      server.middlewares.use('/assets', (req, res, next) => {
        const urlPath = decodeURIComponent((req.url || '/').split('?')[0]);
        const filePath = path.normalize(path.join(assetsRoot, urlPath));
        if (!filePath.startsWith(assetsRoot) || !fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
          next();
          return;
        }
        res.setHeader('Cache-Control', 'public, max-age=86400');
        fs.createReadStream(filePath).pipe(res);
      });
    },
    closeBundle() {
      const dest = path.resolve('dist/client/assets');
      fs.mkdirSync(dest, { recursive: true });
      fs.cpSync(assetsRoot, dest, { recursive: true });
    },
  };
}

export default defineConfig({
  plugins: [react(), projectAssets()],
  publicDir: false,
  server: {
    port: 5173,
    proxy: {
      '/api': {
        target: 'http://localhost:3000',
        changeOrigin: true,
      },
    },
  },
  build: {
    outDir: 'dist/client',
    emptyOutDir: true,
  },
});
