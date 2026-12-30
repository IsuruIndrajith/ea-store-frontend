import { useEffect, useId, useRef, useState } from "react";
import { Link, useRouterState } from "@tanstack/react-router";
import { ChevronDown, Contrast, Menu, ShoppingCart, UserRound } from "lucide-react";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { CookieConsent } from "@/components/CookieConsent";
import { RISK_WARNING_TEXT } from "@/components/RiskWarning";
import { NAV_ITEMS, type NavItem } from "@/config/nav";
import { useCart } from "@/lib/cart";
import { BRAND } from "@/config/brand";
import { THEME_KEY } from "@/lib/theme";

export interface SiteHeaderProps {
  /** Defaults to the P1 config; dev-frontend may pass API-fed labels. */
  items?: NavItem[];
  /** Defaults to the router pathname; pass explicitly in previews/tests. */
  currentPath?: string;
}

const norm = (p: string) => (p.length > 1 ? p.replace(/\/+$/, "") : p);
const focusRing =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background";
const iconBtn = `grid h-11 w-11 place-items-center rounded-lg border border-border/60 text-muted-foreground transition hover:border-primary hover:text-primary ${focusRing}`;

function NavLink({ href, className, ...rest }: React.ComponentProps<"a"> & { href: string }) {
  // Link `to` is typed to registered routes; nav hrefs come from config/API data.
  return (
    <Link
      to={href as "/"}
      activeOptions={{ exact: true }}
      className={className}
      {...(rest as object)}
    />
  );
}

/** The theme lives as a class on <html>, so this needs no React state (and no hydration step). */
function toggleTheme() {
  const theme = document.documentElement.classList.toggle("light") ? "light" : "dark";
  try {
    localStorage.setItem(THEME_KEY, theme);
  } catch {
    // Storage blocked: the choice lasts for this page view only.
  }
}

const topCls = `inline-flex h-9 items-center rounded-md px-2 text-sm font-medium transition-colors hover:bg-accent hover:text-foreground ${focusRing}`;

