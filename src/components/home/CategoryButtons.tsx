import { ChevronRight } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { focusRing } from "./focus";

export interface CategoryButtonItem {
  /** Already formatted by the caller, e.g. "Forex EA - Meta Trader 4". */
  label: string;
  /** Site path from the API, e.g. "/forex-ea/meta-trader-4". */
  to: string;
}

interface Props {
  items: CategoryButtonItem[];
  moreHref?: string;
  loading?: boolean;
}

const pill = `inline-flex min-h-11 items-center gap-1 rounded-full border border-border bg-card px-4 py-2 text-sm font-medium transition-colors hover:border-primary hover:text-primary ${focusRing}`;

export function CategoryButtons({ items, moreHref, loading }: Props) {
  if (loading) {
    return (
      <div
        className="flex flex-wrap gap-2"
        data-testid="category-buttons-loading"
        aria-hidden="true"
      >
        {[0, 1, 2, 3].map((i) => (
          <Skeleton key={i} className="h-11 w-32 rounded-full" />
        ))}
      </div>
    );
  }
  if (items.length === 0) return null;
  return (
    <nav aria-label="Browse by category" data-testid="category-buttons">
      <ul className="flex flex-wrap gap-2">
        {items.map((c) => (
          <li key={c.to}>
            <a href={c.to} className={`${pill} text-foreground`} data-testid="category-button">
              {c.label}
            </a>
          </li>
        ))}
        {moreHref && (
          <li>
            <a href={moreHref} className={`${pill} text-primary`} data-testid="category-more">
              More categories
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </a>
          </li>
        )}
      </ul>
    </nav>
  );
}
