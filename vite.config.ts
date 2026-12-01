import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import {defineConfig} from 'vite';

export default defineConfig(() => {
  return {
    plugins: [
      react(),
      tailwindcss(),
      // Copies src/assets into dist/ so root-relative URLs like
      // "/src/assets/images/..." (e.g. generate_image output) still resolve
      // in production builds. Do not remove.
      {
        name: 'copy-unbundled-src-assets',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distDir = path.resolve(import.meta.dirname, 'dist');
          const srcAssets = path.resolve(import.meta.dirname, 'src/assets');
          const distAssets = path.resolve(distDir, 'src/assets');
          if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distAssets, {recursive: true, force: true});
          }
        },
      },
    ],
    resolve: {
      alias: {
        '@': path.resolve(import.meta.dirname, '.'),
      },
    },
    build: {
      rolldownOptions: {
        output: {
          codeSplitting: {
            groups: [
              {
                name: 'react-vendor',
                test: /[\\/]node_modules[\\/](react|react-dom|react-router|react-router-dom|scheduler|zustand)[\\/]/,
                priority: 50,
              },
              {
                name: 'motion-vendor',
                test: /[\\/]node_modules[\\/](motion|framer-motion)[\\/]/,
                priority: 40,
              },
              {
                name: 'katex-vendor',
                test: /[\\/]node_modules[\\/]katex[\\/]/,
                priority: 30,
              },
              {
                name: 'markdown-vendor',
                test: /[\\/]node_modules[\\/](react-markdown|remark-.*|rehype-.*|unified|micromark.*|mdast.*|hast.*|unist.*|vfile.*|property-information|comma-separated-tokens|space-separated-tokens|decode-named-character-reference|character-entities.*|ccount|escape-string-regexp|markdown-table|zwitch|longest-streak|bail|trough|is-plain-obj|devlop|trim-lines|stringify-entities|html-url-attributes|style-to-js|style-to-object|inline-style-parser|estree-util-is-identifier-name)[\\/]/,
                priority: 20,
              },
              {
                name: 'prism-vendor',
                test: /[\\/]node_modules[\\/]prism-react-renderer[\\/]/,
                priority: 10,
              },
            ],
          },
        },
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
