import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { Skeleton } from "@/components/ui/skeleton";
import { focusRing } from "./focus";

export interface EaLogoWidgetItem {
  name: string;
  slug: string;
  thumbnail_url: string | null;
}

interface Props {
  items: EaLogoWidgetItem[];
  loading?: boolean;
}

function Logo({ item, eager }: { item: EaLogoWidgetItem; eager: boolean }) {
  const [broken, setBroken] = useState(false);
  if (!item.thumbnail_url || broken) {
    return (
      <span
        aria-hidden="true"
        className="grid aspect-square w-full place-items-center rounded-xl bg-secondary font-display text-2xl text-primary"
      >
        {item.name.trim().charAt(0).toUpperCase()}
      </span>
    );
  }
  return (
    <img
      src={item.thumbnail_url}
      alt=""
      width={96}
      height={96}
      loading={eager ? "eager" : "lazy"}
      onError={() => setBroken(true)}
      className="aspect-square w-full rounded-xl object-cover"
    />
  );
}

export function EaLogoWidget({ items, loading }: Props) {
  if (!loading && items.length === 0) return null;
  const tiles = items.slice(0, 10);
  return (
    <section
      aria-labelledby="ea-widget-title"
      data-testid="ea-widget"
      className="rounded-2xl border border-border/60 bg-card p-4 lg:p-6"
    >
      <div className="mb-4 flex items-center justify-between gap-2">
        <h2 id="ea-widget-title" className="font-display text-base">
          Top 10 Expert Advisors
        </h2>
        <a
          href="/tools"
          className={`inline-flex min-h-11 items-center rounded-md text-sm text-primary hover:underline ${focusRing}`}
        >
          View all
        </a>
      </div>
      <ul className="grid grid-cols-3 sm:grid-cols-5 gap-2 lg:gap-3">
        {loading
          ? Array.from({ length: 10 }, (_, i) => (
              <li key={i} aria-hidden="true">
                <Skeleton className="aspect-square w-full rounded-xl" />
              </li>
            ))
          : tiles.map((it, i) => (
              <li key={it.slug}>
                <Link
                  to="/product/$slug"
                  params={{ slug: it.slug }}
                  search={{ preview_token: undefined }}
                  aria-label={it.name}
                  data-testid="ea-widget-item"
                  className={`flex min-h-11 min-w-11 flex-col gap-1 rounded-xl transition-colors hover:text-primary ${focusRing}`}
                >
                  <Logo item={it} eager={i < 5} />
                  <span className="line-clamp-2 text-xs lg:text-sm">{it.name}</span>
                </Link>
              </li>
            ))}
      </ul>
    </section>
  );
}
