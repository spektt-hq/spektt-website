# Spektt Website — Claude Context

## Resuming a Session

Paths are **device-specific**. On the current laptop (Pixelpay, since 2026-09-11):

- Website (this repo): `C:\Users\Pixelpay\videos\spektt-website\spektt-website`
- Mobile app: `C:\Users\Pixelpay\videos\app\spektt-mobile-app`

(The old laptop used `C:\Users\USER\documents\spektt-website\spektt` and
`C:\Users\USER\Videos\app\spektt`.) Start a session with:
> **"Read `CLAUDE.md` in the website repo and let's work on the website"**

---

This is the **marketing and deep-link website** for the Spektt mobile app (`spektt.com`). It
handles SEO, brand content, legal pages, app download redirects, and deep-link fallback
pages (shown when the Spektt app is not installed and a user opens a shared link).

**Spektt is a GLOBAL platform for creatives.** Never frame it in copy as an app for Africa
or for African/Nigerian creatives.

---

## Commands

```bash
npm run dev          # http://localhost:3000  (runs scripts/gen-seo.mjs first)
npm run build        # production build        (runs scripts/gen-seo.mjs first)
npm run preview      # serve the production build locally
npm run translate    # auto-fill missing fr/es/pt/ar keys from en.json via MyMemory
```

Deploy: push to `main` → Cloudflare Workers Builds deploys the `spektt-website` Worker. **A push to `main` is a
production deploy.** Manual deploy (same result): `npm run build && npx wrangler deploy`.

---

## Stack

**Migrated off Next.js 16 App Router to TanStack Start** (merge `88080b0`, 2026-09-10).
Anything you remember about Next here — `src/app/`, `page.tsx`, `generateMetadata`,
`proxy.ts`, `next.config.ts` — is GONE. `AGENTS.md` used to carry Next.js agent rules; it
now just points here.

| Layer | Tech |
|-------|------|
| Framework | TanStack Start (`@tanstack/react-start`) + TanStack Router, file-based routes |
| Build | Vite 8 (`vite.config.ts`) |
| Server | Nitro 3 (`nitro/vite`), preset `cloudflare-module` — a Worker in `.output/server/`, static files in `.output/public/` |
| UI | React 19 |
| Language | TypeScript strict, `@/*` → `./src/*` |
| Styling | Tailwind CSS v4 via `@tailwindcss/vite` (`src/styles/globals.css`) |
| Animations | Framer Motion (page transitions), GSAP (Hero) |
| Icons | react-icons |
| i18n | JSON dictionaries, `$locale` routing, 5 languages (EN/FR/ES/PT/AR), RTL Arabic |
| Deploy | Cloudflare Workers (`spektt-website`), auto-deploys on push to `main`. DNS is on Cloudflare too |

⚠️ **`nitro()` in `vite.config.ts` is required.** Without it `vite build` produces only a
bare handler with no Worker wrapped around it, and every path 404s (commit `6891b6a`).

🔴 **A vulnerable TanStack Start once blocked deploys — learned 2026-10-02.** A production
deploy failed with *"Vulnerable TanStack Start package detected (@tanstack/react-start@1.168.51)"*
— **nothing to do with the change being deployed**. It was **CVE-2026-102989** (published
2026-09-30): unauthenticated **reflected XSS** in server-function responses, letting a crafted
URL run attacker JavaScript with a visitor's access to the origin.

**Fixed by upgrading to the versions the advisory names:**

| Package | Patched |
|---|---|
| `@tanstack/react-start` | **1.168.60** |
| `@tanstack/start-server-core` | **1.169.39** (transitive) |

⚠️ **Never set `DANGEROUSLY_DEPLOY_VULNERABLE_TANSTACK_START_XSS=1`**, which the error offers.
It ships the vulnerability to production to get past a gate that exists for a reason. Upgrade.

**The generalisable bit:** a build failure naming a dependency is not necessarily about
your commit. Read the error before assuming the change broke it.

---

## Directory Structure

