import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import {defineConfig} from 'vite';

export default defineConfig(() => {
  const mainDir = path.resolve(__dirname, 'Main');
  return {
    plugins: [
      react(),
      tailwindcss(),
      {
        name: 'serve-main-hidden-assets',
        configureServer(server) {
          server.middlewares.use((req, res, next) => {
            const urlPath = (req.url || '/').split('?')[0];
            const assetMap: Record<string, { file: string; type: string }> = {
              '/': { file: '.index.html', type: 'text/html; charset=utf-8' },
              '/index.html': { file: '.index.html', type: 'text/html; charset=utf-8' },
              '/.index.html': { file: '.index.html', type: 'text/html; charset=utf-8' },
              '/style.css': { file: '.style.css', type: 'text/css; charset=utf-8' },
              '/.style.css': { file: '.style.css', type: 'text/css; charset=utf-8' },
              '/app.js': { file: '.app.js', type: 'application/javascript; charset=utf-8' },
              '/.app.js': { file: '.app.js', type: 'application/javascript; charset=utf-8' },
              '/viral_memes_2026.json': { file: '.viral_memes_2026.json', type: 'application/json; charset=utf-8' },
              '/.viral_memes_2026.json': { file: '.viral_memes_2026.json', type: 'application/json; charset=utf-8' },
            };
            const hit = assetMap[urlPath];
            if (!hit) {
              return next();
            }
            const fullPath = path.join(mainDir, hit.file);
            if (!fs.existsSync(fullPath)) {
              return next();
            }
            res.statusCode = 200;
            res.setHeader('Content-Type', hit.type);
            res.setHeader('Cache-Control', 'no-cache');
            res.end(fs.readFileSync(fullPath));
          });
        },
      },
      // Copies src/assets and Main hidden assets into dist/ so production builds resolve cleanly.
      {
        name: 'copy-unbundled-src-assets',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distDir = path.resolve(__dirname, 'dist');
          const srcAssets = path.resolve(__dirname, 'src/assets');
          const distAssets = path.resolve(distDir, 'src/assets');
          if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distAssets, {recursive: true, force: true});
          }
          const mainIndex = path.join(mainDir, '.index.html');
          if (fs.existsSync(distDir) && fs.existsSync(mainIndex)) {
            fs.copyFileSync(mainIndex, path.join(distDir, 'index.html'));
            fs.copyFileSync(mainIndex, path.join(distDir, '.index.html'));
          }
          for (const [hiddenName, publicName] of [
            ['.style.css', 'style.css'],
            ['.app.js', 'app.js'],
            ['.viral_memes_2026.json', 'viral_memes_2026.json'],
          ]) {
            const srcFile = path.join(mainDir, hiddenName);
            if (fs.existsSync(distDir) && fs.existsSync(srcFile)) {
              fs.copyFileSync(srcFile, path.join(distDir, hiddenName));
              fs.copyFileSync(srcFile, path.join(distDir, publicName));
            }
          }
        },
      },
    ],
    build: {
      rollupOptions: {
        input: path.join(mainDir, '.index.html'),
      },
    },
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
