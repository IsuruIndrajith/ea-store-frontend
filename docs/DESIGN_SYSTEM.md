# Design System — Top10EA Frontend

> Audit date: 2026-11-30. Read-only survey of the current codebase; no components were modified.

---

## Changelog

### 2026-11-30 — BFX Buy Now button
Added `BuyButton` (primary/compact/sticky variants), `BuyButtonSticky` mobile bar, and `trackBuyClick` utility. Replaced "Add to Cart" on product page hero and `ProductCard` with `BuyButton`. The `Product` type gained `buy_url?: string | null`.

---

### 2026-12-01 - Header, listing template, affiliate line removed
- `SiteHeader` rebuilt: config-driven (`src/config/nav.ts`, `hidden` flag per item), desktop second-row nav (>= lg) with disclosure dropdowns, mobile Sheet with Collapsible groups (< lg). Items wrap, never overflow (checked 320-1440 with all 13 items).
- New `ListingPage` (heading, intro, breadcrumbs, ProductCard grid, `?page=N` pagination, skeleton/error/empty states).
- Affiliate disclosure removed site-wide by user decision; `BuyButton` primary/sticky now show the risk warning (`RISK_WARNING_TEXT`: "Trading forex involves significant risk and may not be suitable for everyone. Past performance does not guarantee future results.") `aria-label` is now "Buy now: {name} on bestforextool.com" (label-in-name).
- Tokens: `--muted-foreground` L 0.57 -> 0.64 and `--destructive` L 0.63 -> 0.52 to reach AA on cards.
- `ui/sheet` close button enlarged to 44px. `ui/navigation-menu` is not used for the header: Radix emits aria-hidden focusable proxies (axe aria-hidden-focus, serious) when open.

## Default Open Graph image
`public/brand/og-default.png` (1200x630, PNG): the dark logo (`top10ea.com_logo_dark-removebg-preview.png`, includes "Expert Advisor Rankings") centred at 1116px wide on `--background` `#0A1628`. No claims, no urgency. Regenerate if the logo or background token changes.

## BuyButton

**File:** `src/components/BuyButton.tsx`  
**Purpose:** External checkout link to bestforextool.com. Always an `<a>` tag (navigation, not action) or a non-interactive `<div>` when unavailable. Never a `<button>`.

### Props

| Prop | Type | Default | Notes |
|---|---|---|---|
| `buyUrl` | `string \| null` | — | `null` renders unavailable state |
| `eaName` | `string` | — | Used in `aria-label` |
| `variant` | `"primary" \| "large" \| "compact" \| "soft" \| "sticky" \| "onMint"` | `"primary"` | Controls size and layout |
| `className` | `string?` | — | Applied to wrapper |
| `onBeforeNavigate` | `() => void` | — | Fire-and-forget tracking hook |

### Variants

| Variant | Usage | Layout |
|---|---|---|
| `primary` | Product page hero summary box | Full-width, label + risk line below |
| `large` | Offer and live-result heads | Large button; the caller places `RiskWarning` |
| `compact` | Rows with one main action | Small filled button; `RiskWarning` sits above the list |
| `soft` | `ProductCard` grid | Small quiet button; `RiskWarning` sits above the grid |
| `onMint` | Closing band | Dark button on `--mint`; `RiskWarning` in the band |
| `sticky` | `BuyButtonSticky` mobile bar | Full-width, two-line label, `rounded-lg` |

### Tokens used
- `bg-primary` / `text-primary-foreground` — teal CTA background
- `hover:opacity-90` — hover state (no `--color-primary-dark` defined yet)
- `focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2` — focus ring
- `text-muted-foreground text-xs` — affiliate disclosure and secondary label text

### Accessibility
- Enabled state: `<a>` with `aria-label="Buy {name} on bestforextool.com"` and `sr-only` new-tab notice
- Unavailable state: `<div>` — no link, no keyboard trap, `opacity-50 cursor-not-allowed`
- `min-h-[44px]` enforces 44px touch target on all variants
- `data-testid="buy-button"` on enabled `<a>`, `data-testid="buy-unavailable"` on unavailable `<div>`

