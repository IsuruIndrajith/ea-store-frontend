import { wrapCls } from "@/components/home/shared";
import { endCls } from "@/components/PageParts";
import { Skeleton } from "@/components/ui/skeleton";

/** Detail pending state: title band with buy block, 4 tools. */
export function OfferDetailSkeleton() {
  return (
    <div data-testid="offer-detail-skeleton" aria-busy="true">
      <div className="bg-hero">
        <div className={`${wrapCls} grid gap-10 py-12 lg:grid-cols-[1.2fr_1fr]`}>
          <div>
            <Skeleton className="h-14 w-3/4" />
            <Skeleton className="mt-5 h-5 w-full" />
          </div>
          <Skeleton className="h-72 w-full rounded-[20px]" />
        </div>
      </div>
      <div className={`${wrapCls} ${endCls} grid grid-cols-2 gap-6 pt-14 lg:grid-cols-4`}>
        {[0, 1, 2, 3].map((i) => (
          <Skeleton key={i} className="aspect-square w-full rounded-2xl" />
        ))}
      </div>
      <span className="sr-only" role="status">
        Loading
      </span>
    </div>
  );
}
