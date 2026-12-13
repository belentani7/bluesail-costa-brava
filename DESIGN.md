# Bluesail Costa Brava — Design System

> **Mode:** Experience (WebGL 3D hero) + Persuade (booking) + Operate (Ops Portal)
> **Identity:** Dual-brand (Catamaran day ↔ Despedidas night/VIP), cinematic, interactive, trustworthy

---

## 🎨 Color Palette (CSS Custom Properties)

```css
:root {
  /* ===== Base Colors (Catamaran mode - default) ===== */
  --color-navy: #061324;              /* Deep navy - primary dark */
  --color-turquoise: #0E7490;         /* Primary brand - CTAs, accents */
  --color-cyan-med: #06B6D4;          /* Secondary accent - highlights */
  --color-sand: #F8F6F1;              /* Page background (warm sand) */
  --color-brass: #B8935A;             /* Metallic accent - premium feel */
  --color-white: #FFFFFF;

  /* Semantic mappings (Catamaran mode) */
  --bg-page: var(--color-sand);
  --bg-surface: var(--color-white);
  --bg-subtle: #EFECE4;               /* Subtle surface variation */
  --text-main: var(--color-navy);
  --text-muted: #475569;
  --accent-1: var(--color-turquoise);
  --accent-2: var(--color-cyan-med);
  --accent-brass: var(--color-brass);
  --border-line: rgba(6, 19, 36, 0.12);
  --border-focus: var(--color-turquoise);

  /* VIP accent colors (used in Despedidas mode) */
  --color-coral-vip: #E11D48;         /* Coral - VIP primary */
  --color-amber-vip: #F59E0B;         /* Amber - VIP secondary */
  --color-magenta-vip: #D946EF;       /* Magenta - VIP tertiary */
}
```

### Dual-Brand Theming (CSS Cascade)

```css
/* Catamaran mode (default) */
body {
  --bg-page: #F8F6F1;
  --bg-surface: #FFFFFF;
  --bg-subtle: #EFECE4;
  --text-main: #061324;
  --text-muted: #475569;
  --accent-1: #0E7490;
  --accent-2: #06B6D4;
  --accent-brass: #B8935A;
  --border-line: rgba(6, 19, 36, 0.12);
  --border-focus: #0E7490;
}

/* Despedidas mode (VIP/night) */
body.mode-despedidas {
  --bg-page: #061324;
  --bg-surface: #0C1F38;
  --bg-subtle: #122A4A;
  --text-main: #F8F6F1;
  --text-muted: #94A3B8;
  --accent-1: #E11D48;
  --accent-2: #F59E0B;
  --accent-brass: #D946EF;
  --border-line: rgba(255, 255, 255, 0.14);
  --border-focus: #E11D48;
}
```

**Theme Transition:** `--transition-theme: 0.6s cubic-bezier(0.22, 1, 0.36, 1)` on all semantic tokens.

**Glassmorphism Surfaces:**
```css
/* Header glass - adapts to theme */
.header-glass {
  backdrop-filter: blur(16px);
  -webkit-backdrop-filter: blur(16px);
}
body:not(.mode-despedidas) .header-glass {
  background: rgba(248, 246, 241, 0.88);
  border-color: rgba(6, 19, 36, 0.1);
}
body.mode-despedidas .header-glass {
  background: rgba(6, 19, 36, 0.85);
  border-color: rgba(225, 29, 72, 0.28);
}

/* HUD glass - WebGL overlay */
.hud-glass {
  background: rgba(6, 19, 36, 0.62);
  backdrop-filter: blur(14px);
  border: 1px solid rgba(255, 255, 255, 0.16);
}
```

---

## 📝 Typography

