import { resolve } from 'node:path';
import react from '@vitejs/plugin-react';
import { defineConfig, externalizeDepsPlugin } from 'electron-vite';

const r = (p: string) => resolve(__dirname, p);

export default defineConfig({
  main: {
    plugins: [externalizeDepsPlugin()],
    build: {
      rollupOptions: {
        input: { index: r('src/main/index.ts') },
      },
    },
  },
  preload: {
    plugins: [externalizeDepsPlugin()],
    build: {
      rollupOptions: {
        input: { index: r('src/preload/index.ts') },
      },
    },
  },
  renderer: {
    root: r('src/renderer'),
    plugins: [react()],
    resolve: {
      dedupe: ['react', 'react-dom'],
      alias: [
        {
          find: /^@l11\/tokens\/tokens\.css$/,
          replacement: r('../../packages/tokens/src/tokens.css'),
        },
        { find: /^@l11\/tokens$/, replacement: r('../../packages/tokens/src/index.ts') },
        { find: /^@l11\/ui$/, replacement: r('../../packages/ui/src/index.ts') },
        { find: /^@shared\/(.*)$/, replacement: r('src/shared/$1') },
        { find: /^@renderer\/(.*)$/, replacement: r('src/renderer/src/$1') },
      ],
    },
    build: {
      rollupOptions: {
        input: { index: r('src/renderer/index.html') },
      },
    },
    server: {
      port: 5173,
      strictPort: true,
    },
  },
});
