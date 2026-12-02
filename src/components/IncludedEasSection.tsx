import { IncludedEaCard, type IncludedEa } from "@/components/IncludedEaCard";
import type { OfferType } from "@/components/OfferCard";

/** Always rendered, including at 0 items (empty state). */
export function IncludedEasSection({ type, eas }: { type: OfferType; eas: IncludedEa[] }) {
  const n = eas.length;
  return (
    <section className="mt-10" aria-labelledby="included-h" data-testid="included-eas">
      <h2 id="included-h" className="text-2xl font-bold">
        Included EAs
      </h2>
      {n === 0 ? (
        <p
          data-testid="included-empty"
          className="mt-4 rounded-xl border border-border/60 bg-card p-4 text-muted-foreground"
        >
          {`No EAs from this ${type} are listed on the site right now.`}
        </p>
      ) : (
        <>
          <p className="mt-1 text-sm text-muted-foreground">
            {n === 1 ? "Includes 1 EA" : `Includes ${n} EAs`}
          </p>
          <ul className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3" data-testid="offer-items">
            {eas.map((ea) => (
              <li key={ea.slug}>
                <IncludedEaCard ea={ea} />
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}
