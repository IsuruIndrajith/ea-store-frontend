import { Skeleton } from "@/components/ui/skeleton";

/** Detail pending state: image, title, buy block, 3 item cards. */
export function OfferDetailSkeleton() {
  return (
    <div
      className="mx-auto max-w-5xl px-4 py-8 sm:py-12"
      data-testid="offer-detail-skeleton"
      aria-busy="true"
    >
      <div className="grid gap-8 md:grid-cols-2">
        <Skeleton className="aspect-square w-full rounded-2xl" />
        <div>
          <Skeleton className="h-9 w-3/4" />
          <Skeleton className="mt-4 h-4 w-full" />
          <Skeleton className="mt-6 h-11 w-full rounded-full" />
        </div>
      </div>
      <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {[0, 1, 2].map((i) => (
          <Skeleton key={i} className="h-28 w-full rounded-xl" />
        ))}
      </div>
      <span className="sr-only" role="status">
        Loading
      </span>
    </div>
  );
}
