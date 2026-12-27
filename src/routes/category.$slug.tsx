import { pageHead } from "@/lib/seo";
import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { productsQuery, categoriesQuery } from "@/lib/api";
import { ListingPage } from "@/components/ListingPage";
import { ListingError } from "@/components/ListingView";
import { btnPrimary, MessagePage } from "@/components/PageParts";

export const Route = createFileRoute("/category/$slug")({
  loader: async ({ context, params }) => {
    const cats = await context.queryClient.ensureQueryData(categoriesQuery());
    const cat = cats.find((c) => c.slug === params.slug);
    if (!cat) throw notFound();
    await context.queryClient.ensureQueryData(productsQuery());
    return cat;
  },
  head: ({ loaderData }) =>
    pageHead({
      title: loaderData?.name ?? "Category",
      description: `Browse ${loaderData?.name ?? ""} products for MT4 and MT5.`,
      path: `/category/${loaderData?.slug ?? ""}`,
      noindex: true,
    }),
  component: CategoryPage,
  notFoundComponent: () => (
    <MessagePage heading="Category not found" text="The link may be old, or the category has been renamed.">
      <Link to="/tools" className={btnPrimary}>
        See all tools
      </Link>
    </MessagePage>
  ),
  errorComponent: ({ error }) => <ListingError error={error as Error} />,
});

function CategoryPage() {
  const cat = Route.useLoaderData();
  const { data: products } = useSuspenseQuery(productsQuery());
  return (
    <ListingPage
      heading={cat.name}
      breadcrumbs={[{ label: "Home", href: "/" }, { label: cat.name }]}
      products={products.filter((p) => p.categories.includes(cat.slug))}
    />
  );
}
