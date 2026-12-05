/** Public EA ID line; renders nothing until the backend has assigned one. */
export function EaSku({ sku }: { sku?: string | null | undefined }) {
  if (!sku) return null;
  return (
    <p className="mt-1 text-sm text-muted-foreground" data-testid="ea-sku">
      EA ID: {sku}
    </p>
  );
}
