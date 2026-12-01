import { RiskWarning } from "@/components/RiskWarning";
import { BuyButton } from "@/components/BuyButton";

interface BuyButtonStickyProps {
  buyUrl: string | null;
  eaName: string;
  onBeforeNavigate?: () => void;
}

export function BuyButtonSticky({ buyUrl, eaName, onBeforeNavigate }: BuyButtonStickyProps) {
  if (!buyUrl) return null;

  return (
    <div
      data-testid="buy-button-sticky"
      className="fixed bottom-0 left-0 right-0 z-40 lg:hidden bg-card border-t border-border px-4 py-3"
      style={{ paddingBottom: "max(0.75rem, env(safe-area-inset-bottom))" }}
    >
      <div className="flex items-center gap-3 max-w-7xl mx-auto">
        <p className="truncate text-sm font-semibold flex-1 min-w-0">{eaName}</p>
        <BuyButton
          buyUrl={buyUrl}
          eaName={eaName}
          variant="sticky"
          className="flex-shrink-0"
          onBeforeNavigate={onBeforeNavigate}
        />
      </div>
      <RiskWarning className="mx-auto mt-2 max-w-7xl" />
    </div>
  );
}