### Do / Don't
- **Do** pass `onBeforeNavigate` from the parent to fire click tracking before navigation
- **Do** show the risk line on `primary` and `sticky` variants (affiliate disclosure removed 2026-12-01)
- **Don't** show disclosure on `compact` (listing card, space-constrained)
- **Don't** use a `<button>` — the action is external navigation

---

## BuyButtonSticky

**File:** `src/components/BuyButtonSticky.tsx`  
**Purpose:** Mobile-only fixed bar at the bottom of product pages. Hidden on `lg:` and above (`lg:hidden`). Renders nothing when `buyUrl` is `null`.

- `z-40` — below cookie banners (typically z-50+), same layer as site header
- `pb-[env(safe-area-inset-bottom)]` — iOS safe-area notch padding
- `data-testid="buy-button-sticky"` on the root div

---

## 1. Current Tokens

All CSS tokens are defined in `src/styles.css` via `@theme inline` and `:root` custom properties. No separate `tailwind.config.ts` exists — Tailwind 4 is configured entirely through the CSS layer.

### 1.1 Colour Tokens

Dark values; the light values are in section 7 and `.light` in `styles.css`.

| Token name | CSS variable | Current value | Where used |
|---|---|---|---|
| `--background` | `--color-background` | `#08111D` | `body` background |
| `--foreground` | `--color-foreground` | `oklch(0.97 0.005 240)` ≈ near-white | body text |
| `--card` | `--color-card` | `#101E2E` | ProductCard, FAQ details, stat tiles |
| `--card-foreground` | `--color-card-foreground` | same near-white | text inside cards |
| `--popover` | `--color-popover` | `#101E2E` | shadcn/ui popovers (unused in custom pages) |
| `--popover-foreground` | `--color-popover-foreground` | near-white | — |
| `--primary` | `--color-primary` | `oklch(0.83 0.18 160)` ≈ `#00E5A0` teal | CTAs, prices, stars, active tabs, ring |
| `--primary-foreground` | `--color-primary-foreground` | `oklch(0.12 0.03 243)` dark navy | text on teal buttons |
| `--secondary` | `--color-secondary` | `#1B3044` | shadcn/ui only |
| `--secondary-foreground` | `--color-secondary-foreground` | near-white | — |
| `--muted` | `--color-muted` | `#1B2E43` | table headers (`bg-muted/30`), hover states |
| `--muted-foreground` | `--color-muted-foreground` | `#A9BACC` | secondary text throughout |
| `--accent` | `--color-accent` | `#1B3044` | shadcn/ui only |
| `--accent-foreground` | `--color-accent-foreground` | near-white | — |
| `--destructive` | `--color-destructive` | `oklch(0.63 0.22 25)` ≈ red | discount badge |
| `--destructive-foreground` | `--color-destructive-foreground` | `oklch(0.98 0 0)` white | text on destructive |
| `--gain` | `--color-gain` | `oklch(0.83 0.18 160)` same teal | Growth stat, check icons in features list |
| `--border` | `--color-border` | `#2B4259` | all borders |
| `--input` | `--color-input` | `#2B4259` | form inputs |
| `--ring` | `--color-ring` | `oklch(0.83 0.18 160)` teal | focus rings |

**Note:** `--gain` and `--primary` are identical values. They represent the same colour used in two semantic roles (brand CTA vs positive financial value). This is intentional but undocumented.

#### Gradient / shadow utilities (defined with `@utility`)

| Utility | Definition | Used in |
|---|---|---|
| `bg-gold` | `linear-gradient(135deg, oklch(0.87 0.17 162), oklch(0.74 0.20 152))` teal gradient | Checkout button (`cart.tsx:102`) |
| `text-gold` | Same gradient as background-clip text | None currently used in custom pages |
| `shadow-gold` | `0 20px 40px -20px` teal glow | "Add to Cart" button on product page (`product.$slug.tsx:735`) |

**Inconsistency:** The gradient utilities are named `gold` — a leftover label from an earlier gold palette — but their values are teal. The name misleads future developers.

