import { useId } from "react";
import { formatOfferPrice } from "@/components/OfferCard";
import { RiskWarning } from "@/components/RiskWarning";

export interface OfferPlan {
  label: string;
  price: number | null;
  buy_url: string | null;
}

interface PlanSelectorProps {
  plans: OfferPlan[];
  selected: number;
  onChange: (index: number) => void;
}

/** Native radios: arrow keys work without JS handlers. Renders nothing without plans. */
export function PlanSelector({ plans, selected, onChange }: PlanSelectorProps) {
  const name = useId();
  if (plans.length === 0) return null;
  return (
    <>
      <fieldset data-testid="plan-selector" className="mt-5 min-w-0">
        <legend className="mb-3 font-display text-[22px] font-semibold">Choose a plan</legend>
        <div className="grid gap-2">
          {plans.map((p, i) => (
            <label
              key={`${i}-${p.label}`}
              className={`flex min-h-14 items-center gap-3.5 rounded-xl border-2 border-transparent bg-card px-4 py-3 has-[:checked]:border-primary has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring ${p.buy_url ? "cursor-pointer" : "cursor-not-allowed opacity-60"}`}
            >
              <input
                type="radio"
                name={name}
                value={i}
                checked={selected === i}
                disabled={!p.buy_url}
                onChange={() => onChange(i)}
                className="h-5 w-5 accent-primary"
              />
              <span className="flex-1 font-medium">{p.label}</span>
              {!p.buy_url ? (
                <span className="text-sm text-muted-foreground">Not available yet</span>
              ) : (
                p.price !== null && (
                  <span className="font-display text-xl font-semibold">
                    {formatOfferPrice(p.price)}
                  </span>
                )
              )}
            </label>
          ))}
        </div>
      </fieldset>
      <noscript>
        <ul data-testid="plan-noscript" className="mt-3 space-y-3">
          {plans
            .filter((p) => p.buy_url)
            .map((p) => (
              <li key={p.label}>
                <a
                  href={p.buy_url as string}
                  target="_blank"
                  rel="sponsored noopener noreferrer"
                  className="inline-flex min-h-[44px] items-center font-semibold underline"
                >
                  {`Buy ${p.label}`}
                </a>
                <RiskWarning className="mt-1" />
              </li>
            ))}
        </ul>
      </noscript>
    </>
  );
}
