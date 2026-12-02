/** Single source of the risk wording (footer, BuyButton, listings). */
export const RISK_WARNING_TEXT =
  "Trading forex involves significant risk and may not be suitable for everyone. Past performance does not guarantee future results.";

export function RiskWarning({ className = "" }: { className?: string }) {
  return (
    <p data-testid="risk-warning" className={`text-xs text-muted-foreground ${className}`}>
      {RISK_WARNING_TEXT}
    </p>
  );
}
