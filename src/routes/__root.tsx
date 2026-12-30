import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  Outlet,
  Link,
  createRootRouteWithContext,
  useRouter,
  HeadContent,
  Scripts,
  type ErrorComponentProps,
  
} from "@tanstack/react-router";
import { useEffect, type ReactNode } from "react";


import appCss from "../styles.css?url";
import { isProdSite, NOINDEX_ALL } from "@/lib/seo";
import { THEME_SCRIPT } from "@/lib/theme";
import { reportLovableError } from "../lib/lovable-error-reporting";
import { CartProvider } from "@/lib/cart";
import { btnPrimary, btnSoft, MessagePage } from "@/components/PageParts";
import { SiteHeader, SiteFooter } from "@/components/SiteHeader";
import { Toaster } from "@/components/ui/sonner";
import { NAV_ITEMS } from "@/config/nav";
import { buildNavItems } from "@/lib/nav-api";
import { eaCategoriesQuery, currencyPairsQuery, withCap } from "@/lib/api";

function NotFoundComponent() {
  return (
    <MessagePage
      heading="This page is missing"
      text="The link may be old, or the tool may no longer be listed."
    >
      <Link to="/tools" className={btnPrimary}>
        See all tools
      </Link>
      <Link to="/" className={btnSoft}>
        Go to the homepage
      </Link>
    </MessagePage>
  );
}

export function ErrorComponent({ error, reset }: ErrorComponentProps) {
  console.error(error);
  const router = useRouter();
  useEffect(() => {
    reportLovableError(error, { boundary: "tanstack_root_error_component" });
  }, [error]);

  return (
    <MessagePage
      heading="We could not load this page"
      text="Our store did not answer in time. Your cart is safe."
      missing={4}
    >
      <button
        type="button"
        onClick={() => {
          router.invalidate();
          reset();
        }}
        className={btnPrimary}
      >
        Try again
      </button>
      {/* Plain links: a full page load also clears a broken client state. */}
      <a href="/contact-us" className={btnSoft}>
        Contact us
      </a>
    </MessagePage>
  );
}

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  // Header labels come from the API; a failure falls back to the NAV_ITEMS seed (never blocks the page).
  loader: async ({ context }) => {
    const [cats, pairs] = await Promise.all([
      withCap(context.queryClient.ensureQueryData(eaCategoriesQuery())),
      withCap(context.queryClient.ensureQueryData(currencyPairsQuery())),
    ]);
    return { navItems: buildNavItems(NAV_ITEMS, cats, pairs) };
  },
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { title: "Top10EA.com | Top Forex EAs, Ranked and Reviewed" },
      { name: "description", content: "Browse, test and run Forex Expert Advisors for MT4 and MT5. Professional EAs, indicators and trading tools." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      ...(isProdSite() ? [] : [{ name: "robots", content: NOINDEX_ALL }]),
    ],
    links: [
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
      { rel: "stylesheet", href: "https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700&family=Space+Grotesk:wght@500;600;700&display=swap" },
      {
        rel: "stylesheet",
        href: appCss,
      },
      { rel: "icon", href: "/favicon.ico", type: "image/x-icon" },
    ],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});

function RootShell({ children }: { children: ReactNode }) {
  return (
    // The theme script adds a class before React starts.
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
        <HeadContent />
      </head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  );
}

function RootComponent() {
  const { queryClient } = Route.useRouteContext();
  const { navItems } = Route.useLoaderData();

  return (
    <QueryClientProvider client={queryClient}>
      <CartProvider>
        <SiteHeader items={navItems} />
        <main>
          <Outlet />
        </main>
        <SiteFooter />
        <Toaster />
      </CartProvider>
    </QueryClientProvider>
  );
}