```css
:root {
  --font-sans: "Plus Jakarta Sans", system-ui, -apple-system, sans-serif;
  --font-serif: "Cormorant Garamond", Georgia, serif;
  --font-mono: "JetBrains Mono", ui-monospace, SFMono-Regular, monospace;

  /* Fluid Type Scale */
  --font-size-fluid-xs: clamp(0.6875rem, 0.65rem + 0.1875vw, 0.75rem);
  --font-size-fluid-sm: clamp(0.75rem, 0.7rem + 0.25vw, 0.875rem);
  --font-size-fluid-base: clamp(0.875rem, 0.825rem + 0.25vw, 1rem);
  --font-size-fluid-lg: clamp(1rem, 0.925rem + 0.375vw, 1.125rem);
  --font-size-fluid-xl: clamp(1.125rem, 1.025rem + 0.5vw, 1.25rem);
  --font-size-fluid-2xl: clamp(1.375rem, 1.2rem + 0.875vw, 1.75rem);
  --font-size-fluid-3xl: clamp(1.75rem, 1.5rem + 1.25vw, 2.5rem);
  --font-size-fluid-4xl: clamp(2.25rem, 1.875rem + 1.875vw, 3.5rem);
  --font-size-fluid-5xl: clamp(3rem, 2.5rem + 2.5vw, 4.5rem);

  --font-weight-medium: 500;
  --font-weight-semibold: 600;
  --font-weight-bold: 700;

  --line-height-tight: 1.04;
  --line-height-snug: 1.375;
  --line-height-normal: 1.6;
  --line-height-relaxed: 1.75;
}
```

**Font Loading:** Preconnect to Google Fonts, `font-display: swap`, fallback to system fonts.

---

## 📐 Spacing Scale

```css
:root {
  --space-1: 0.25rem;  --space-2: 0.5rem;  --space-3: 0.75rem;
  --space-4: 1rem;     --space-5: 1.25rem; --space-6: 1.5rem;
  --space-8: 2rem;     --space-10: 2.5rem; --space-12: 3rem;
  --space-16: 4rem;    --space-20: 5rem;   --space-24: 6rem;
  /* Fractional for precise optical alignment */
  --space-1.5: 0.375rem;  --space-2.5: 0.625rem;
  --space-3.5: 0.875rem;
}
```

---

## 🔘 Border Radius

```css
:root {
  --radius-sm: 0.375rem;  --radius-md: 0.5rem;  --radius-lg: 0.75rem;
  --radius-xl: 1rem;      --radius-2xl: 1.5rem; --radius-3xl: 2rem;
  --radius-full: 9999px;
}
```

---

## 🌫️ Shadows

```css
:root {
  --shadow-sm: 0 1px 2px 0 rgb(0 0 0 / 0.05);
  --shadow-md: 0 4px 6px -1px rgb(0 0 0 / 0.1), 0 2px 4px -2px rgb(0 0 0 / 0.1);
  --shadow-lg: 0 10px 15px -3px rgb(0 0 0 / 0.1), 0 4px 6px -4px rgb(0 0 0 / 0.1);
  --shadow-xl: 0 20px 25px -5px rgb(0 0 0 / 0.1), 0 8px 10px -6px rgb(0 0 0 / 0.1);
  --shadow-2xl: 0 25px 50px -12px rgb(0 0 0 / 0.25);
}
```

---

## ⚡ Transitions & Motion

```css
:root {
  --transition-fast: 150ms ease;
  --transition-base: 250ms ease;
  --transition-slow: 400ms ease;
  --transition-theme: 0.6s cubic-bezier(0.22, 1, 0.36, 1);
  --motion-reduce: 0.01ms;
}
```

**Reduced Motion:** All transitions collapse to `--motion-reduce` when `prefers-reduced-motion: reduce`.

---

## 🧱 Component Library

### Brand Switcher
- **Location:** Top-right, persistent
- **States:** Catamaran (light/sand) ↔ Despedidas (dark/VIP)
- **Animation:** 600ms cubic-bezier theme transition on all semantic tokens
- **Persistence:** `localStorage` + URL param `?brand=`

### Language Selector
- **10 Languages:** ES, CA, EN, FR, DE, NL, IT, PT, PL, RU
- **UI:** ISO code selector (no flags), native `<select>`
- **Sync:** `document.documentElement.lang` + `localStorage`

### Hero 3D (Three.js WebGL) — **Experience Mode**
| Feature | Implementation |
|---------|----------------|
| Ocean Shader | GLSL Gerstner waves + Fresnel, 100×100 plane, 3-layer color |
| Catamaran Model | GLTF loader (Sensation) + procedural fallback (hulls, deck, mast, sails, nets, slide) |
| Cameras | 4 cinematic: Aerial, Bow, Deck, Rigging — GSAP smooth transitions |
| GPU Governor | Auto/Ultra/Balanced/ECO — detects UHD 620, adjusts DPR, shadows, particle count |
| Interaction | Mouse/touch drag orbit, auto-rotation when idle, FPS display |
| Tier Adaptive | baja (DPR 1, no shadows, ≤1500 pts), media (DPR 1.25, bloom ½, ≤4000), alta (DPR 2, full chain, ≤8000) |