### 1.2 Typography Tokens

| Token | Value | Where used |
|---|---|---|
| `--font-display` | `"Space Grotesk", sans-serif` | Headings (`h1–h4` in `@layer base`), logo wordmark, step numbers, card titles |
| `--font-sans` | `"DM Sans", sans-serif` | Body (default `font-family` on `body`) |

Both fonts are loaded via `@import` / CDN (assumed from Lovable project setup); self-hosting status not verified.

#### Font sizes in use (extracted from className occurrences)

| Tailwind class | Approx size | Context |
|---|---|---|
| `text-xs` | 12px | Badges, metadata, captions, footnotes |
| `text-sm` | 14px | Nav links, filter controls, secondary body, FAQ answers |
| `text-base` | 16px | Primary body text, markdown paragraphs |
| `text-lg` | 18px | Sale price in card, section headings inside tab content |
| `text-xl` | 20px | Section sub-headings in product/review tabs |
| `text-2xl` | 24px | Section headings on setting review detail page |
| `text-3xl` | 30px | "Top Expert Advisors" and "FAQ" section titles on home |
| `text-4xl` | 36px | Page titles (`<h1>`) on shop, cart, product, setting review |
| `text-5xl` / `text-[3.5rem]` | 48–56px | Hero headline |

### 1.3 Spacing

No custom spacing scale is defined. The codebase uses Tailwind's default 4px-based scale. Observed values in layout:

| Usage | Classes observed |
|---|---|
| Section horizontal padding | `px-4` (16px), standard on all `max-w-7xl` wrappers |
| Section vertical padding | `py-8`, `py-10`, `py-12`, `py-14`, `py-16`, `py-24` |
| Card internal padding | `p-3`, `p-4`, `p-5`, `p-6` |
| Grid gaps | `gap-2`, `gap-3`, `gap-4`, `gap-6`, `gap-8`, `gap-10`, `gap-12` |

### 1.4 Border Radius

Defined relative to `--radius: 0.625rem` (10px):

| Token | Computed value | Tailwind class |
|---|---|---|
| `--radius-sm` | 6px | `rounded-sm` |
| `--radius-md` | 8px | `rounded-md` / `rounded-lg` |
| `--radius-lg` | 10px | `rounded-lg` |
| `--radius-xl` | 14px | `rounded-xl` |
| `--radius-2xl` | 18px | `rounded-2xl` |
| `rounded-full` | 9999px | Buttons, badges, chips, cart counter |

Observed classes in components: `rounded-full` (most CTAs, all badge chips), `rounded-2xl` (cards, cart container, hero illustration), `rounded-xl` (gallery, stat tiles, FAQ items), `rounded-lg` (table, filter inputs), `rounded` (bare — FAQ button in `product.$slug.tsx:76`).

### 1.5 Shadows

| Token / class | Value | Where used |
|---|---|---|
| `shadow-gold` utility | `0 20px 40px -20px` teal glow | "Add to Cart" primary CTA on product page |
| `hover:shadow-[0_8px_32px_-8px_rgba(0,229,160,0.2)]` | Arbitrary teal glow | ProductCard hover state |
| `hover:shadow-md` | Tailwind default | ReviewCard (setting-reviews index) |

**Inconsistency:** Card hover shadow on `ProductCard` uses an arbitrary value with a hard-coded hex equivalent of `--primary`. `ReviewCard` uses `shadow-md`. Two different hover-shadow expressions for the same visual intent.

### 1.6 Z-index

| Class | Value | Where used |
|---|---|---|
| `z-10` | 10 | Platform badge and growth badge in `ProductArt` |
| `z-40` | 40 | `SiteHeader` sticky positioning |

No z-index tokens are defined; Tailwind defaults are used directly.

---

## 2. Current Components

### 2.1 Custom components in `src/components/`