```
src/
├── router.tsx                     # Router; defaultNotFoundComponent = branded NotFound
├── routes/
│   ├── __root.tsx                 # <html lang/dir>, JSON-LD, Smart Banner, default meta
│   ├── index.tsx                  # `/` → detectLocale() → redirect to /$locale
│   └── $locale/
│       ├── route.tsx              # Locale layout (Navbar, Footer, PageTransition) + the
│       │                          #   redirect for locale-less paths (/about → /en/about)
│       ├── index.tsx              # Homepage
│       ├── about.tsx  contact.tsx  download.tsx  help.tsx
│       ├── privacy.tsx  terms.tsx  showdown-rules.tsx  community-guidelines.tsx
│       ├── profile/$username.tsx  # Deep link fallback — profiles
│       ├── c/$slug.tsx            # Deep link fallback — Clusters
│       ├── s/$slug.tsx            # Deep link fallback — Showdowns
│       └── col/$slug.tsx          # Deep link fallback — Collections
├── components/                    # kebab-case files; legal/*-content.tsx render legal pages
├── dictionaries/                  # getDictionary + get{Privacy,Terms,Guidelines,Help,
│                                  #   ShowdownRules}Dictionary, locales.ts
├── lib/
│   ├── locale-server.ts           # detectLocale server fn (cookie → Accept-Language → en)
│   ├── pageHead.ts                # Per-route head: title, description, OG/Twitter,
│   │                              #   canonical + hreflang
│   └── seo.ts                     # buildAlternates() — canonical + hreflang URLs
└── styles/globals.css
messages/
├── en.json  fr.json  es.json  pt.json  ar.json   # short UI strings (en = source of truth)
├── help/                                         # help centre, per language
└── legal/  {privacy,terms,guidelines,showdown-rules}-{en,fr,es,pt,ar}.json
public/
├── .well-known/
│   ├── assetlinks.json            # Android App Links verification
│   └── apple-app-site-association # iOS Universal Links (no file extension — intentional)
├── sitemap.xml  robots.txt        # GENERATED by scripts/gen-seo.mjs — don't hand-edit
├── spektt-new-favicon.png  appstore.png  playstore.png
└── fonts/
scripts/
├── gen-seo.mjs                    # writes public/sitemap.xml + robots.txt (predev/prebuild)
└── auto-translate.js              # translates missing keys in en.json → fr/es/pt/ar
```

---

## How a page is built

Each page is a file route with a `loader` (dictionaries) and a `head` built by `pageHead`:

```ts
export const Route = createFileRoute('/$locale/community-guidelines')({
  loader: async ({ params }) => { /* getDictionary + page dictionary */ },
  head: ({ params, loaderData }) =>
    pageHead({ title, description, locale: params.locale as Locale, path: '/community-guidelines' }),
  component: GuidelinesRoute,
})
```

A new page needs: the route file, dictionary keys, a `pageHead` call (canonical + hreflang
come free), and an entry in `PAGES` in `scripts/gen-seo.mjs` so it lands in the sitemap.

---

## Context Files

The site-content blueprints live in the **mobile app repo**, not here —
`spektt-mobile-app\spektt-context\site-content\`. That's the single source of truth; never
fork a copy into this repo.

| File | Read when |
|------|-----------|
| `help-section-blueprint.md` | Updating Help Centre |
| `privacy-policy-blueprint.md` | Updating Privacy Policy |
| `terms-and-conditions-blueprint.md` | Updating Terms |
| `community-guidelines-blueprint.md` | Updating Community Guidelines |

---

## Deep Linking — How It Works

```
User taps spektt.com/profile/kaycee
│
├── App installed → iOS Universal Link / Android App Link → opens app directly
│
└── App NOT installed → browser opens URL
    ├── routes/$locale/route.tsx sees "profile" isn't a locale → redirects to /en/profile/kaycee
    └── routes/$locale/profile/$username.tsx renders
        Shows: logo + "@kaycee is on Spektt" + download buttons
