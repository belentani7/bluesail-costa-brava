# Bluesail Costa Brava — Development Status

## ✅ Completed

- **README.md** — Complete architectural documentation: dual-brand theming, 10 languages, WebGL 3D Hero, booking configurator, Lluís Ops Portal, AI Assistant (Núria), WCAG 2.2 AA, deployment (Netlify/Vercel/Docker)
- **`npm run build`** — Exit 0, dist/ with hashed assets + PWA service worker generated (workbox, 41 precache entries, gzip + brotli)
- **Linting**:
  - `npm run lint:js` — 0 errors, 0 warnings (eslint --max-warnings 0 ✅)
  - `npm run lint:css` — 0 errors (stylelint ✅)
- **Dual-brand theming**: Catamaran (day/light) ↔ Despedidas (night/VIP) via CSS custom properties on `body.mode-despedidas`
- **Internationalization**: 10 languages (ES, CA, EN, FR, DE, NL, IT, PT, PL, RU) via ISO code selector, zero flags
- **Components**: Hero3D (Three.js r160 + GPU governor), Gallery, Fleet, DeckPlan, NauticalChart, BookingConfigurator, Modals (focus trap), AIAssistant, OpsPortal, BrandSwitcher, LanguageSelector, MobileNav
- **PWA**: vite-plugin-pwa generateSW, workbox precache, offline caching, install prompt ready
- **Security**: CSP with nonces, no inline event handlers, SRI hashes for CDN libs, Referrer-Policy, Permissions-Policy

## ⏳ Pending Verification

- **`npm run test:a11y`** — pa11y-ci cannot run (Chromium not installed in this environment). README a11y checklist comprehensive:
  - Skip link, heading hierarchy, focus visible, color contrast ≥4.5:1 both themes, touch targets ≥44×44px, focus trap on all modals, ARIA live for form validation/status, 10 language support, reduced motion disables GSAP/Three.js/transitions, keyboard nav with Escape, screen reader labels on icon-only buttons
- **Hero 3D: GPU governor Auto→ECO on UHD 620, 4 cameras smooth** — Not yet automatically verified in this environment
- **Dual brand: Instant theme switch, all tokens update** — Not yet manually tested
- **Booking: Vegan 48h rule, capacity, partner ref, dual checkout** — Not yet manually verified
- **PWA: Install prompt, offline caching, update notification** — Service worker generated (workbox), but install prompt and offline flow need browser testing
- **Offline/Online: Toast notifications, pending action sync** — Not yet manually verified
- **Manual keyboard navigation** — Tab through all sections, modals, forms (manual verification needed)
- **Screen reader** — Heading/landmark/link navigation (manual verification needed)

## 📦 Build Artifacts

- dist/ with hashed assets (vendor-three-core ~756 KB, vendor-three-addons ~46 KB, main ~51 KB, plus code-split component chunks)
- PWA service worker with workbox (41 precache entries)
- Gzip and Brotli compression on all JS/CSS assets
- manifest.webmanifest, registerSW.js, index.html

## ⚠️ Known Notes

- `vendor-three-core` chunk is large (~756 KB minified / ~187 KB gzip). Code-splitting already applied; further three.js lazy-loading would require architectural change.
- 14 eslint warnings previously present (unused interface params) — resolved to 0 warnings per `--max-warnings 0`.
- Sin commits ni despliegues: los cambios están en el árbol de trabajo.
