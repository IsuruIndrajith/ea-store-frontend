import { IncludedEaCard, type IncludedEa } from "@/components/IncludedEaCard";
import type { OfferType } from "@/components/OfferCard";
import { h2Cls, sectionCls, wrapCls } from "@/components/home/shared";

/** Always rendered, including at 0 items (empty state). */
export function IncludedEasSection({ type, eas }: { type: OfferType; eas: IncludedEa[] }) {
  const n = eas.length;
  return (
    <section
      className={`${wrapCls} ${sectionCls}`}
      aria-labelledby="included-h"
      data-testid="included-eas"
    >
      <h2 id="included-h" className={h2Cls}>
        Included EAs
      </h2>
      {n === 0 ? (
        <p
          data-testid="included-empty"
          className="mt-6 rounded-2xl bg-card p-6 text-lg text-muted-foreground"
        >
          {`No EAs from this ${type} are listed on the site right now.`}
        </p>
      ) : (
        <>
          <p className="mt-3 text-lg text-muted-foreground">
            {n === 1 ? "Includes 1 EA" : `Includes ${n} EAs`}
          </p>
          <ul
            className="mt-8 grid grid-cols-2 gap-x-6 gap-y-9 md:grid-cols-3 lg:grid-cols-4"
            data-testid="offer-items"
          >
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