#### `SiteHeader` / `SiteFooter` — `src/components/SiteHeader.tsx`
- **Renders:** Sticky top header with inline SVG logo, desktop nav links, cart counter badge, account icon, "Get started" CTA. Footer with logo, nav links, risk disclaimer.
- **Props:** None (reads cart state internally via `useCart()`).
- **Pages:** Rendered in `src/routes/__root.tsx` (wraps all routes).
- **Issues:** Logo wordmark text is hard-coded as `"Forex<span>EA</span>360"` — not driven from a config constant. Brand name appears as plain string literals in both header and footer.

#### `ProductCard` — `src/components/ProductCard.tsx`
- **Renders:** Card with ProductArt image/placeholder, platform badge, growth badge, name, rating stars, original price (struck), sale price, "Add to Cart" button. Also exports `ProductArt` standalone.
- **Props:** `{ p: Product }` for `ProductCard`; `{ p: Product; large?: boolean }` for `ProductArt`.
- **Pages:** `index.tsx` (up to 8 products), `shop.tsx` (all filtered products), `product.$slug.tsx` (related products).

### 2.2 shadcn/ui components in `src/components/ui/`

A full shadcn/ui installation is present (Tailwind 4 variant). None of the custom pages import from `src/components/ui/` — they are available but unused in the product-facing UI. Components present: `accordion`, `alert`, `alert-dialog`, `aspect-ratio`, `avatar`, `badge`, `breadcrumb`, `button`, `calendar`, `card`, `carousel`, `chart`, `checkbox`, `collapsible`, `command`, `context-menu`, `dialog`, `drawer`, `dropdown-menu`, `form`, `hover-card`, `input`, `input-otp`, `label`, `menubar`, `navigation-menu`, `pagination`, `popover`, `progress`, `radio-group`, `resizable`, `scroll-area`, `select`, `separator`, `sheet`, `sidebar`, `skeleton`, `slider`, `sonner`, `switch`, `table`, `tabs`, `textarea`, `toggle`, `toggle-group`, `tooltip`.

### 2.3 Inline sub-components (not extracted, defined per-route)

| Component | Route file | Purpose |
|---|---|---|
| `ChartIllustration` | `index.tsx` | SVG candlestick chart hero artwork |
| `FaqList` | `index.tsx`, `product.$slug.tsx`, `setting-reviews.$slug.tsx` | FAQ accordion — **duplicated three times** |
| `MarkdownBlock` / `MD` | `product.$slug.tsx`, `setting-reviews.$slug.tsx` | ReactMarkdown renderer with custom component map — **duplicated twice** |
| `ImageGallery` | `product.$slug.tsx` | Thumbnail strip + main image viewer |
| `BulletList` | `product.$slug.tsx` | Check-icon list from array of strings or objects |
| `SimpleTable` | `product.$slug.tsx` | Generic table from array of records |
| `TextBlock` | `product.$slug.tsx` | Renders string or object fields |
| `SetFiles` | `setting-reviews.$slug.tsx` | Accordion of set file bodies |
| `LoadSteps` | `setting-reviews.$slug.tsx` | Numbered platform-specific steps |
| `ReviewCard` | `setting-reviews.index.tsx` | Card for setting review listing |
| `DescriptionTab`, `FeaturesTab`, `SetReviewTab`, `InstallGuideTab` | `product.$slug.tsx` | Product detail tab panels |

---

## 3. Inconsistencies Found

### ~~HIGH — Brand name hard-coded~~ RESOLVED (2026-11-30)
All ForexEA360 references have been replaced with Top10EA across all source files.
Brand constants are now centralised in `src/config/brand.ts` (`BRAND.name`, `BRAND.tagline`, `BRAND.domain`, `BRAND.copyright`).
Header and footer logos use `<img src="/brand/top10ea.com_logo_light-removebg-preview.png" alt="Top10EA">` from `public/brand/`.

### ~~HIGH — Duplicate `FaqList` component~~ RESOLVED (2026-12-28, `PageParts.tsx`)
`FaqList` is defined identically (same props, same markup) in three files:
- `src/routes/index.tsx:146–156` (static page-level FAQ)
- `src/routes/product.$slug.tsx:69–93`
- `src/routes/setting-reviews.$slug.tsx:92–116` (adds `text-xl` h3, `mb-4` vs `mb-3` — a minor spacing drift)

