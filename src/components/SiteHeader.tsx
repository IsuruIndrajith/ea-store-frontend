import { useEffect, useId, useRef, useState } from "react";
import { Link, useRouterState } from "@tanstack/react-router";
import { ChevronDown, Menu, ShoppingCart, UserRound } from "lucide-react";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { NAV_ITEMS, type NavItem } from "@/config/nav";
import { useCart } from "@/lib/cart";
import { BRAND } from "@/config/brand";

/** Inline SVG candlestick mark used alongside the Top10EA wordmark */
function LogoMark({ size = 34 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 36 36"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      {/* ~300° arc — gap at bottom-right (~4–5 o'clock) */}
      <circle
        cx="18"
        cy="18"
        r="13.5"
        stroke="white"
        strokeWidth="1.9"
        fill="none"
        strokeDasharray="72 13"
        strokeDashoffset="21"
        strokeLinecap="round"
      />
      {/* Candle 1 — bearish, low-left */}
      <line x1="8.5"  y1="27"   x2="8.5"  y2="22"  stroke="rgba(255,255,255,0.55)" strokeWidth="1.3" strokeLinecap="round" />
      <rect x="7"    y="22.5"  width="3" height="3"   fill="rgba(255,255,255,0.55)" rx="0.4" />
      {/* Candle 2 — bullish */}
      <line x1="13"   y1="25"   x2="13"   y2="20"  stroke="rgba(255,255,255,0.75)" strokeWidth="1.3" strokeLinecap="round" />
      <rect x="11.5" y="20.5"  width="3" height="3.5" fill="rgba(255,255,255,0.75)" rx="0.4" />
      {/* Candle 3 — bullish */}
      <line x1="17.5" y1="22.5" x2="17.5" y2="17"  stroke="rgba(255,255,255,0.85)" strokeWidth="1.3" strokeLinecap="round" />
      <rect x="16"   y="17.5"  width="3" height="4"   fill="none" stroke="rgba(255,255,255,0.85)" strokeWidth="1.1" rx="0.4" />
      {/* Candle 4 — teal, bullish, tallest */}
      <line x1="22.5" y1="20"   x2="22.5" y2="13"  stroke="#00E5A0" strokeWidth="1.3" strokeLinecap="round" />
      <rect x="21"   y="13.5"  width="3" height="5.5" fill="#00E5A0" rx="0.4" />
    </svg>
  );
}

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
    <Link to={href as "/"} activeOptions={{ exact: true }} className={className} {...(rest as object)} />
  );
}

const topCls = `inline-flex h-9 items-center rounded-md px-3 text-sm font-medium transition-colors hover:bg-accent hover:text-foreground ${focusRing}`;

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
              className={`flex min-h-[36px] items-center whitespace-nowrap rounded px-3 text-sm hover:bg-accent ${focusRing} ${isActive(c.href) ? "text-primary font-semibold" : "text-popover-foreground"}`}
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
            src="/brand/top10ea.com_logo_dark-removebg-preview.png"
            alt={BRAND.name}
            height={34}
            className="h-[34px] w-auto"
          />
        </Link>

        <div className="flex items-center gap-2">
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
                  <DesktopGroup item={item} active={groupActive(item)} isActive={isActive} current={current} />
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

export function SiteFooter() {
  return (
    <footer className="mt-24 border-t border-border/40">
      <div className="mx-auto max-w-7xl px-4 py-10">
        <div className="mb-6 flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <Link to="/" className="flex items-center gap-2 select-none">
            <img
              src="/brand/top10ea.com_logo_dark-removebg-preview.png"
              alt={BRAND.name}
              height={28}
              className="h-7 w-auto"
            />
          </Link>
          <nav className="flex flex-wrap gap-6 text-sm text-muted-foreground">
            <Link to="/shop" className="transition hover:text-primary">
              Expert Advisors
            </Link>
            <Link to="/setting-reviews" className="transition hover:text-primary">
              Setting Reviews
            </Link>
            <Link to="/shop" className="transition hover:text-primary">
              Guides
            </Link>
            <Link to="/shop" className="transition hover:text-primary">
              Reviews
            </Link>
            <Link to="/cart" className="transition hover:text-primary">
              Cart
            </Link>
            <Link to="/account" className="transition hover:text-primary">
              Account
            </Link>
          </nav>
        </div>
        <p className="text-xs text-muted-foreground">
          Trading forex involves significant risk and may not be suitable for everyone.
          Past performance does not guarantee future results. &nbsp;{BRAND.copyright}
        </p>
      </div>
    </footer>
  );
}
