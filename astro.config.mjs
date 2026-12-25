import { readdir, readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'astro/config';
import { UNCONFIRMED } from './src/lib/site.js';

// Stops the GitHub build, and so the deploy, until the site is fit to publish.
const launchCheck = {
  name: 'launch-check',
  hooks: {
    'astro:build:done': async ({ dir, logger }) => {
      const problems = UNCONFIRMED.length ? [`not confirmed in src/lib/site.js: ${UNCONFIRMED.join(', ')}`] : [];
      const root = fileURLToPath(dir);
      for (const file of await readdir(root, { recursive: true })) {
        if (!file.endsWith('.html')) continue;
        const count = (await readFile(root + file, 'utf8')).split('data-placeholder').length - 1;
        if (count) problems.push(`${count} placeholders in ${file}`);
      }
      if (!problems.length) return;
      const message = `Not ready to launch: ${problems.join('; ')}`;
      if (process.env.GITHUB_ACTIONS) throw new Error(message);
      logger.warn(message);
    }
  }
};

export default defineConfig({
  site: 'https://designmelt.in',
  devToolbar: { enabled: false },
  integrations: [launchCheck]
});
