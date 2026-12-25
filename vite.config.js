import { defineConfig, loadEnv } from 'vite';

const REQUIRED = ['VITE_SUPABASE_URL', 'VITE_SUPABASE_ANON_KEY'];

export default defineConfig(({ command, mode }) => {
  // Without these the booking form cannot send, so never ship a build that lacks them.
  if (command === 'build') {
    const env = loadEnv(mode, process.cwd(), 'VITE_');
    const missing = REQUIRED.filter((name) => !env[name]?.trim());
    if (missing.length) {
      throw new Error(`Missing build variables: ${missing.join(', ')}. See "Booking form setup" in README.md.`);
    }
  }

  return { base: './' };
});
