import type { ReactNode } from "react";
import { Search } from "lucide-react";
import { focusRing } from "./focus";

interface Props {
  /** BRAND.logo plus alt text (BRAND.name). Never render above 134 px high (2x-safe). */
  logo: { src: string; width: number; height: number; alt: string };
  /** BRAND.tagline */
  title: string;
  /** Slot for <CategoryButtons />. */
  categories?: ReactNode;
  /** Slot for <EaLogoWidget />. */
  widget?: ReactNode;
}

export function HomeHero({ logo, title, categories, widget }: Props) {
  return (
    <section
      data-testid="home-hero"
      className="bg-background py-10 lg:py-14"
      style={{
        backgroundImage:
          "radial-gradient(60% 80% at 20% 0%, color-mix(in oklab, var(--primary) 10%, transparent), transparent)",
      }}
    >
      <div className="mx-auto grid max-w-7xl gap-8 px-4 lg:grid-cols-2 lg:items-start lg:gap-12">
        <div className="flex flex-col items-start gap-5">
          <img
            src={logo.src}
            alt={logo.alt}
            width={logo.width}
            height={logo.height}
            loading="eager"
            fetchPriority="high"
            className="h-20 w-auto max-w-full lg:h-28"
          />
          <h1 className="font-display text-3xl lg:text-5xl">{title}</h1>
          <p className="text-base text-muted-foreground lg:text-lg">
            Compare Expert Advisors for MT4 and MT5 by strategy, pair and price.
          </p>
          <form action="/tools" method="get" role="search" className="flex w-full max-w-xl gap-2">
            <label htmlFor="home-search" className="sr-only">
              Search Expert Advisors
            </label>
            <input
              id="home-search"
              name="q"
              type="search"
              placeholder="Search Expert Advisors"
              className={`min-h-11 min-w-0 flex-1 rounded-lg border border-border bg-card px-3 text-base text-foreground placeholder:text-muted-foreground ${focusRing}`}
            />
            <button
              type="submit"
              aria-label="Search"
              className={`grid min-h-11 min-w-11 place-items-center rounded-lg border border-border bg-card text-foreground transition-colors hover:border-primary hover:text-primary ${focusRing}`}
            >
              <Search className="h-5 w-5" aria-hidden="true" />
            </button>
          </form>
          <a
            href="/tools"
            data-testid="home-cta"
            className={`inline-flex min-h-11 items-center rounded-lg bg-primary px-6 font-semibold text-primary-foreground transition-colors hover:bg-primary/90 ${focusRing}`}
          >
            Browse Expert Advisors
          </a>
          {categories}
        </div>
        {widget}
      </div>
    </section>
  );
}