### Gallery
- Filterable (All/Catamaran/Charter/Sunset/VIP)
- Lightbox modal with focus trap, keyboard nav, swipe support
- Lazy-loaded images, WebP/AVIF

### Fleet Selector
- 4 vessel cards: Sensation (shared), Horizon (charter), Speed Boat (VIP), VIP 22 (despedidas)
- Selection state syncs with Booking Configurator

### Deck Plan (SVG)
- 5 interactive zones: Bow Nets, Salon, Stern Deck, Flybridge, Slide
- Zone selection → camera jump in Hero 3D
- Tooltips with capacity/features

### Nautical Chart (SVG)
- 4 ports: Lloret Grande, Fenals, Blanes S'Abanell, Tossa de Mar
- Click port → focus in Hero 3D + info panel
- GPS links to Google Maps

### Booking Configurator — **Operate Mode**
| Feature | Implementation |
|---------|----------------|
| Pricing Models | Per-pax (Sensation) vs Flat-rate (VIP 22, Horizon 25, Speed Boat) |
| Capacity Tracking | Real-time booked vs available (localStorage + sync) |
| Vegan 48h Rule | Auto-blocks tofu if departure < 48h |
| Conflict Alerts | Maintenance/charter blocks shown in UI |
| Partner Discount | `?ref=raco-patricia` → auto-applied |
| Dual Checkout | Direct (WhatsApp/Email/Clipboard) + FareHarbor/Helisocode gateway |
| Boarding Pass | Print styles (`@media print`), QR code placeholder |

### Modals (Focus Trap)
| Modal | Purpose |
|-------|---------|
| Lightbox | Gallery fullscreen |
| Gateway | FareHarbor/Helisocode iframe embed |
| Ops Portal | Lluís management console |

### AI Assistant (Núria) — **Experience Mode**
- Web Speech API: SpeechRecognition + SpeechSynthesis
- Quick Actions: "VIP 22", "Speed Boat 350€", "+4 Tofu"
- Natural language: Brand switch, camera control, vessel selection
- Voice output toggle

### Ops Portal (Lluís) — **Operate Mode**
- Real-time KPIs: Revenue, pax, trips, tofu alerts
- Fleet maintenance toggles (blocks booking in real-time)
- Bookings table: reprint, cancel, status
- Embed code generator for FareHarbor/Helisocode
- CSV/JSON export

---

## ♿ Accessibility Checklist (WCAG 2.2 AA)

| Requirement | Implementation |
|-------------|----------------|
| Skip link | First focusable, jumps to `#main` |
| Heading hierarchy | H1→H2→H3 logical, no skips |
| Focus visible | `--border-focus` ring (2px, offset 2px) on all interactive |
| Color contrast | ≥4.5:1 text, ≥3:1 UI (verified both themes) |
| Touch targets | ≥44×44px (24×24px minimum) |
| Focus trap | All modals (Lightbox, Gateway, Ops) |
| ARIA live | Form validation, status changes, KPI updates |
| Language | `html[lang]` updated on language change (10 langs) |
| Reduced motion | Disables GSAP, Three.js animation, transitions |
| Keyboard nav | Tab order, Escape closes modals, Arrow keys in components |
| Screen reader | Labels on all icon-only buttons, landmark regions |

---

## 📱 Responsive Breakpoints

```css
/* Mobile-first */
@media (min-width: 480px)  { /* Small phone */ }
@media (min-width: 640px)  { /* Large phone */ }
@media (min-width: 768px)  { /* Tablet */ }
@media (min-width: 1024px) { /* Desktop */ }
@media (min-width: 1280px) { /* Large desktop */ }
@media (min-width: 1536px) { /* XL */ }
```

**Hero 3D:** Full viewport on desktop, reduced height on mobile (GPU governor auto-ECO).

---

## 🖼️ Assets

| Asset | Format | Optimization |
|-------|--------|--------------|
| Catamaran GLTF | `.glb` | Draco compressed, <2MB |
| PWA Icons | PNG (placeholder) | 8 sizes (72–512), maskable |
| Shortcut Icons | PNG (placeholder) | 96×96 for PWA shortcuts |
| Fonts | WOFF2 (Google Fonts) | Preconnect, `font-display: swap` |
| OG Image | JPG (to create) | 1200×630, per-theme |

