import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import icon from 'astro-icon';
import tailwindcss from '@tailwindcss/vite';

const SITE = 'https://henrike-pb.github.io';

export default defineConfig({
  site: SITE,
  output: 'static',
  trailingSlash: 'ignore',
  i18n: {
    defaultLocale: 'pt-BR',
    locales: ['pt-BR', 'en'],
    routing: { prefixDefaultLocale: false },
  },
  build: {
    inlineStylesheets: 'always',
  },
  compressHTML: true,
  vite: {
    plugins: [tailwindcss()],
    build: {
      // Never inline fonts as data: URIs: the CSP only allows font-src 'self'.
      assetsInlineLimit: (filePath) => (/\.(woff2?|ttf|otf)$/.test(filePath) ? false : undefined),
      sourcemap: false,
      cssCodeSplit: true,
      minify: 'esbuild',
    },
  },
  integrations: [
    sitemap({
      i18n: {
        defaultLocale: 'pt-BR',
        locales: { 'pt-BR': 'pt-BR', en: 'en' },
      },
    }),
    icon({
      include: {
        lucide: [
          'arrow-right',
          'arrow-up',
          'award',
          'camera',
          'check',
          'database',
          'external-link',
          'globe',
          'graduation-cap',
          'heart-handshake',
          'history',
          'layers',
          'lightbulb',
          'line-chart',
          'mail',
          'moon',
          'move-horizontal',
          'music',
          'paw-print',
          'scale',
          'send',
          'sun',
          'terminal',
          'users',
          'workflow',
        ],
        'simple-icons': [
          'amazonaws',
          'amazondynamodb',
          'amazonredshift',
          'apacheairflow',
          'apachespark',
          'css3',
          'databricks',
          'docker',
          'fastapi',
          'git',
          'github',
          'html5',
          'instagram',
          'javascript',
          'linkedin',
          'mysql',
          'php',
          'python',
          'salesforce',
        ],
      },
    }),
  ],
  image: {
    service: { entrypoint: 'astro/assets/services/sharp' },
  },
});
