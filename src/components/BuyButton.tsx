import { RiskWarning } from "@/components/RiskWarning";

interface BuyButtonProps {
  buyUrl: string | null;
  eaName: string;
  /** Only primary brings its own risk warning; next to the others the page shows one. */
  variant?: "primary" | "large" | "compact" | "soft" | "sticky" | "onMint";
  className?: string;
  onBeforeNavigate?: (() => void) | undefined;
}

export function BuyButton({ buyUrl, eaName, variant = "primary", className, onBeforeNavigate }: BuyButtonProps) {
  if (!buyUrl) {
    return (
      <div
        data-testid="buy-unavailable"
        className={`inline-flex items-center justify-center min-h-[44px] cursor-not-allowed text-sm text-muted-foreground ${className ?? ""}`}
      >
        Not available yet
      </div>
    );
  }

  const baseClasses =
    "inline-flex items-center justify-center min-h-[44px] rounded-lg font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background";

  const green = "bg-primary text-primary-foreground hover:bg-foreground hover:text-background";
  const variantClasses: Record<NonNullable<BuyButtonProps["variant"]>, string> = {
    primary: `w-full min-h-14 px-7 text-[17px] ${green}`,
    large: `w-full min-h-14 px-7 text-[17px] ${green}`,
    compact: `px-4 text-[15px] ${green}`,
    soft: "w-full px-4 text-[15px] bg-secondary text-secondary-foreground hover:bg-primary hover:text-primary-foreground",
    sticky: `w-full px-5 text-[15px] ${green}`,
    onMint: "w-full min-h-14 px-7 text-[17px] bg-mint-foreground text-white hover:opacity-90",
  };

  return (
    <div className={className}>
      <a
        data-testid="buy-button"
        href={buyUrl}
        target="_blank"
        rel="sponsored noopener noreferrer"
        aria-label={`Buy now: ${eaName} on bestforextool.com`}
        className={`${baseClasses} ${variantClasses[variant]}`}
        onClick={() => onBeforeNavigate?.()}
      >
        <span>Buy now</span>
        <span className="sr-only"> (opens in new tab)</span>
      </a>
      {variant === "primary" && (
        <RiskWarning className="mt-3" />
      )}
    </div>
  );
}
