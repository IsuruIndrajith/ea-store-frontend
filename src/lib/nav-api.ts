import type { CurrencyPair, EaCategory } from "@/lib/api";
import type { NavItem } from "@/config/nav";

const seg = (href: string) => href.split("/")[1] ?? "";

/**
 * Feeds the header config with API labels. Order and top-level items stay in the config;
 * labels and children come from the API, and items the API no longer lists are hidden.
 * Without API data the config (seed values) is returned, without Best Selling.
 */
export function buildNavItems(
  config: NavItem[],
  cats: EaCategory[] | null,
  pairs: CurrencyPair[] | null,
): NavItem[] {
  return config.map((item) => {
    if (item.hidden) return item;
    // Off until an admin fills it, so never shown on a guess.
    if (!cats && item.href === "/best-selling") return { ...item, hidden: true };
    const first = item.children?.[0]?.href ?? item.href ?? "";
    if (first.startsWith("/pairs/")) {
      if (!pairs) return item;
      const children = pairs.map((p) => ({ label: p.symbol, href: `/pairs/${p.slug}` }));
      return { ...item, children, hidden: children.length === 0 };
    }
    if (
      !cats ||
      [
        "/tools",
        "/memberships",
        "/ea-bundles",
        "/setting-reviews",
        "/about-us",
        "/contact-us",
      ].includes(first)
    )
      return item;
    if (item.children) {
      const group = cats.find((c) => c.path === seg(first) && !c.parent_slug);
      if (!group) return { ...item, hidden: true };
      const children = cats
        .filter((c) => c.parent_slug === group.slug)
        .map((c) => ({ label: c.name, href: `/${c.path}` }));
      return { ...item, label: group.name, children, hidden: children.length === 0 };
    }
    const cat = cats.find((c) => `/${c.path}` === item.href);
    return cat ? { ...item, label: cat.name } : { ...item, hidden: true };
  });
}