### HIGH — Duplicate `MarkdownBlock` / `MD` component
`MarkdownBlock` (`product.$slug.tsx:209–289`) and `MD` (`setting-reviews.$slug.tsx:44–88`) are functionally identical ReactMarkdown renderers with the same `components` map. The only difference is the wrapper class name (`prose-ea space-y-3` vs an external `className` prop) and the function name.

### MEDIUM — Inconsistent card hover shadow
- `ProductCard` (`src/components/ProductCard.tsx:61`): `hover:shadow-[0_8px_32px_-8px_rgba(0,229,160,0.2)]` — arbitrary value
- `ReviewCard` (`src/routes/setting-reviews.index.tsx:23`): `hover:shadow-md` — Tailwind utility
- Both should use the same teal glow token.

### MEDIUM — `--gain` duplicates `--primary`
`src/styles.css:64`: `--gain` is set to the same `oklch(0.83 0.18 160)` as `--primary`. This creates two tokens for the same value. If the brand primary shifts, `--gain` could drift. Either alias `--gain` to `--primary` or document that they are intentionally the same.

### MEDIUM — Inconsistent section vertical padding
Page sections use: `py-8`, `py-10`, `py-12`, `py-14`, `py-16`, `py-24` without a documented rationale. The spacing jumps from `py-14` on the setting-reviews list to `py-16` on how-it-works to `py-24` on the hero — no named rhythm.

### MEDIUM — Inconsistent card internal padding
Card and card-like surfaces use: `p-3` (ProductCard outer), `p-4`, `p-5`, `p-6` (various cards on home and product pages). No rule governs which size applies when.

### MEDIUM — `bg-gold` / `text-gold` / `shadow-gold` names refer to a removed palette
The gradient utilities are named `gold` but produce a teal gradient. The checkout button uses `bg-gold` while every other CTA uses `bg-primary`. This creates a subtle inconsistency and confuses the naming convention.

### LOW — `font-semibold` vs `font-bold` on section headings
Section `<h3>` elements inside tab content alternate between `font-semibold` (most occurrences in `product.$slug.tsx`) and `font-bold` (some occurrences in `setting-reviews.$slug.tsx`). Same semantic level, inconsistent weight.

### LOW — `rounded` (bare) in one FAQ component
`src/routes/product.$slug.tsx:76`: `className="border rounded-lg overflow-hidden"` on the FAQ container, but the button inside at the same file uses a bare `rounded` in one place and `rounded-lg` elsewhere.

### LOW — Hard-coded `#00E5A0` hex in SVG
`src/components/SiteHeader.tsx:38–39`: teal candle colour and `src/routes/index.tsx:95,103,114` chart SVG use `"#00E5A0"` literals instead of referencing `--primary`. If the brand primary changes, the SVG art does not update.

---

## 4. Proposed Token Set for Top10EA

### 4.1 Colours

#### Brand palette

| Token name | Hex | OKLCH | Usage intent |
|---|---|---|---|
| `--color-brand-primary` | `#00C98A` | `oklch(0.78 0.17 160)` | Primary CTA, active states, ring — slightly deeper than current for better AA contrast on navy |
| `--color-brand-primary-fg` | `#061320` | `oklch(0.10 0.03 243)` | Text/icons on primary buttons |
| `--color-brand-accent` | `#00E5A0` | `oklch(0.83 0.18 160)` | Positive numbers (gain), chart highlights, decorative glows — current teal kept as accent |
| `--color-brand-accent-fg` | `#061320` | — | Text on accent surfaces |

#### Surfaces (original proposal; current values are in 1.1 and section 7)

