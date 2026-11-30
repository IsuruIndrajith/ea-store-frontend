import { API_URL } from "@/lib/api";

export function trackBuyClick(slug: string, medium: "product_page" | "listing_card"): void {
  const url = `${API_URL.replace(/\/$/, "")}/api/products/${encodeURIComponent(slug)}/buy-click`;
  const body = JSON.stringify({ medium });
  if (typeof navigator !== "undefined" && navigator.sendBeacon) {
    navigator.sendBeacon(url, new Blob([body], { type: "application/json" }));
  } else {
    fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body, keepalive: true }).catch(() => undefined);
  }
}
