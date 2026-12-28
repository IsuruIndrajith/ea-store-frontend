import { pageHead } from "@/lib/seo";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState, type FormEvent } from "react";
import { toast } from "sonner";
import { useCart } from "@/lib/cart";
import { ApiError, money } from "@/lib/api";
import { shortDate } from "@/lib/format";
import { focusRing } from "@/components/home/focus";
import { ChoiceButtons, h2Cls, wrapCls } from "@/components/home/shared";
import { btnPlain, btnPrimary, btnSoft, endCls, h1Cls, leadCls } from "@/components/PageParts";
import {
  downloadLicense,
  getCurrentUser,
  getOrders,
  getToken,
  login,
  logout,
  register,
  type StoreOrder,
  type StoreUser,
} from "@/lib/account";

export const Route = createFileRoute("/account")({
  head: () =>
    pageHead({
      title: "Your Account",
      description: "Manage your Top10EA account, orders, and product licenses.",
      path: "/account",
      noindex: true,
    }),
  component: AccountPage,
});

function AccountPage() {
  const [user, setUser] = useState<StoreUser | null>(null);
  const [orders, setOrders] = useState<StoreOrder[]>([]);
  const [mode, setMode] = useState<Mode>("login");
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const { clear: clearCart } = useCart();

  const refreshOrders = async () => setOrders(await getOrders());

  useEffect(() => {
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      if (params.get("checkout") === "success") {
        clearCart();
        toast.success("Payment successful! Your order has been placed.");
        const cleanUrl = new URL(window.location.href);
        cleanUrl.searchParams.delete("checkout");
        cleanUrl.searchParams.delete("session_id");
        window.history.replaceState({}, "", cleanUrl.toString());
      }
    }
  }, [clearCart]);

  useEffect(() => {
    if (!getToken()) {
      setLoading(false);
      return;
    }
    let active = true;
    void Promise.all([getCurrentUser(), getOrders()])
      .then(([currentUser, currentOrders]) => {
        if (active) {
          setUser(currentUser);
          setOrders(currentOrders);
        }
      })
      .catch((error: unknown) => {
        if (active) {
          if (error instanceof ApiError && error.status === 401)
            window.sessionStorage.removeItem("ea-store-token");
          else toast.error(error instanceof Error ? error.message : "Could not load your account.");
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setBusy(true);
    try {
      const signedIn =
        mode === "register"
          ? await register(
              String(form.get("name")),
              String(form.get("email")),
              String(form.get("password")),
              String(form.get("password_confirmation")),
            )
          : await login(String(form.get("email")), String(form.get("password")));
      setUser(signedIn);
      await refreshOrders();
      toast.success(mode === "register" ? "Account created." : "Signed in.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Sign-in failed.");
    } finally {
      setBusy(false);
    }
  };

  const signOut = async () => {
    try {
      await logout();
      setUser(null);
      setOrders([]);
      toast.success("Signed out.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Sign-out failed.");
    }
  };

  const handleDownload = async (licenseId: number) => {
    try {
      await downloadLicense(licenseId);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Download failed.");
    }
  };

  if (loading) {
    return (
      <div role="status" className={`${wrapCls} pt-16 text-lg text-muted-foreground ${endCls}`}>
        Loading your account…
      </div>
    );
  }

  if (!user) return <SignIn mode={mode} setMode={setMode} busy={busy} submit={submit} />;

  return (
    <>
      <section className="bg-hero">
        <div
          className={`${wrapCls} flex flex-wrap items-end justify-between gap-x-12 gap-y-5 py-[clamp(2rem,4vw,3.75rem)]`}
        >
          <div className="min-w-0">
            <h1 className={h1Cls}>Your licences</h1>
            <p className={`mt-3 [overflow-wrap:anywhere] ${leadCls}`}>
              {user.name}, {user.email}
            </p>
          </div>
          <button type="button" onClick={signOut} className={btnPlain}>
            Sign out
          </button>
        </div>
      </section>
      <div className={`${wrapCls} pt-[clamp(2.25rem,4.4vw,4rem)] ${endCls}`}>
        {orders.length === 0 ? (
          <div className="rounded-2xl bg-card p-[clamp(1.75rem,4vw,3.25rem)]">
            <h2 className={h2Cls}>No orders yet</h2>
            <p className={`mt-3 ${leadCls}`}>
              Your licence keys and downloads appear here after a purchase.
            </p>
            <a href="/tools" className={`mt-6 ${btnPrimary}`}>
              See all tools
            </a>
          </div>
        ) : (
          orders.map((order) => (
            <article key={order.id} className="mb-[clamp(2.75rem,5vw,4.25rem)]">
              <div className="flex flex-wrap items-baseline justify-between gap-x-8 gap-y-1.5">
                <h2 className="font-display text-[clamp(1.5rem,2.3vw,2rem)] font-semibold">
                  Order {order.id}
                </h2>
                <p className="text-muted-foreground">
                  {shortDate(order.created_at)}, {order.status},{" "}
                  <strong className="text-foreground">{money(order.total)}</strong>
                </p>
              </div>
              <ul className="mt-4 flex flex-col gap-2.5">
                {order.items.map((item, index) => (
                  <li
                    key={`${order.id}-${index}`}
                    className="flex flex-wrap items-center gap-x-7 gap-y-3 rounded-2xl bg-card px-4 py-4 lg:px-6"
                  >
                    <h3 className="flex-[1_1_min(300px,100%)] text-xl font-semibold leading-tight">
                      {item.name}
                      {item.quantity > 1 ? ` × ${item.quantity}` : ""}
                    </h3>
                    {item.licenses.length > 0 && (
                      <ul className="flex-[1.4_1_min(400px,100%)] space-y-2">
                        {item.licenses.map((license) => (
                          <li
                            key={license.id}
                            className="flex flex-wrap items-center justify-between gap-x-5 gap-y-1"
                          >
                            <span className="flex min-w-0 flex-wrap items-center gap-x-4">
                              <code className="text-base [overflow-wrap:anywhere]">
                                {license.key}
                              </code>
                              <CopyKey value={license.key} />
                            </span>
                            <button
                              type="button"
                              onClick={() => handleDownload(license.id)}
                              aria-label={`Download ${item.name}`}
                              className={`${btnPrimary} min-h-11 px-5 text-[15px]`}
                            >
                              Download
                            </button>
                          </li>
                        ))}
                      </ul>
                    )}
                  </li>
                ))}
              </ul>
            </article>
          ))
        )}
        <div className="mt-10 flex flex-wrap items-center justify-between gap-x-12 gap-y-4 border-t pt-7">
          <p className="text-[17px]">
            First time? Read the settings guide before you put an EA on a live account.
          </p>
          <Link to="/setting-reviews" className={btnSoft}>
            Setting reviews
          </Link>
        </div>
      </div>
    </>
  );
}

function CopyKey({ value }: { value: string }) {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
    } catch {
      // Browsers block copying on plain http and without permission.
      toast.error("Copying is blocked here. Select the key and copy it yourself.");
    }
  };
  return (
    <button
      type="button"
      onClick={copy}
      className={`min-h-11 rounded-sm text-[15px] font-semibold text-primary ${focusRing}`}
    >
      <span aria-live="polite">{copied ? "Copied" : "Copy key"}</span>
    </button>
  );
}

const MODES = { login: "Sign in", register: "Create account" } as const;
type Mode = keyof typeof MODES;

const STEPS = [
  { label: "Sign in", cls: "h-[90px] bg-step text-white" },
  { label: "Pay", cls: "h-40 bg-step text-white" },
  { label: "Download", cls: "h-[230px] bg-mint text-mint-foreground" },
];

const fieldCls = `mt-2 min-h-12 w-full rounded-lg border border-input bg-background px-3.5 text-base font-normal ${focusRing}`;

function SignIn({
  mode,
  setMode,
  busy,
  submit,
}: {
  mode: Mode;
  setMode: (m: Mode) => void;
  busy: boolean;
  submit: (e: FormEvent<HTMLFormElement>) => void;
}) {
  const isNew = mode === "register";
  return (
    <div className="grid lg:grid-cols-2">
      <div className="flex justify-center px-4 py-[clamp(2.25rem,5vw,5rem)]">
        <div className="w-full max-w-[440px]">
          <ChoiceButtons
            label="Sign in or create an account"
            options={Object.values(MODES)}
            value={MODES[mode]}
            onChange={(v) => setMode(v === MODES.register ? "register" : "login")}
          />
          <h1 className={`mt-7 ${h1Cls}`}>{isNew ? "Create your account" : "Sign in"}</h1>
          <form onSubmit={submit} className="mt-6 space-y-[18px]">
            {isNew && (
              <label className="block font-semibold">
                Name
                <input
                  name="name"
                  required
                  maxLength={255}
                  autoComplete="name"
                  className={fieldCls}
                />
              </label>
            )}
            <label className="block font-semibold">
              Email
              <input name="email" type="email" required autoComplete="email" className={fieldCls} />
            </label>
            <label className="block font-semibold">
              Password
              <input
                name="password"
                type="password"
                required
                minLength={8}
                aria-describedby="password-hint"
                autoComplete={isNew ? "new-password" : "current-password"}
                className={fieldCls}
              />
              <span
                id="password-hint"
                className="mt-1.5 block text-sm font-normal text-muted-foreground"
              >
                At least 8 characters
              </span>
            </label>
            {isNew && (
              <label className="block font-semibold">
                Confirm password
                <input
                  name="password_confirmation"
                  type="password"
                  required
                  minLength={8}
                  autoComplete="new-password"
                  className={fieldCls}
                />
              </label>
            )}
            <button type="submit" disabled={busy} className={`w-full ${btnPrimary}`}>
              {busy ? "Please wait..." : MODES[mode]}
            </button>
          </form>
          <p className="mt-4 text-sm text-muted-foreground">
            We will never ask for your trading account password.
          </p>
        </div>
      </div>
      <aside className="flex flex-col justify-between gap-12 bg-hero px-5 py-[clamp(2.5rem,5vw,5rem)] lg:px-[5vw]">
        <div>
          <h2 className={h2Cls}>One place for your licences</h2>
          <p className={`mt-4 max-w-[28em] ${leadCls}`}>
            You need an account to pay from the cart. After that, your licence keys and downloads
            wait for you here.
          </p>
        </div>
        <div
          aria-hidden="true"
          className="grid grid-cols-3 items-end gap-0.5 font-semibold leading-tight"
        >
          {STEPS.map((s) => (
            <div key={s.label} className={`p-4 text-[clamp(15px,1.4vw,20px)] ${s.cls}`}>
              {s.label}
            </div>
          ))}
        </div>
      </aside>
    </div>
  );
}
