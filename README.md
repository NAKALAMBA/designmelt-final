# DesignMelt Final

Single-page marketing site for DesignMelt built with Vite, vanilla JavaScript, Motion, Lenis, and a Supabase-backed booking intake form.

## Commands

```bash
npm install
npm run dev
npm run build
```

## Booking form setup

1. In the Supabase SQL editor, run `supabase/booking_requests.sql`. It is safe to run again.
2. The live site takes its Supabase settings from the build step in
   `.github/workflows/deploy-pages.yml`. Change them there if the project changes.
3. For local work, put the same values in an untracked `.env` file; see `.env.example`.
4. To be told about new requests, add a Supabase database webhook on `INSERT` for the table that
   calls an email or automation service.

Use the anon/publishable key only. It is visible in the browser. Never use the `service_role` or
secret key.

`npm run build` fails if either variable is missing, so a broken form cannot be deployed. Set
`VITE_SUPABASE_TABLE` only if the table is not called `booking_requests`.
