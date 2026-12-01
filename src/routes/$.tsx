import { createFileRoute, notFound } from "@tanstack/react-router";
import { eaCategoriesQuery, productsPageQuery } from "@/lib/api";
import {
  ListingView,
  ListingPending,
  ListingError,
  parsePage,
  pageOutOfRange,
} from "@/components/ListingView";
import { fallbackIntro, listingHead } from "@/lib/seo";

// Category listing pages: /forex-ea/mt5, /myfxbook-ea ... The splat has the lowest priority, so every
// static route (/cart, /product/$slug, ...) wins; anything that is not an active leaf category is a 404.
export const Route = createFileRoute("/$")({
  validateSearch: (s: Record<string, unknown>) => ({ page: parsePage(s["page"]) }),
  loaderDeps: ({ search }) => ({ page: search.page }),
  loader: async ({ context, params, deps }) => {
    const cats = await context.queryClient.ensureQueryData(eaCategoriesQuery());
    const cat = cats.find((c) => c.path === params._splat);
    // group parents (/forex-ea) are not pages
    if (!cat || cats.some((c) => c.parent_slug === cat.slug)) throw notFound();
    const parent = cat.parent_slug ? cats.find((c) => c.slug === cat.parent_slug) : undefined;
    const data = await context.queryClient.ensureQueryData(
      productsPageQuery({ ea_category: cat.slug, page: deps.page }),
    );
    if (pageOutOfRange(data, deps.page)) throw notFound();
    return { cat, parent, data, page: deps.page };
  },
  head: ({ loaderData }) => {
    if (!loaderData) return {};
    const { cat, data, page } = loaderData;
    const heading = cat.heading ?? cat.name;
    return listingHead({
      title: cat.meta_title ?? heading,
      description: cat.meta_description ?? cat.intro ?? fallbackIntro(heading),
      path: `/${cat.path}`,
      ...(page ? { page } : {}),
      noindex: data.meta.total === 0,
    });
  },
  pendingComponent: () => <ListingPending heading="Expert Advisors" />,
  errorComponent: ({ error }) => <ListingError error={error as Error} />,
  component: CategoryListing,
});

function CategoryListing() {
  const { cat, parent, data } = Route.useLoaderData();
  const base = `/${cat.path}`;
  return (
    <ListingView
      heading={cat.heading ?? cat.name}
      intro={cat.intro}
      breadcrumbs={[
        { label: "Home", href: "/" },
        ...(parent ? [{ label: parent.name }] : []),
        { label: cat.name },
      ]}
      data={data}
      buildHref={(n) => (n > 1 ? `${base}?page=${n}` : base)}
    />
  );
}
