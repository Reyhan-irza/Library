# Vireon Library

Vireon is a modern library management application for public catalog browsing,
member accounts, borrowing requests, and librarian administration.

## Quick start

```bash
pnpm install
pnpm run dev
```

The production build can be checked with:

```bash
pnpm run typecheck
pnpm run build
```

## Project structure

- `src/` — React application, pages, components, hooks, and Supabase client code
- `public/` — static branding, Open Graph assets, and robots.txt
- `supabase/` — database schema and migrations
- `tests/` — focused application tests
- `vercel.json` — Vercel build and SPA rewrite configuration

The app is a single-root Vite project. Vercel runs `pnpm run build` and serves
the generated `dist/` directory.

## Android app

The Android app is the same React build wrapped with [Capacitor](https://capacitorjs.com/)
(`capacitor.config.ts`, native project in `android/`).

```bash
pnpm run android:sync   # build web bundle + copy into android/
pnpm run android:apk    # debug APK → android/app/build/outputs/apk/debug/
pnpm run android:open   # open in Android Studio
```

Requirements: JDK 21 and the Android SDK (`ANDROID_HOME`). The Supabase
variables from `.env` are baked in at build time, so set them before building.

### CI builds and releases

`.github/workflows/android.yml` builds the APK on every push and uploads it as a
workflow artifact. Publishing a GitHub Release with a new `v*` tag attaches a
single installable `vireon-library.apk` to it; the `/download` page always
links to the newest one.

The app is distributed directly (not through Play Store). Builds are signed
with the committed `android/app/vireon-debug.keystore`, so every release has
the same signature and installed copies update in place.

Repository secrets: `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`.
