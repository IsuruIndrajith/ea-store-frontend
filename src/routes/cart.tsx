import { pageHead } from "@/lib/seo";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Minus, Plus } from "lucide-react";
import { toast } from "sonner";
import { productsQuery, money } from "@/lib/api";
import { createCheckout, getToken } from "@/lib/account";
import { useCart } from "@/lib/cart";
import { toHomeTool } from "@/lib/home";
import { focusRing } from "@/components/home/focus";
import { ToolLink, wrapCls } from "@/components/home/shared";
import { ListingError } from "@/components/ListingView";
import { btnPrimary, btnSoft, endCls, h1Cls, leadCls, linkCls } from "@/components/PageParts";
import { ProductArt } from "@/components/ProductCard";
import { RiskWarning } from "@/components/RiskWarning";

export const Route = createFileRoute("/cart")({
  head: () =>
    pageHead({
      title: "Your Cart",
      description: "Review the Expert Advisors in your cart.",
      path: "/cart",
      noindex: true,
    }),
  loader: async ({ context }) => {
    await context.queryClient.ensureQueryData(productsQuery());
  },
  errorComponent: ({ error }) => <ListingError error={error as Error} />,
  component: CartPage,
});

const stepBtn = `grid size-11 place-items-center rounded-lg border border-input transition-colors hover:text-primary disabled:opacity-40 ${focusRing}`;

function CartPage() {
  const { data: products } = useSuspenseQuery(productsQuery());
  const { items, setQty, remove } = useCart();
  const navigate = useNavigate();
  const [checkingOut, setCheckingOut] = useState(false);
  const lines = items.flatMap((i) => {
    const p = products.find((x) => x.slug === i.slug);
    return p ? [{ ...i, p }] : [];
  });
  const total = lines.reduce((s, l) => s + l.p.sale_price * l.qty, 0);

  const checkout = async () => {
    if (!getToken()) {
      toast.error("Sign in or create an account before checkout.");
      await navigate({ to: "/account" });
      return;
    }

    setCheckingOut(true);
    try {
      const session = await createCheckout(items);
      window.location.assign(session.checkout_url);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Checkout could not be started.");
      setCheckingOut(false);
    }
  };

  if (lines.length === 0) {
    return (
      <div className={`${wrapCls} pt-[clamp(3rem,6vw,6rem)] ${endCls}`}>
        <h1 className={h1Cls}>Your cart is empty</h1>
        <p className={`mt-4 max-w-[30em] ${leadCls}`}>
          The live ranking is a good place to start. It shows what each EA risked as well as what it
          made.
        </p>
        <div className="mt-7 flex flex-wrap gap-3.5">
          <Link to="/live-signal-ea" search={{ sort: undefined }} className={btnPrimary}>
            See the ranking
          </Link>
          <Link to="/tools" className={btnSoft}>
            See all tools
          </Link>
        </div>
      </div>
    );
  }

  const count = lines.reduce((s, l) => s + l.qty, 0);
  return (
    <div
      className={`${wrapCls} grid items-start gap-x-[clamp(2rem,5vw,5rem)] gap-y-10 pt-[clamp(2rem,4vw,3.75rem)] ${endCls} lg:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)]`}
    >
      <div>
        <h1 className={h1Cls}>Your cart</h1>
        <ul className="mt-[clamp(1.5rem,3vw,2.5rem)] border-b">
          {lines.map(({ p, qty }) => (
            <li key={p.slug} className="flex gap-4 border-t py-5 sm:gap-6" data-testid="cart-line">
              <ProductArt
                src={p.thumbnail_url}
                name={p.name}
                className="w-[clamp(5.5rem,11vw,8.75rem)] shrink-0 self-start p-2.5 text-sm"
              />
              <div className="flex min-w-0 flex-1 flex-wrap justify-between gap-x-6 gap-y-3">
                <div className="min-w-0 flex-[1_1_200px]">
                  <h2 className="text-[21px] font-semibold leading-tight">
                    <ToolLink slug={p.slug}>{p.name}</ToolLink>
                  </h2>
                  <p className="mt-1 text-[15px] text-muted-foreground">{toHomeTool(p).line}</p>
                  <button
                    type="button"
                    onClick={() => remove(p.slug)}
                    aria-label={`Remove ${p.name}`}
                    className={`mt-1 min-h-11 rounded-sm text-[15px] font-medium text-muted-foreground underline underline-offset-4 hover:text-foreground ${focusRing}`}
                  >
                    Remove
                  </button>
                </div>
                <div className="flex items-center gap-4">
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      disabled={qty <= 1}
                      onClick={() => setQty(p.slug, qty - 1)}
                      aria-label={`One fewer ${p.name}`}
                      className={stepBtn}
                    >
                      <Minus className="size-[18px]" aria-hidden="true" />
                    </button>
                    <span aria-live="polite" className="w-9 text-center font-semibold">
                      {qty}
                    </span>
                    <button
                      type="button"
                      disabled={qty >= 10}
                      onClick={() => setQty(p.slug, qty + 1)}
                      aria-label={`One more ${p.name}`}
                      className={stepBtn}
                    >
                      <Plus className="size-[18px]" aria-hidden="true" />
                    </button>
                  </div>
                  <strong className="min-w-[84px] text-right font-display text-[22px] font-semibold">
                    {money(p.sale_price * qty)}
                  </strong>
                </div>
              </div>
            </li>
          ))}
        </ul>
        <Link to="/tools" className={`mt-5 inline-flex min-h-11 items-center ${linkCls}`}>
          Keep looking
        </Link>
      </div>
      <aside
        aria-label="Order total"
        className="rounded-[20px] bg-hero p-[clamp(1.5rem,2.8vw,2.4rem)]"
      >
        <p className="text-lg font-medium">
          Total for {count} {count === 1 ? "tool" : "tools"}
        </p>
        <p
          aria-live="polite"
          className="mt-1.5 font-display text-[clamp(3rem,5.6vw,5rem)] font-semibold leading-none tracking-[-0.05em]"
        >
          {money(total)}
        </p>
        <RiskWarning className="mt-5" />
        <button
          type="button"
          onClick={checkout}
          disabled={checkingOut}
          className={`mt-4 w-full ${btnPrimary}`}
        >
          {checkingOut ? "Starting checkout..." : "Go to checkout"}
        </button>
        <p className="mt-4 text-pretty text-[15px]">
          You sign in, then pay through Stripe. Your licence appears in{" "}
          <Link to="/account" className={linkCls}>
            your account
          </Link>
          .
        </p>
        <p className="mt-3 text-[15px]">
          <Link to="/refund-and-returns-policy" className={linkCls}>
            Refund policy
          </Link>
        </p>
      </aside>
    </div>
  );
}