/** Disclosure dropdown: links stay in the DOM (crawlable) and are hidden while closed. */
function DesktopGroup({
  item,
  active,
  isActive,
  current,
}: {
  item: NavItem;
  active: boolean;
  isActive: (href?: string) => boolean;
  current: (href?: string) => "page" | undefined;
}) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const btn = useRef<HTMLButtonElement>(null);
  const id = useId();

  useEffect(() => {
    if (!open) return;
    const away = (e: PointerEvent) => !root.current?.contains(e.target as Node) && setOpen(false);
    document.addEventListener("pointerdown", away);
    return () => document.removeEventListener("pointerdown", away);
  }, [open]);

  return (
    <div
      ref={root}
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}
      onBlur={(e) => !root.current?.contains(e.relatedTarget as Node) && setOpen(false)}
      onKeyDown={(e) => {
        if (e.key === "Escape" && open) {
          setOpen(false);
          btn.current?.focus();
        }
      }}
    >
      <button
        ref={btn}
        type="button"
        aria-expanded={open}
        aria-controls={id}
        // detail 0 = keyboard activation toggles; a mouse click keeps the hover-opened menu open
        onClick={(e) => setOpen(e.detail === 0 ? !open : true)}
        className={`${topCls} gap-1 ${active ? "text-primary font-semibold" : "text-muted-foreground"}`}
      >
        {item.label}
        <ChevronDown
          className={`h-3 w-3 transition ${open ? "rotate-180" : ""}`}
          aria-hidden="true"
        />
      </button>
      <ul
        id={id}
        hidden={!open}
        className="absolute left-0 top-full z-50 min-w-48 rounded-md border border-border bg-popover p-1 shadow-lg"
      >
        {item.children!.map((c) => (
          <li key={c.href}>
            <NavLink
              href={c.href}
              aria-current={current(c.href)}
              className={`flex min-h-11 items-center whitespace-nowrap rounded px-3 text-sm hover:bg-accent ${focusRing} ${isActive(c.href) ? "text-primary font-semibold" : "text-popover-foreground"}`}
            >
              {c.label}
            </NavLink>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function SiteHeader({ items = NAV_ITEMS, currentPath }: SiteHeaderProps) {
  const { count } = useCart();
  const routerPath = useRouterState({ select: (s) => s.location.pathname });
  const path = norm(currentPath ?? routerPath);
  const [open, setOpen] = useState(false);
  const visible = items.filter((i) => !i.hidden);
  const isActive = (href?: string) => !!href && norm(href) === path;
  const groupActive = (i: NavItem) => !!i.children?.some((c) => isActive(c.href));
  const current = (href?: string) => (isActive(href) ? ("page" as const) : undefined);
  const activeCls = "text-primary font-semibold";

  return (
    <header
      data-testid="site-header"
      className="sticky top-0 z-40 border-b border-border/40 bg-background/90 backdrop-blur-md"
    >
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-2 px-4">
        <Link to="/" className={`flex items-center gap-2 select-none ${focusRing}`}>
          <img
            src={BRAND.logo.src}
            alt={BRAND.name}
            width={BRAND.logo.width}
            height={BRAND.logo.height}
            className="h-10 w-auto object-contain object-left light:hidden lg:h-12"
          />
          <img
            src={BRAND.logoLight.src}
            alt={BRAND.name}
            width={BRAND.logoLight.width}
            height={BRAND.logoLight.height}
            className="hidden h-10 w-auto object-contain object-left light:block lg:h-12"
          />
        </Link>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={toggleTheme}
            className={iconBtn}
            aria-label="Switch between light and dark mode"
            data-testid="theme-toggle"
          >
            <Contrast className="h-[1.1rem] w-[1.1rem]" />
          </button>
          <Link to="/account" className={iconBtn} aria-label="Account">
            <UserRound className="h-[1.1rem] w-[1.1rem]" />
          </Link>
          <Link to="/cart" className={`relative ${iconBtn}`} aria-label="Cart">
            <ShoppingCart className="h-[1.1rem] w-[1.1rem]" />
            {count > 0 && (
              <span className="absolute -right-2 -top-2 grid h-5 w-5 place-items-center rounded-full bg-primary text-xs font-bold text-primary-foreground">
                {count}
              </span>
            )}
          </Link>

          {/* Mobile / tablet menu */}
          <Sheet open={open} onOpenChange={setOpen}>
            <SheetTrigger
              className={`${iconBtn} lg:hidden`}
              aria-label="Open menu"
              data-testid="nav-hamburger"
            >
              <Menu className="h-5 w-5" />
            </SheetTrigger>
            <SheetContent
              side="right"
              className="w-[85vw] max-w-sm overflow-y-auto p-4 pt-14"
              data-testid="nav-mobile-panel"
            >
              <SheetTitle className="sr-only">Menu</SheetTitle>
              <SheetDescription className="sr-only">Site navigation</SheetDescription>
              <nav aria-label="Main">
                <ul className="flex flex-col">
                  {visible.map((item) => (
                    <li key={item.label} className="border-b border-border/40">
                      {item.children ? (
                        <Collapsible defaultOpen={groupActive(item)}>
                          <CollapsibleTrigger
                            className={`group flex min-h-[44px] w-full items-center justify-between rounded-md px-2 text-left text-base ${focusRing} ${groupActive(item) ? activeCls : "text-muted-foreground"}`}
                          >
                            {item.label}
                            <ChevronDown
                              className="h-4 w-4 transition group-data-[state=open]:rotate-180"
                              aria-hidden="true"
                            />
                          </CollapsibleTrigger>
                          <CollapsibleContent>
                            <ul className="pb-2 pl-4">
                              {item.children.map((c) => (
                                <li key={c.href}>
                                  <NavLink
                                    href={c.href}
                                    aria-current={current(c.href)}
                                    onClick={() => setOpen(false)}
                                    className={`flex min-h-[44px] items-center rounded-md px-2 text-sm ${focusRing} ${isActive(c.href) ? activeCls : "text-muted-foreground hover:text-foreground"}`}
                                  >
                                    {c.label}
                                  </NavLink>
                                </li>
                              ))}
                            </ul>
                          </CollapsibleContent>
                        </Collapsible>
                      ) : (
                        <NavLink
                          href={item.href!}
                          aria-current={current(item.href)}
                          onClick={() => setOpen(false)}
                          className={`flex min-h-[44px] items-center rounded-md px-2 text-base ${focusRing} ${isActive(item.href) ? activeCls : "text-muted-foreground hover:text-foreground"}`}
                        >
                          {item.label}
                        </NavLink>
                      )}
                    </li>
                  ))}
                </ul>
              </nav>
            </SheetContent>
          </Sheet>
        </div>
      </div>

      {/* Desktop nav: second row so 13 items wrap instead of overflowing */}
      <div className="hidden border-t border-border/30 lg:block">
        <nav aria-label="Main" className="mx-auto max-w-7xl px-4 py-1" data-testid="nav-desktop">
          <ul className="flex flex-wrap items-center justify-center gap-x-1 gap-y-1">
            {visible.map((item) => (
              <li key={item.label} className="relative">
                {item.children ? (
                  <DesktopGroup
                    item={item}
                    active={groupActive(item)}
                    isActive={isActive}
                    current={current}
                  />
                ) : (
                  <NavLink
                    href={item.href!}
                    aria-current={current(item.href)}
                    className={`${topCls} ${isActive(item.href) ? activeCls : "text-muted-foreground"}`}
                  >
                    {item.label}
                  </NavLink>
                )}
              </li>
            ))}
          </ul>
        </nav>
      </div>
    </header>
  );
}

const FOOTER_COLUMNS: [string, [string, string][]][] = [
  [
    "Shop",
    [
      ["/tools", "Expert Advisors"],
      ["/setting-reviews", "Setting Reviews"],
      ["/cart", "Cart"],
      ["/account", "Account"],
    ],
  ],
  [
    "Company",
    [
      ["/about-us", "About Us"],
      ["/contact-us", "Contact Us"],
    ],
  ],
  [
    "Legal",
    [
      ["/privacy-policy", "Privacy Policy"],
      ["/terms-and-conditions", "Terms and Conditions"],
      ["/refund-and-returns-policy", "Refund and Returns Policy"],
      ["/dmca-policy", "DMCA Takedown Policy & Report"],
    ],
  ],
];

export function SiteFooter() {
  return (
    <footer className="theme-dark border-t border-border/40 bg-background text-foreground">
      <div className="mx-auto max-w-7xl px-4 py-10">
        <div className="mb-8 grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <Link to="/" className="inline-flex items-center gap-2 select-none">
              <img
                src={BRAND.logo.src}
                alt={BRAND.name}
                width={BRAND.logo.width}
                height={BRAND.logo.height}
                loading="lazy"
                className="h-10 w-auto"
              />
            </Link>
            <p className="mt-3 text-sm text-muted-foreground">{BRAND.tagline}</p>
            <a
              href={`mailto:${BRAND.contact.email}`}
              className="mt-2 inline-flex min-h-11 items-center text-sm text-muted-foreground transition hover:text-primary"
            >
              {BRAND.contact.email}
            </a>
            <a
              href={BRAND.contact.telegramUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex min-h-11 items-center text-sm text-muted-foreground transition hover:text-primary"
            >
              Telegram: {BRAND.contact.telegram} (24/7 support)
            </a>
          </div>
          {FOOTER_COLUMNS.map(([title, links]) => (
            <nav key={title} aria-label={title}>
              <p className="text-sm font-semibold text-foreground">{title}</p>
              <ul className="mt-2 text-sm text-muted-foreground">
                {links.map(([to, label]) => (
                  <li key={to}>
                    <Link
                      to={to as "/"}
                      className="inline-flex min-h-11 items-center transition hover:text-primary"
                    >
                      {label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>
        <p className="text-xs text-muted-foreground">
          <span data-testid="risk-warning">{RISK_WARNING_TEXT}</span> &nbsp;{BRAND.copyright}
        </p>
        <CookieConsent />
      </div>
    </footer>
  );
}