| Token name | Hex approx | OKLCH | Usage intent |
|---|---|---|---|
| `--color-bg` | `#0A1628` | `oklch(0.12 0.03 243)` | Page background |
| `--color-surface` | `#0F2035` | `oklch(0.16 0.04 243)` | Cards, popovers |
| `--color-surface-raised` | `#152840` | `oklch(0.20 0.04 243)` | Hover state, secondary/muted surfaces |
| `--color-border` | `#1E3550` | `oklch(0.24 0.05 240)` | All dividers and borders |
| `--color-border-subtle` | opacity 40% of `--color-border` | — | Low-emphasis dividers (header/footer border) |

#### Text

| Token name | OKLCH | Usage intent |
|---|---|---|
| `--color-text` | `oklch(0.97 0.005 240)` | Primary body text |
| `--color-text-muted` | `oklch(0.57 0.04 240)` | Secondary/helper text |
| `--color-text-disabled` | `oklch(0.40 0.03 240)` | Placeholder, disabled states |

#### Semantic

| Token name | Hex approx | Usage intent |
|---|---|---|
| `--color-success` | `#00C98A` | Positive confirmation (same as brand primary) |
| `--color-warning` | `#F5A623` | Caution notices |
| `--color-error` | `#E05252` | Destructive actions, error states |
| `--color-info` | `#4A9EF5` | Informational callouts |

### 4.2 Typography

| Role | Font family | Weight | Size token |
|---|---|---|---|
| Display (headings h1–h4) | Space Grotesk | 700 | see scale |
| Body | DM Sans | 400 / 500 | see scale |
| Mono (code) | system-ui mono stack | 400 | `text-xs` |

#### Type scale

| Token | Size | Line height | Use |
|---|---|---|---|
| `--text-xs` | 12px | 1.5 | Badges, captions, footnotes, metadata |
| `--text-sm` | 14px | 1.5 | Nav, helper text, filter labels, table cells |
| `--text-base` | 16px | 1.75 | Body copy, markdown paragraphs |
| `--text-lg` | 18px | 1.6 | Prices, prominent secondary content |
| `--text-xl` | 20px | 1.5 | Tab section headings, card titles |
| `--text-2xl` | 24px | 1.3 | Section headings on content pages |
| `--text-3xl` | 30px | 1.2 | Home section titles |
| `--text-4xl` | 36px | 1.1 | Page `<h1>` |
| `--text-hero` | 52px | 1.05 | Hero headline only |

### 4.3 Spacing (4px base grid)

| Token | Value | Named step |
|---|---|---|
| `--space-1` | 4px | xs |
| `--space-2` | 8px | sm |
| `--space-3` | 12px | md |
| `--space-4` | 16px | — (default px-4 horizontal gutter) |
| `--space-5` | 20px | — |
| `--space-6` | 24px | lg |
| `--space-8` | 32px | xl |
| `--space-10` | 40px | 2xl |
| `--space-12` | 48px | section-sm |
| `--space-16` | 64px | section-md |
| `--space-24` | 96px | section-lg (hero only) |

### 4.4 Border Radius

Keep the current `--radius: 0.625rem` base. Document named steps:

| Token | Computed | Intent |
|---|---|---|
| `--radius-none` | 0 | — |
| `--radius-sm` | 6px | Table cells, code blocks |
| `--radius-md` | 8px | Form inputs, filter selects |
| `--radius-lg` | 10px | Standard tiles and containers |
| `--radius-xl` | 14px | Stat tiles, gallery images |
| `--radius-2xl` | 18px | Cards, main sections |
| `--radius-full` | 9999px | Buttons, badges, chips |

### 4.5 Shadows

| Token | Value | Intent |
|---|---|---|
| `--shadow-sm` | `0 1px 3px rgba(0,0,0,0.3)` | Subtle elevation |
| `--shadow-md` | `0 4px 12px rgba(0,0,0,0.4)` | Hovered cards (replace `shadow-md`) |
| `--shadow-brand` | `0 8px 32px -8px oklch(0.83 0.18 160 / 20%)` | Hovered product cards (replace arbitrary value) |
| `--shadow-brand-lg` | `0 20px 40px -20px oklch(0.83 0.18 160 / 45%)` | Primary CTA glow (replace `shadow-gold`) |

---

## 5. Prioritised Inconsistencies to Resolve

