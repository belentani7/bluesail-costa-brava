# Bluesail Costa Brava

> **BlueSails Fleet OS:** [https://bluesails-phone.vercel.app](https://bluesails-phone.vercel.app) — menú de todas las webs de la flota · **Web:** https://bluesail-costa-brava.vercel.app · **Repositorio:** belentani7/bluesail-costa-brava · © 2026 Todos los derechos reservados (UNLICENSED, sin licencia libre)


> **Modular, accessible web app for catamaran tours, private charters & VIP boat parties**  
> Built with Vite + ES Modules + Three.js + GSAP · WCAG 2.2 AA · 10 languages · Dual-brand theming

## 🌊 Overview

A complete architectural rebuild of the original monolithic HTML file, now featuring:

- **Dual-brand theming**: Catamaran (day/light) ↔ Despedidas (night/VIP) with CSS custom properties
- **10 languages**: ES, CA, EN, FR, DE, NL, IT, PT, PL, RU (ISO code selector, zero flags)
- **WebGL 3D Hero**: Three.js r160 ocean shader + catamaran model, GPU governor (Auto/Ultra/Balanced/ECO)
- **Interactive components**: Fleet selector, Deck plan (SVG 5 zones), Nautical chart (4 ports), Smart booking configurator
- **Modals with focus trap**: Lightbox gallery, FareHarbor/Helisocode gateway, Lluís Ops portal
- **AI Assistant (Núria)**: Voice-enabled conversational UI with quick actions
- **Lluís Ops Portal**: Real-time KPIs, fleet maintenance toggles, booking management, embed generator, CSV/JSON export
- **WCAG 2.2 AA accessible**: Semantic HTML, focus management, reduced motion, color contrast, keyboard navigation
- **Performance optimized**: Code-split ES modules, lazy-loaded components, Vite build with hashing

## 🚀 Quick Start

```bash
# Install dependencies
npm ci

# Development server with HMR
npm run dev

# Production build
npm run build

# Preview production build
npm run preview
```

## 📁 Project Structure

```
bluesail-costa-brava/
├── src/
│   ├── index.html              # Single-page application entry point
│   ├── assets/
│   │   ├── css/
│   │   │   ├── tokens.css      # Design tokens (colors, spacing, typography, themes)
│   │   │   └── base.css        # Components, utilities, layout primitives
│   │   └── js/
│   │       ├── main.js         # Application bootstrap & global event bus
│   │       ├── modules/
│   │       │   ├── i18n.js           # 10-language translation system
│   │       │   ├── reveal.js         # IntersectionObserver scroll reveal
│   │       │   └── focusTrap.js      # Accessible modal focus management
│   │       └── components/
│   │           ├── BrandSwitcher.js  # Catamaran ↔ Despedidas mode toggle
│   │           ├── LanguageSelector.js
│   │           ├── MobileNav.js
│   │           ├── Hero3D.js         # Three.js WebGL scene + GPU governor
│   │           ├── Gallery.js        # Filterable gallery + lightbox
│   │           ├── Fleet.js          # 4 vessel cards + selection
│   │           ├── DeckPlan.js       # Interactive SVG deck zones
│   │           ├── NauticalChart.js  # Interactive SVG port map
│   │           ├── BookingConfigurator.js  # Smart form + live pricing
│   │           ├── Modals.js         # Lightbox, Gateway, Ops portal
│   │           ├── AIAssistant.js    # Núria voice assistant
│   │           └── OpsPortal.js      # Lluís Ops management console
├── public/                     # Static assets (copied to dist)
├── netlify.toml                # Netlify deploy config
├── vercel.json                 # Vercel deploy config
├── vite.config.js              # Vite build configuration
├── package.json
├── .stylelintrc.json
├── .eslintrc.json
├── .pa11yci.json
└── README.md
```

## 🎨 Design Tokens (`src/assets/css/tokens.css`)

All visual design decisions in one place:

```css
:root {
  /* Brand Colors */
  --color-navy: #061324;
  --color-turquoise: #0E7490;
  --color-cyan-med: #06B6D4;
  --color-sand: #F8F6F1;
  --color-brass: #B8935A;

  /* VIP Colors (Despedidas mode) */
  --color-coral-vip: #E11D48;
  --color-amber-vip: #F59E0B;
  --color-magenta-vip: #D946EF;

  /* Semantic mappings (auto-switch with body.mode-despedidas) */
  --bg-page: var(--color-sand);
  --bg-surface: var(--color-white);
  --text-main: var(--color-navy);
  --accent-1: var(--color-turquoise);
  --accent-brass: var(--color-brass);
  /* ... */

  /* Typography */
  --font-sans: "Plus Jakarta Sans", system-ui, sans-serif;
  --font-serif: "Cormorant Garamond", Georgia, serif;
  --font-mono: "JetBrains Mono", monospace;

  /* Fluid type scale */
  --font-size-fluid-base: clamp(0.875rem, 0.825rem + 0.25vw, 1rem);
  /* ... */

  /* Spacing, radius, shadows, transitions, z-index */
}
```

### Dual-Brand Theming

```css
/* Catamaran mode (default) */
body { --bg-page: #F8F6F1; --accent-1: #0E7490; }

/* Despedidas mode */
body.mode-despedidas {
  --bg-page: #061324;
  --accent-1: #E11D48;
  --accent-brass: #D946EF;
  /* ... */
}
```

## ♿ Accessibility

Built-in WCAG 2.2 AA compliance:

- **Semantic HTML5** with proper heading hierarchy (h1→h2→h3)
- **Skip link** for keyboard users
- **Focus-visible** outlines on all interactive elements
- **ARIA labels/roles** where native HTML insufficient
- **Focus trap** in all modals (Lightbox, Gateway, Ops)
- **Form validation** with `aria-live` announcements
- **Reduced motion** support (disables GSAP, Three.js animation, transitions)
- **Color contrast** ≥ 4.5:1 text, ≥ 3:1 UI components
- **Touch targets** ≥ 44×44px (24×24px minimum per WCAG 2.5.8)
- **Language switching** updates `document.documentElement.lang`

### Test Accessibility

```bash
# Start dev server first
npm run dev

# In another terminal, run pa11y
npm run test:a11y
```

## 🌍 Internationalization

10 languages via ISO code selector (no flags):

| Code | Language | Native Name |
|------|----------|-------------|
| ES   | Spanish  | Español     |
| CA   | Catalan  | Català      |
| EN   | English  | English     |
| FR   | French   | Français    |
| DE   | German   | Deutsch     |
| NL   | Dutch    | Nederlands  |
| IT   | Italian  | Italiano    |
| PT   | Portuguese | Português |
| PL   | Polish   | Polski      |
| RU   | Russian  | Русский     |

### Adding a Language

1. Add translations to `window.TRANSLATIONS` in `index.html` (or load from JSON)
2. Add `<option value="XX">` to `#iso-lang-select`
3. Update `LanguageSelector` component if needed
4. Test with `pa11y` and screen reader

## 🧩 Component Architecture

Each component in `src/assets/js/components/` follows this pattern:

```javascript
export class ComponentName {
  constructor(appState) {
    this.appState = appState;  // Shared state: { currentLang, currentBrand, translations, components }
  }

  init() { /* DOM queries, event listeners */ }

  onLanguageChange(lang) { /* Update UI text */ }
  onBrandChange(brand) { /* Update UI theme */ }

  destroy() { /* Cleanup listeners */ }
}
```

Components register themselves in `main.js` and communicate via `CustomEvent`:

```javascript
// Dispatch
document.dispatchEvent(new CustomEvent('bluesail:brandchange', { detail: { brand } }));

// Listen
document.addEventListener('bluesail:brandchange', (e) => { ... });
```

## 🎮 Key Features

### Hero 3D (Three.js r160)
- Ocean GLSL shader with Gerstner waves + Fresnel
- Simplified catamaran model (hulls, deck, mast, sails, nets, slide)
- GPU Governor: Auto-detect / Ultra 3D / Balanced / ECO UHD620
- 4 cinematic cameras with GSAP smooth transitions
- Mouse/touch drag to orbit, auto-rotation when idle

### Smart Booking Configurator
- Per-pax (Sensation) vs flat-rate (VIP 22, Horizon 25, Speed Boat) pricing
- Live capacity tracking (booked vs available)
- **Vegan 48h rule**: Auto-blocks tofu if departure < 48h
- Maintenance/charter conflict alerts
- Partner discount (El Racó de la Patricia) via `?ref=raco-patricia`
- Dual checkout: Direct (WhatsApp/Email/Clipboard) + FareHarbor/Helisocode gateway
- Printable boarding pass with `@media print` styles

### Lluís Ops Portal
- Real-time KPIs (revenue, pax, trips, tofu alerts)
- Fleet maintenance toggles (blocks booking in real-time)
- Bookings table with reprint/cancel actions
- Embed code generator for FareHarbor/Helisocode
- CSV/JSON export

### AI Assistant (Núria)
- Web Speech API recognition + SpeechSynthesis
- Quick actions: VIP 22, Speed Boat 350€, +4 Tofu
- Natural language commands for brand switch, camera control, vessel selection
- Voice output toggle

## 📦 Deployment

### Netlify (Recommended)
```bash
# Connect repo to Netlify
# Build command: npm run build
# Publish directory: dist
# Netlify auto-detects netlify.toml
```

Features via `netlify.toml`:
- SPA fallback rewrites
- Security headers (CSP, HSTS, etc.)
- Asset caching with immutable fingerprints
- Form handling ready

### Vercel
```bash
# Connect repo to Vercel
# Framework: Vite
# vercel.json provides config
```

### Docker (Optional)
```dockerfile
FROM node:20-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build
EXPOSE 3000
CMD ["npm", "run", "preview", "--", "--host", "0.0.0.0"]
```

## 🧪 Quality Assurance

```bash
# Lint JavaScript
npm run lint:js

# Lint CSS
npm run lint:css

# Accessibility audit
npm run test:a11y

# Lighthouse CI (requires server running)
npm run test:lighthouse
```

## 📊 Performance Targets

| Metric | Target |
|--------|--------|
| LCP | < 2.0s |
| CLS | < 0.05 |
| TBT | < 150ms |
| JS (gz) | < 80 KB (code-split) |
| CSS (gz) | < 15 KB |
| Lighthouse Perf | > 90 |
| Lighthouse A11y | 100 |

## 🛡 Security

- Content Security Policy (CSP) with nonces for inline scripts
- No inline event handlers in production (migrated to `addEventListener`)
- Form submissions via WhatsApp/Email (no backend)
- No cookies, no tracking, no analytics by default
- `Referrer-Policy: strict-origin-when-cross-origin`
- `Permissions-Policy` restricts camera/mic/geolocation
- SRI hashes for CDN libraries (Three.js, GSAP)

## 📄 License

All rights reserved © 2024-2026 Pedro Marcos Santos Belentani. Proprietary — no open-source license is granted; see [LICENSE](LICENSE) for details. Third-party components retain their respective licenses and previously granted licenses remain unaffected.

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Run `npm run lint:*` and `npm run test:a11y`
5. Submit a PR

---

**Made with ⛵ on the Costa Brava**  
Built by [BELENTANI](https://belentani.es) using Vite, Three.js, GSAP, and modern CSS.

## 🌌 Módulo Integrado BELENTANI MAX+ (Tutor IA, Voz Humana y Terminal Win)
- **Tutor IA Adaptativo**: Asistencia pedagógica y técnica integrada.
- **Voz Humana de Artista**: Síntesis de voz con perfil Belentani (andrógino sutil, close-mic, -14 LUFS).
- **Terminal Windows 11 Simulada**: Interfaz de comandos interactiva integrada.
