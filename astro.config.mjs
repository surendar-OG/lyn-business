import { defineConfig } from 'astro/config';
import react from '@astrojs/react';
import sitemap from '@astrojs/sitemap';
import tailwindcss from '@tailwindcss/vite';
import { SHOW_DIGITAL_HR } from './src/content/site';

export default defineConfig({
  site: 'https://www.lynbusiness.com',
  output: 'static',
  redirects: {
    '/about_us': '/about/',
    '/recruitment_services': '/recruitment-services/',
    '/digital_marketing': '/digital-marketing/',
    '/hr_placement': '/hr-placement/',
    '/current_opening': '/current-openings/',
    '/site_map': '/sitemap-index.xml',
    '/post_your_job': '/contact/#enquiry',
    '/post_your_resume': '/contact/#enquiry',
  },
  integrations: [
    react(),
    sitemap({
      filter: (page) =>
        !page.includes('/404') &&
        (SHOW_DIGITAL_HR || !/(digital-marketing|hr-placement)/.test(page)),
    }),
  ],
  vite: { plugins: [tailwindcss()] },
});