Listed by impact on correctness, trust, and maintainability:

### ~~Priority 1 — Rebrand: remove all ForexEA360 references~~ DONE (2026-11-30)
`src/config/brand.ts` created. All ForexEA360 strings replaced. Header/footer wordmark uses brand PNG. Zero grep hits in `src/`.

### Priority 2 — Extract shared `FaqList` (DONE 2026-12-28) and `MarkdownRenderer` components
Move the two duplicated components into `src/components/FaqList.tsx` and `src/components/MarkdownRenderer.tsx`. Eliminates three copies of `FaqList` (with their minor spacing drift) and two copies of the ReactMarkdown component map. Any future fix or feature applies once.

### Priority 3 — Replace arbitrary shadow values with tokens
Replace `hover:shadow-[0_8px_32px_-8px_rgba(0,229,160,0.2)]` on `ProductCard` and `hover:shadow-md` on `ReviewCard` with a single `--shadow-brand` token applied consistently to all hoverable cards.

### Priority 4 — Rename `bg-gold` / `text-gold` / `shadow-gold` utilities
Rename to `bg-brand-gradient` / `text-brand-gradient` / `shadow-brand-lg` to match the actual teal palette. Update the single usage in `cart.tsx`.

### Priority 5 — Alias `--gain` to `--primary` or document the distinction
If positive financial numbers should always match the brand primary, alias `--gain: var(--primary)`. If they may diverge (e.g. a green for gains vs teal for brand), document the intent and assign a distinct value now.

### Priority 6 — Document section padding rhythm
Decide on a two-step pattern: `py-12` for content sections and `py-24` for hero/feature sections. Audit and normalise all `py-*` values on `<section>` elements against this scale.

### Priority 7 — Normalise heading font weight inside tabs
Audit all `font-semibold` / `font-bold` on `<h3>` and `<h4>` elements inside tab content across `product.$slug.tsx` and `setting-reviews.$slug.tsx`. Pick one weight per heading level and apply consistently.

---

## Appendix: Component Checklist (gaps vs EA review-site needs)

The following components exist in shadcn/ui but are not yet wired into product-facing pages. They are candidates for the Top10EA build-out:

| Needed for Top10EA | shadcn/ui available | Custom needed |
|---|---|---|
| Score/rating badge | `badge` | Extend with numeric score styling |
| Filter bar (desktop sticky) | `select`, `input` | Wrapper component with sticky behaviour |
| Comparison table | `table` | Layout component |
| Skeleton loading states | `skeleton` | Yes — apply to ProductCard, ReviewCard |
| Breadcrumbs | `breadcrumb` | Wire into product + review routes |
| Toast notifications | `sonner` (already used) | — |
| Risk/disclosure callout | — | New `Callout` component needed |
| Affiliate disclosure banner | — | New `AffiliateDisclosure` component needed |
| Sticky mobile CTA bar | — | New `StickyCtaBar` component needed |

---

## 6. Homepage redesign additions (2026-12-03, A-05)

> Replaced by section 7. Kept for history.

**Logo sizes** (dark PNG only, `BRAND.logo` 930x268; 2x-safe max CSS height 134 px): header 40 px (mobile) / 48 px (lg); hero `h-20` (80 px) at 375 / `lg:h-28` (112 px); footer 40 px. Hero logo is eager + `fetchPriority="high"`, alt = brand name.

**Hero** (`src/components/home/HomeHero.tsx`): logo, H1 = `BRAND.tagline`, sub, search (`GET /tools?q=`, label "Search Expert Advisors"), single filled primary CTA "Browse Expert Advisors", `categories` slot, `widget` slot (right column at lg, stacked below on mobile). Section padding standard `py-10 lg:py-14`. No "How it works".

**CategoryButtons** (`CategoryButtons.tsx`): pill `min-h-11 rounded-full border-border bg-card text-sm`, hover/focus `border-primary text-primary`; "More categories" pill with `ChevronRight`, `text-primary`; `nav aria-label="Browse by category"`; loading = 4 skeleton pills; empty = renders nothing. Labels `{parent} - {leaf}` are built by the caller.

