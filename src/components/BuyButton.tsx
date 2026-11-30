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
    primary: "w-full px-6 py-4 gap-2 flex-col",
    compact: "px-3.5 py-2 text-sm gap-1",
    sticky: "w-full px-6 py-4 rounded-lg gap-2 flex-col",
  };

  return (
    <div className={className}>
      <a
        data-testid="buy-button"
        href={buyUrl}
        target="_blank"
        rel="sponsored noopener noreferrer"
        aria-label={`Buy ${eaName} on bestforextool.com`}
        className={`${baseClasses} ${variantClasses[variant]}`}
        onClick={() => onBeforeNavigate?.()}
      >
        {variant === "compact" ? (
          <span className="font-bold">Buy now &rarr;</span>
        ) : (
          <>
            <span className="font-bold">Buy now</span>
            <span className="text-xs font-normal opacity-80">Secure checkout on bestforextool.com</span>
          </>
        )}
        <span className="sr-only"> (opens in new tab)</span>
      </a>
      {variant !== "compact" && (
        <p className="text-xs text-muted-foreground mt-1">We may earn a commission on purchases.</p>
      )}
    </div>
  );
}
