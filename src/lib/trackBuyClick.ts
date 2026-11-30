import { API_URL } from "@/lib/api";

export function trackBuyClick(slug: string, medium: "product_page" | "listing_card"): void {
  fetch(`${API_URL.replace(/\/$/, "")}/api/products/${encodeURIComponent(slug)}/buy-click`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ medium }),
  }).catch(() => undefined);
}