**EaLogoWidget** (`EaLogoWidget.tsx`): "Top 10 Expert Advisors" panel, 10 tiles in `grid-cols-5`, logo + name only (no price, rating, rank). Missing/broken image swaps to a `bg-secondary` initial tile. Loading = 10 skeletons; empty = renders nothing. Testids `ea-widget`, `ea-widget-item`.

**Badge rules:** label "Myfxbook gain" for growth; red `-X%` badge stays static.

**Motion rules:** colour/border transitions only; lifts and glows wrapped in `motion-safe:`; no pulsing, auto-scroll or counters; global `prefers-reduced-motion` rule in `styles.css`.

**Changelog 2026-12-03:** added `components/home/*` (HomeHero, CategoryButtons, EaLogoWidget), global reduced-motion rule, section 6 docs.

---

## 7. Homepage v2 and light theme (2026-12-27)

Replaces section 6: `HomeHero`, `CategoryButtons` and `EaLogoWidget` are removed.

**Themes** (`styles.css`): dark is `:root`, light is the class `light` on `<html>`. `THEME_SCRIPT` (`src/lib/theme.ts`) sets it before the first paint: saved choice (`top10ea-theme`) first, else the device setting. The header button switches it. Use tokens for every colour; use `light:` only when a fixed colour fails contrast on light. `.theme-dark` keeps a block dark inside the light theme (footer, low drawdown). Dark `--background`, `--card`, `--muted-foreground` and related surfaces moved to the v2 palette.

**New tokens:** `--hero`, `--mint` (place 1, closing band), `--step`, `--step-open`, `--loss` (drawdown bars), `--deep` (low drawdown ground).

**Sections** (`components/home/*`): `HomeStairs` (ten steps, open places shown as open), `HomeRanking` (drop and gain on one scale, 4 sorts), `BestSelling`, `LowDrawdown` (measured drawdown only, up to 25%), `LatestTools`, `ScoreExplained` (uses `SCORE_WEIGHTS`), `ToolFinder`.

**Best selling:** the first 5 tools of the "Best Selling" category, picked and ordered in the store admin (EA Categories); hidden while that category is off or empty. Fill it from real WooCommerce sales, never with a guess.

**Trust:** `RiskWarning` sits above the products in every section that has Buy buttons.

---

## 8. All other pages (2026-12-28)

Same tokens and shapes as section 7. Shared parts live in `src/components/PageParts.tsx`: button and chip classes, `Crumbs`, `PageHero`, `ClosingBand`, `DeepBand`, `FaqList`, `FactTable`, `Figures`, `CardFigures` and `FiguresNote` (the five live figures), `MessagePage`. Use these before writing new markup.

| Page | Built from |
|---|---|
| Shop, categories, pairs | `ListingPage` / `ListingView`, `ProductCard`, `RankedProductRow`, `ProductRow` |
| Product | `product.$slug.tsx`; the old tabs are now sections on one page |
| Live ranking and live result | `SignalRankings`, `SignalGrowth` |
| Setting reviews | `setting-reviews.*`; `lib/mdTable.ts` reads the inputs out of the guide's tables |
| Bundles and memberships | `OfferLayouts`, `OfferCard`, `PlanSelector` (still switched off by `OFFER_PAGES_ENABLED`) |
| Legal | `InfoPage` |
| 404 and errors | `MessagePage`; `defaultErrorComponent` in `router.tsx` covers every route without its own |

**Rules**
- Live figures always use the same five names and order: Monthly gain, Max DD, Gain, Profit factor, Days in history. They come from `FIGURES` in `lib/home.ts`. Unknown values say n/a. Max DD text uses `text-loss-ink`.
- A tool with no scored signal says so. Never fill the gap with a guess.
- Error screens use plain words. The technical message goes to the console only.
- Pictures inside markdown are `<span>` wrappers, because a `<figure>` in a `<p>` breaks hydration.
- `optionalRankings()` runs after the page's own data and is capped, so a slow ranking never blocks a page.
