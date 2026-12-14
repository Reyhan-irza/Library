import path from 'path';
import { fileURLToPath } from 'url';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig, type Plugin } from 'vite';

// Compatible with Node 18+ (import.meta.dirname requires Node 20.11+)
const __dirname = path.dirname(fileURLToPath(import.meta.url));

const isReplit = process.env.REPL_ID !== undefined;
const isProduction = process.env.NODE_ENV === 'production';

// PORT hanya dibutuhkan saat dev di Replit — Vercel tidak memerlukannya
const rawPort = process.env.PORT;
const port = rawPort ? Number(rawPort) : 5173;

// BASE_PATH: '/' untuk Vercel, path artifact untuk Replit dev
const basePath = process.env.BASE_PATH ?? '/';

/**
 * The landing page is a lazy chunk, so on a first visit the browser used to
 * download it only after the main bundle had run (a waterfall of ~1s on 4G).
 * This adds a tiny inline script to the built index.html: on "/" in a normal
 * browser, with nobody signed in, it starts fetching the landing chunks and
 * the hero illustrations right away, in parallel with the main bundle.
 */
function preloadLandingOnHome(): Plugin {
  return {
    name: 'vireon-preload-landing',
    apply: 'build',
    transformIndexHtml(html, ctx) {
      const bundle = ctx.bundle;
      if (!bundle) return html;
      const chunks = Object.values(bundle).filter((c) => c.type === 'chunk');
      const landing = chunks.find((c) => c.facadeModuleId?.replace(/\\/g, '/').endsWith('/src/pages/landing.tsx'));
      if (!landing) return html;
      const entryFiles = new Set(chunks.filter((c) => c.isEntry).flatMap((c) => [c.fileName, ...c.imports]));
      const files = new Set<string>();
      const css = new Set<string>();
      const walk = (fileName: string) => {
        if (files.has(fileName) || entryFiles.has(fileName)) return;
        const chunk = bundle[fileName];
        if (!chunk || chunk.type !== 'chunk') return;
        files.add(fileName);
        chunk.viteMetadata?.importedCss.forEach((f) => css.add(f));
        chunk.imports.forEach(walk);
      };
      walk(landing.fileName);
      const base = basePath.endsWith('/') ? basePath : `${basePath}/`;
      const js = [...files].map((f) => base + f);
      const styles = [...css].map((f) => base + f);
      const images = ['/illustrations/student-sitting.svg', '/illustrations/student-hijab-standing.svg'];
      const script = `(function(){try{
var w=window,l=w.location;if(l.pathname!=="/"||w.Capacitor)return;
for(var i=0;i<localStorage.length;i++){var k=localStorage.key(i);if(k&&/^sb-.*-auth-token$/.test(k))return;}
var h=document.head,a=function(rel,href,as){var e=document.createElement("link");e.rel=rel;e.href=href;if(as)e.as=as;h.appendChild(e);};
${JSON.stringify(js)}.forEach(function(f){a("modulepreload",f);});
${JSON.stringify(styles)}.forEach(function(f){a("preload",f,"style");});
${JSON.stringify(images)}.forEach(function(f){a("preload",f,"image");});
}catch(e){}})();`;
      return {
        html,
        tags: [{ tag: 'script', children: script, injectTo: 'head' }],
      };
    },
  };
}

export default defineConfig({
  base: basePath,
  plugins: [
    react(),
    tailwindcss(),
    preloadLandingOnHome(),
    // Plugin Replit: hanya di dev environment Replit
    ...(!isProduction && isReplit
      ? [
          (await import('@replit/vite-plugin-runtime-error-modal')).default(),
          await import('@replit/vite-plugin-cartographer').then((m) =>
            m.cartographer({
              root: path.resolve(__dirname),
            }),
          ),
          await import('@replit/vite-plugin-dev-banner').then((m) =>
            m.devBanner(),
          ),
        ]
      : []),
  ],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, 'src'),
    },
    dedupe: ['react', 'react-dom'],
  },
  root: path.resolve(__dirname),
  build: {
    // Vercel and Replit both serve the root dist directory.
    outDir: path.resolve(__dirname, 'dist'),
    emptyOutDir: true,
  },
  server: {
    port,
    strictPort: true,
    host: '0.0.0.0',
    allowedHosts: true,
    fs: {
      strict: true,
    },
  },
  preview: {
    port,
    host: '0.0.0.0',
    allowedHosts: true,
  },
});
