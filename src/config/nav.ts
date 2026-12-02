export interface NavChild {
  label: string;
  href: string;
}

export interface NavItem {
  label: string;
  /** Omit for group parents: they are not pages (spec section 4). */
  href?: string;
  children?: NavChild[];
  /** true = not rendered (P2/P3 items, or inactive items from the API). */
  hidden?: boolean;
}

const mt = (base: string, mt4: string, mt5: string): NavChild[] => [
  { label: mt4, href: `${base}/mt4` },
  { label: mt5, href: `${base}/mt5` },
];

/** Order and labels are fixed by the request; fallback seed values for API-fed labels. */
export const NAV_ITEMS: NavItem[] = [
  { label: "All Tools", href: "/tools" },
  {
    label: "Currency Pairs",
    children: ["XAUUSD", "BTCUSD", "EURUSD", "GBPUSD", "AUDCAD", "XAGUSD"].map((p) => ({
      label: p,
      href: `/pairs/${p.toLowerCase()}`,
    })),
  },
  { label: "Forex EA", children: mt("/forex-ea", "Meta Trader 4", "Meta Trader 5") },
  { label: "Forex Indicator", children: mt("/forex-indicator", "MT4 Indicator", "MT5 Indicator") },
  { label: "Low Drawdown EA", children: mt("/low-drawdown-ea", "Meta Trader 4", "Meta Trader 5") },
  { label: "Myfxbook EA", href: "/myfxbook-ea" },
  { label: "Live Signal EA", href: "/live-signal-ea" },
  { label: "Source Code", href: "/source-code" },
  // P2: remove `hidden` when memberships and bundles are ready to launch.
  { label: "Membership", href: "/memberships", hidden: true },
  { label: "EA Bundle", href: "/ea-bundles", hidden: true },
  {
    label: "Blog",
    hidden: true,
    children: [
      { label: "Forex knowledge", href: "/blog/forex-knowledge" },
      { label: "EA settings", href: "/blog/ea-settings" },
      { label: "Backtest review", href: "/blog/backtest-review" },
    ],
  },
  { label: "Contact Us", href: "/contact-us", hidden: true },
  { label: "About Us", href: "/about-us", hidden: true },
];
