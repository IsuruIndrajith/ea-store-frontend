interface BuyButtonProps {
  buyUrl: string | null;
  eaName: string;
  variant?: "primary" | "compact" | "sticky";
  className?: string;
  onBeforeNavigate?: () => void;
}

export function BuyButton({ buyUrl, eaName, variant = "primary", className, onBeforeNavigate }: BuyButtonProps) {
  if (!buyUrl) {
    return (
      <div
        data-testid="buy-unavailable"
        className={`inline-flex items-center justify-center min-h-[44px] opacity-50 cursor-not-allowed text-sm text-muted-foreground ${className ?? ""}`}
      >
        Not available yet
      </div>
    );
  }

  const baseClasses =
    "inline-flex items-center justify-center min-h-[44px] rounded-full bg-primary text-primary-foreground font-semibold transition hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2";

  const variantClasses: Record<NonNullable<BuyButtonProps["variant"]>, string> = {
    primary: "w-full px-4 py-2 text-sm",
    compact: "px-3 py-1.5 text-sm",
    sticky: "w-full px-4 py-2 text-sm rounded-lg",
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
        <span className="font-bold">Buy now</span>
        <span className="sr-only"> (opens in new tab)</span>
      </a>
      {variant !== "compact" && (
        <p className="text-xs text-muted-foreground mt-1">Trading involves risk. Past results do not guarantee future results.</p>
      )}
    </div>
  );
}
