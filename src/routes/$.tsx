import { createFileRoute, notFound } from "@tanstack/react-router";
import { eaCategoriesQuery, optionalRankings, productsPageQuery, useRankings } from "@/lib/api";
import {
  ListingView,
  ListingPending,
  ListingError,
  SiblingChips,
  parsePage,
  pageOutOfRange,
} from "@/components/ListingView";
import { NAV_ITEMS } from "@/config/nav";
import { categoryHeading, fallbackIntro, breadcrumbLd, pageHead } from "@/lib/seo";

const seedPaths = new Set(
  NAV_ITEMS.flatMap((i) => [i, ...(i.children ?? [])]).map((i) => (i.href ?? "").slice(1)),
);

// Category listing pages: /forex-ea/mt5, /myfxbook-ea ... The splat has the lowest priority, so every
// static route (/cart, /product/$slug, ...) wins; anything that is not an active leaf category is a 404.
export const Route = createFileRoute("/$")({
  validateSearch: (s: Record<string, unknown>) => ({ page: parsePage(s["page"]) }),
  loaderDeps: ({ search }) => ({ page: search.page }),
  loader: async ({ context, params, deps }) => {
    // API down: only paths the header seed knows keep the error state; anything else is a plain 404.
    const cats = await context.queryClient.ensureQueryData(eaCategoriesQuery()).catch((e) => {
      if (seedPaths.has(params._splat ?? "")) throw e;
      throw notFound();
    });
    const cat = cats.find((c) => c.path === params._splat);
    // group parents (/forex-ea) are not pages
    if (!cat || cats.some((c) => c.parent_slug === cat.slug)) throw notFound();
    const parent = cat.parent_slug ? cats.find((c) => c.slug === cat.parent_slug) : undefined;
    const data = await context.queryClient.ensureQueryData(
      productsPageQuery({ ea_category: cat.slug, page: deps.page }),
    );
    if (pageOutOfRange(data, deps.page)) throw notFound();
    const rankings = await optionalRankings(context.queryClient);
    return {
      cat,
      parent,
      data,
      rankings,
      page: deps.page,
      siblings: cats
        .filter((c) => parent && c.parent_slug === parent.slug)
        .map((c) => ({ label: c.name, href: `/${c.path}` })),
    };
  },
  head: ({ loaderData }) => {
    if (!loaderData) return {};
    const { cat, parent, data, page } = loaderData;
    const heading = categoryHeading(cat, parent);
    return pageHead({
      title: cat.meta_title ?? heading,
      description: cat.meta_description ?? cat.intro ?? fallbackIntro(heading),
      path: `/${cat.path}`,
      ...(page ? { page } : {}),
      ld: [breadcrumbLd([...(parent ? [{ name: parent.name, path: `/${parent.path}` }] : []), { name: heading, path: `/${cat.path}` }])],
    });
  },
  pendingComponent: () => <ListingPending heading="Expert Advisors" />,
  errorComponent: ({ error }) => <ListingError error={error as Error} />,
  component: CategoryListing,
});

function CategoryListing() {
  const { cat, parent, data, rankings: loaded, siblings } = Route.useLoaderData();
  const rankings = useRankings(loaded);
  const base = `/${cat.path}`;
  return (
    <ListingView
      heading={categoryHeading(cat, parent)}
      intro={cat.intro}
      breadcrumbs={[
        { label: "Home", href: "/" },
        ...(parent ? [{ label: parent.name }] : []),
        { label: cat.name },
      ]}
      data={data}
      rankings={rankings}
      // Best sellers keep the order set in the admin; the ranked layout sorts by signal score.
      layout={cat.slug === "best-selling" ? "grid" : "ranked"}
      heroExtra={
        <SiblingChips label={parent?.name ?? cat.name} items={siblings} current={base} />
      }
      buildHref={(n) => (n > 1 ? `${base}?page=${n}` : base)}
    />
  );
}