---

## 🚀 Performance Budgets

| Metric | Budget | Target |
|--------|--------|--------|
| JS (gz, initial) | <80 KB | ~19 KB ✅ |
| CSS (gz) | <15 KB | ~8 KB ✅ |
| Total page (gz) | <150 KB | ~40 KB ✅ |
| LCP | <2.5s | Target ✅ |
| CLS | <0.1 | Target ✅ |
| INP | <200ms | Target ✅ |
| Lighthouse Perf | >90 | Target ✅ |
| Lighthouse A11y | 100 | Target ✅ |
| FPS (Hero 3D) | ≥55 (media tier) | Adaptive ✅ |
| GPU Governor | Auto/Ultra/Balanced/ECO | Adaptive to UHD 620 ✅ |

---

## ⚙️ Three.js Optimization

**GPU Governor:** Auto/Ultra/Balanced/ECO — detects Intel UHD 620, adjusts DPR, shadows, particle count

**Ocean Shader:** Enhanced Gerstner-like waves with foam, Fresnel effect, depth coloring

**Adaptive Quality:** Auto-detects hardware tier and adjusts:
- Pixel ratio (1x for eco, 1.25-1.5x for balanced, native for ultra)
- Shadow mapping (disabled for eco, enabled for balanced/ultra)
- Post-processing (bloom, SSAO — deferrable based on hardware)

**Procedural Fallback:** GLTF model with Draco compression → procedural catamaran if load fails

**Camera System:** 4 cinematic cameras (Aerial, Bow, Deck, Rigging) with GSAP smooth transitions

**Interaction:** Mouse/touch drag orbit, auto-rotation when idle, FPS display with threshold alerts (≥55 FPS green, 30-55 amber, <30 red)

**Brand-Themed Lighting:** Dynamic lighting adjustments based on Catamaran ↔ Despedidas mode switch

---

## 🌍 Internationalization

| Language | Code | Native | Status |
|----------|------|--------|--------|
| Spanish | ES | Español | ✅ Primary |
| Catalan | CA | Català | ✅ |
| English | EN | English | ✅ |
| French | FR | Français | ✅ |
| German | DE | Deutsch | ✅ |
| Dutch | NL | Nederlands | ✅ |
| Italian | IT | Italiano | ✅ |
| Portuguese | PT | Português | ✅ |
| Polish | PL | Polski | ✅ |
| Russian | RU | Русский | ✅ |

**RTL Ready:** Token structure supports future RTL (Russian uses Cyrillic, LTR).

---

## 📋 Route Inventory (SPA)

| Section | ID | Components |
|---------|----|------------|
| Hero | `#hero-webgl` | Hero3D, HUD, BrandSwitcher, LanguageSelector |
| Gallery | `#gallery-section` | Gallery (filterable, lightbox) |
| Fleet | `#fleet-section` | Fleet (4 vessels, selection) |
| Deck Plan | `#deckplan-section` | DeckPlan (5 SVG zones) |
| Nautical Chart | `#ports-section` | NauticalChart (4 ports) |
| Booking | `#configurator-section` | BookingConfigurator (smart form) |
| AI Assistant | `#nuria-panel` | AIAssistant (Núria) |
| Ops Portal | `#ops-modal` | OpsPortal (modal) |

---

## ✅ Verification Gates

Before any deploy:
- [ ] `npm run lint:js` — 0 errors (14 warnings acceptable — unused interface params)
- [ ] `npm run lint:css` — 0 errors
- [ ] `npm run build` — Exit 0, dist/ with hashed assets + SW
- [ ] `npm run test:a11y` — No Critical/Serious (pa11y on 4 URLs)
- [ ] Manual keyboard nav — Tab through all sections, modals, forms
- [ ] Screen reader (NVDA/VoiceOver) — Heading/landmark/link navigation
- [ ] Hero 3D: GPU governor Auto→ECO on UHD 620, 4 cameras smooth
- [ ] Dual brand: Instant theme switch, all tokens update
- [ ] Booking: Vegan 48h rule, capacity, partner ref, dual checkout
- [ ] PWA: Install prompt, offline caching, update notification
- [ ] Offline/Online: Toast notifications, pending action sync

---

*Generated: 2026-12-12 | BELENTANI Design System v2.0 | Dual-Brand + WebGL*