```

**Key files:**
- `public/.well-known/assetlinks.json` — Android (SHA-256 of the signing keys — see below)
- `public/.well-known/apple-app-site-association` — iOS (Team ID + Bundle ID)
- `vite.config.ts` — serves `/.well-known/**` as `application/json`: Nitro `routeRules` in
  production (written to `.output/public/_headers`, which Cloudflare applies to static files) and a
  dev/preview middleware locally
- Mobile app `app.config.js` — `associatedDomains` (iOS) + `intentFilters` (Android)

**Slug URLs:** `/profile/{username}` · `/c/{clusterSlug}` · `/s/{showdownSlug}` · `/col/{collectionSlug}` · `/i/{code}` (a collab invite link — single-use; the page never shows the code and is `noindex`)

These are also the app's OWN route segments as of 2026-08-28 — `(protected)/s/[slug]` etc.
Expo Router resolves an incoming link itself, and when the shapes disagreed it pushed an
Unmatched Route under the correct screen. **Keep the two in sync: a new public path needs
the same segment in the app.**

### ⚠️ App Links: the fingerprint must match the INSTALLED app

`assetlinks.json` holds an ARRAY of fingerprints, and Android verifies the certificate that
signed the app on the device against it. A mismatch fails silently — `pm get-app-links`
reports state `1024` and every link opens the browser instead of the app.

| Fingerprint | Key | Covers |
|---|---|---|
| `72:A7:6A:C0:…` | Play app signing (Google's) | every Play install — real users |
| `EB:83:13:C8:…` | Upload key (EAS-managed) | EAS-built APKs installed directly |
| ~~`FA:C6:17:45:…`~~ | RN template `debug.keystore` | **REMOVED 2026-09-08** — public key, anyone could sign with it |

Play's key is at Play Console → **Protected with Play → Play Store protection → Protect app
signing key → Manage Play app signing**.

**The accepted cost:** the app's local release build is debug-signed, so a LOCAL release
build does not verify spektt.com. Test deep links on an EAS build or a Play install. Do NOT
re-add the debug fingerprint to make a local build work.

⚠️ Verification only re-runs on **install/update** — reinstall, or force it with
`pm verify-app-links --re-verify com.spektt.app`.

### ⚠️ www cannot verify — it redirects

`www.spektt.com` 308-redirects to the apex, and neither Android's assetlinks fetch nor
Apple's AASA fetch follows redirects, so `www` is not in the app's `intentFilters` /
`associatedDomains`. Every `shareUrl` in the app is apex.

---

## i18n — How It Works

All pages live under `src/routes/$locale/`. Locale detection is the `detectLocale` server
function (`src/lib/locale-server.ts`): the `NEXT_LOCALE` cookie (a remembered manual switch —
the name is a Next-era leftover, kept so existing cookies still work) wins, then
`Accept-Language`, then `en`. It's called from:
- `routes/index.tsx` — `spektt.com/` → `spektt.com/{locale}`
- `routes/$locale/route.tsx` — any locale-less path → `/{locale}{path}`

`__root.tsx` sets `<html lang dir>` from the first path segment during SSR, so Arabic
renders RTL without a client flash.

**Adding new short strings:**
1. Add the key to `messages/en.json` only
2. Run `npm run translate` — auto-fills fr/es/pt/ar

**Long-form content** (help, legal): edit the English file, then ask Claude to translate
in-session.

---

## Content Sync — App ↔ Website

**Rule: the app's feature context drives the website content.**

| App changes | Update on website | How |
|-------------|-------------------|-----|
| New feature (Clusters, DMs, etc.) | Help articles in `messages/help/` | Claude translates in-session |
| New data collected / new integration | `messages/legal/privacy-*.json` (all 5) | Claude translates in-session |
| Platform rules change | `messages/legal/terms-*.json` (all 5) | Claude translates in-session |
| Community rules change | `messages/legal/guidelines-*.json` (all 5) | Claude translates in-session |
| Showdown rules change | `messages/legal/showdown-rules-*.json` (all 5) | Claude translates in-session |
| New website page or UI string | `messages/en.json` | `npm run translate` |

**Always update the blueprint first** (in the app repo) before changing any legal/help JSON.

**Store-review dependencies:** Google Play and Apple link to `/en/privacy` (privacy policy)
and `/en/community-guidelines` (Play's child-safety standards declaration). Never move,
rename or break those two URLs.

---

## Hard Rules

- 🔴 **Store links live ONLY in `src/lib/store-links.ts`** — never hardcode a store URL in a
  component. They were previously copy-pasted across five files with Play left as a dead
  `href='#'`, so "add the Play link" meant six edits and missing one. **One source now.**
  ⚠️ **`IOS_LIVE` is the switch**: iOS buttons point at TestFlight until it flips to `true`.
  Flip it when iOS is *released* on the App Store — Apple approval is NOT the trigger, because
  the release is set to **Manual** and approval alone does not put it on sale.
- **Every page sets `head` via `pageHead()`** — title, description, OG/Twitter, canonical, hreflang
- **Never rename `.well-known/` files** — iOS/Android verification fails silently
- **Never remove `nitro()` or its `/.well-known/**` routeRules from `vite.config.ts`**
- **Never break the locale redirects** in `routes/index.tsx` and `routes/$locale/route.tsx`
- **`apple-app-site-association` has no file extension** — required by Apple
- **Don't hand-edit `public/sitemap.xml` / `robots.txt`** — edit `scripts/gen-seo.mjs`

---

## Completed

### Pages
- ✅ Homepage — Hero, WhatIsSpektt, Features, HowItWorks, ShowdownsHighlight, CTA
- ✅ About, Contact, Download, Help (FAQ + search), Privacy, Terms, Showdown Rules, Community Guidelines

### Infrastructure
- ✅ Migration Next.js 16 → TanStack Start (2026-09-10), live on spektt.com
- ✅ i18n — 5 languages, RTL Arabic, locale switcher, `npm run translate`
- ✅ sitemap.xml + robots.txt (generated), OG metadata, page transitions
- ✅ Canonical + hreflang on every page (`pageHead` → `buildAlternates`)

### SEO & Deep Linking
- ✅ JSON-LD — Organization + WebSite (in `__root.tsx`)
- ✅ Smart Banner — `<meta name="apple-itunes-app">` (mobile Safari)
- ✅ `.well-known` files served as `application/json` (Nitro routeRules)
- ✅ Deep link fallback pages — `/profile/$username`, `/c/$slug`, `/s/$slug`, `/col/$slug`
- 🚀 **Google Play link LIVE — 2026-10-02.** Spektt shipped to production on Android
  (`com.spektt.app`, build 8 / 1.0.0, 178 countries). All store links now resolve through
  `src/lib/store-links.ts` across Hero, Footer, CTA, Download, the deep-link fallback **and the
  mobile header** — whose two store icons were `<button>`s with no handler and did nothing.
- ⚠️ **iOS points at TestFlight, not the App Store.** iOS 1.0 is still in App Review, so
  `apps.apple.com/app/spektt/id6770248818` **404s for visitors** — it had been live on the site
  in that state. `IOS_LIVE = false` serves the public TestFlight link instead, so iPhone
  visitors get something installable. 🔴 **TestFlight builds EXPIRE** — build 8 was added
  2026-09-27, so that link dies around **late December 2026** if review drags.

---

## In Progress

- Play **child safety standards** declaration (2026-09-14): Play requires a published
  standards page for social apps; `/en/community-guidelines` is the URL. Explicit CSAE
  wording added to §3 (CSAE/CSAM item, zero tolerance, reporting to NCMEC and law
  enforcement) and a "Child safety concerns → team@spektt.com" row to §12, in all 5
  languages. Live once pushed to `main`; then complete the declaration in Play Console.

---

## Next Up

1. 🔴 **Flip `IOS_LIVE` to `true`** in `src/lib/store-links.ts` the moment iOS 1.0 is
   **released** on the App Store (after pressing Manual release — approval is not enough).
   One line; it swaps every iOS button and label from TestFlight to the real listing.
2. **Help Centre redesign** — Photocrowd-style sidebar layout (spec: `help-section-blueprint.md`)
3. **Dynamic OG for fallback pages** — real user/cluster/showdown name once a public
   Firestore read is available

---

## Known Issues

| Issue | Status |
|-------|--------|
| ~~Play Store links are `#` placeholders~~ | ✅ **RESOLVED 2026-10-02** — Android is live; all links go through `src/lib/store-links.ts` |
| iOS buttons link to TestFlight, not the App Store | Expected while iOS 1.0 is in review. ⚠️ TestFlight build 8 **expires ~late Dec 2026** — if review is still dragging then, that link breaks silently. Flip `IOS_LIVE` on release |
| Google site logo grey circle | JSON-LD present — waits on Google re-crawl |
| `npm install` reports 2 high-severity advisories | Not yet triaged (`npm audit`) — separate from the CVE below, which IS fixed |

---

## Session Notes

| Key | Value |
|-----|-------|
| App Store ID | `6770248818` |
| iOS Team ID | `G777UARD6Y` |
| Bundle ID | `com.spektt.app` |
| Android package | `com.spektt.app` |
| Production SHA256 | `EB:83:13:C8:24:3F:91:C0:52:8B:2C:1E:77:07:D8:A4:5E:1B:B9:03:C4:AF:E4:2A:06:27:A2:B6:C0:B7:82:C3` |
| Support email | `support@spektt.com` |
| Team email | `team@spektt.com` |
