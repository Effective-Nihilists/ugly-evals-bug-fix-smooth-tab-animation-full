import react from '@vitejs/plugin-react';
import path from 'path';
import { defineConfig } from 'vite';
import { dataSourcePlugin } from 'ugly-app/vite';

const stubs = path.resolve(__dirname, 'client/compat/monolith-stubs.ts');

export default defineConfig({
  plugins: [dataSourcePlugin(), react()],
  root: 'client',
  base: process.env.VITE_CDN_BASE || '/',
  build: {
    outDir: '../dist/client',
    emptyOutDir: true,
  },
  resolve: {
    alias: [
      // Redirect all monolith `client/common/*`, `client/frontend/*`,
      // `client/assets/*`, and `shared/*` imports to the stub file.
      //
      // IMPORTANT: the regex must match the *entire* import path, not
      // just the prefix. Vite resolves a regex alias via
      // `path.replace(find, replacement)` — when `find` matches only
      // the prefix, the trailing sub-path (e.g. `components/MainPage`)
      // gets concatenated to the replacement, producing a garbled id
      // like `…monolith-stubs.ts?commoncomponents/MainPage` which
      // Vite's builtin transform can't language-detect. Using `.*`
      // after the prefix makes `.replace` consume the whole string
      // and emit exactly the stub path with a clean `?<tag>` query.
      { find: /^client\/common\/.*$/, replacement: stubs + '?common' },
      { find: /^client\/frontend\/.*$/, replacement: stubs + '?frontend' },
      { find: /^client\/assets\/.*$/, replacement: stubs + '?assets' },
      // `shared/bahai/*` is a real local dir — ordering matters; it
      // must be listed BEFORE the catch-all `shared/*` so those imports
      // resolve to disk instead of the stub. The trailing `/` on the
      // replacement preserves the sub-path since the local dir tree
      // mirrors the import shape.
      { find: /^shared\/bahai\//, replacement: path.resolve(__dirname, 'shared/bahai') + '/' },
      { find: /^shared\/.*$/, replacement: stubs + '?shared' },
    ],
  },
});
