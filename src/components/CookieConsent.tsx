import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { focusRing } from "@/components/home/focus";
import { btnSoft, linkCls } from "@/components/PageParts";
import { BRAND } from "@/config/brand";
import { isProdSite } from "@/lib/seo";

/** Set only in .env.production, so local and staging visits are never counted. */
const GA_ID: string | undefined = isProdSite() ? import.meta.env["VITE_GA_ID"] : undefined;
const CONSENT_KEY = "top10ea-analytics";

type AnalyticsWindow = { dataLayer?: unknown[]; [gaDisable: `ga-disable-${string}`]: boolean };

function startAnalytics(id: string) {
  const w = window as unknown as AnalyticsWindow;
  w[`ga-disable-${id}`] = false;
  if (w.dataLayer) return;
  const layer: unknown[] = (w.dataLayer = []);
  const gtag: (...args: unknown[]) => void = function () {
    // eslint-disable-next-line prefer-rest-params -- Google reads Arguments objects, not arrays
    layer.push(arguments);
  };
  gtag("js", new Date());
  gtag("config", id);
  const script = document.createElement("script");
  script.async = true;
  script.src = `https://www.googletagmanager.com/gtag/js?id=${id}`;
  document.head.append(script);
}

function stopAnalytics(id: string) {
  (window as unknown as AnalyticsWindow)[`ga-disable-${id}`] = true;
  for (const cookie of document.cookie.split("; ")) {
    const name = cookie.split("=")[0]!;
    if (!name.startsWith("_ga")) continue;
    document.cookie = `${name}=; path=/; max-age=0`;
    document.cookie = `${name}=; path=/; max-age=0; domain=${BRAND.domain}`;
  }
}

/** "Cookie settings" button and the banner. Google Analytics loads only after Accept. */
export function CookieConsent() {
  // Closed on the server: the saved choice is only known in the browser.
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!GA_ID) return;
    let saved: string | null = null;
    try {
      saved = localStorage.getItem(CONSENT_KEY);
    } catch {
      // storage blocked: ask again on each visit
    }
    if (saved === "yes") startAnalytics(GA_ID);
    else if (saved !== "no") setOpen(true);
  }, []);

  if (!GA_ID) return null;

  const choose = (choice: "yes" | "no") => {
    try {
      localStorage.setItem(CONSENT_KEY, choice);
    } catch {
      // storage blocked: the choice holds until the page is reloaded
    }
    (choice === "yes" ? startAnalytics : stopAnalytics)(GA_ID);
    setOpen(false);
  };

  return (
    <>
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen(true)}
        className={`mt-2 inline-flex min-h-11 items-center rounded-sm text-sm text-muted-foreground transition hover:text-primary ${focusRing}`}
      >
        Cookie settings
      </button>
      {open && (
        <section
          aria-label="Cookie choice"
          data-testid="cookie-banner"
          className="fixed inset-x-0 bottom-0 z-50 border-t border-border bg-card px-4 pt-4"
          style={{ paddingBottom: "max(1rem, env(safe-area-inset-bottom))" }}
        >
          <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-x-10 gap-y-4">
            <p className="max-w-[44em] flex-[1_1_20rem] text-pretty">
              Can we use Google Analytics cookies to see which pages people visit? They stay off
              unless you accept. Read our{" "}
              <Link to="/privacy-policy" className={linkCls}>
                Privacy Policy
              </Link>
              .
            </p>
            <div className="grid w-full grid-cols-2 gap-3 sm:w-auto">
              <button type="button" onClick={() => choose("no")} className={btnSoft}>
                Decline
              </button>
              <button type="button" onClick={() => choose("yes")} className={btnSoft}>
                Accept
              </button>
            </div>
          </div>
        </section>
      )}
    </>
  );
}
