import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { Search } from "lucide-react";
import { money } from "@/lib/api";
import { findTools, type HomeTool } from "@/lib/home";
import { focusRing } from "./focus";
import { Art, ChoiceButtons, h2Cls, sectionCls, wrapCls } from "./shared";

const TAGS = ["Gold", "Crypto", "Oil", "MT4", "MT5", "Indicators"];
const SHOWN = 12;

export function ToolFinder({ tools }: { tools: HomeTool[] }) {
  const [tag, setTag] = useState("All");
  const [q, setQ] = useState("");
  if (tools.length === 0) return null;
  const options = ["All", ...TAGS.filter((t) => tools.some((x) => x.tags.includes(t)))];
  const found = findTools(tools, tag, q);
  return (
    <section id="find" data-testid="home-finder" className={sectionCls}>
      <div className={wrapCls}>
        <h2 className={h2Cls}>Find a tool for your market</h2>
        <div className="mt-6 flex flex-wrap items-center justify-between gap-x-7 gap-y-3.5">
          <ChoiceButtons label="Filter tools" options={options} value={tag} onChange={setTag} />
          <label className="flex min-h-11 w-full items-center gap-2.5 rounded-lg border border-muted-foreground/70 px-3.5 text-muted-foreground focus-within:ring-2 focus-within:ring-ring sm:w-[300px]">
            <Search className="size-[18px] shrink-0" aria-hidden="true" />
            <input
              type="search"
              aria-label="Search tools by name"
              placeholder="Search by name"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              className="min-w-0 flex-1 bg-transparent text-base text-foreground outline-none placeholder:text-muted-foreground"
            />
          </label>
        </div>
        <ul className="mt-7 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
          {found.slice(0, SHOWN).map((t) => (
            <li key={t.slug} data-testid="home-finder-item">
              <Link
                to="/product/$slug"
                params={{ slug: t.slug }}
                search={{ preview_token: undefined }}
                className={`flex items-center gap-3.5 rounded-xl bg-card p-3 transition-colors hover:text-primary ${focusRing}`}
              >
                <Art src={t.image} className="w-[60px] rounded-[10px]" />
                <span className="min-w-0 flex-1">
                  <span className="block font-semibold leading-snug">{t.name}</span>
                  <span className="block text-sm text-muted-foreground">{t.line}</span>
                </span>
                <span className="pr-1.5 font-display font-semibold">{money(t.salePrice)}</span>
              </Link>
            </li>
          ))}
        </ul>
        <p role="status" className="mt-5 text-[17px] text-muted-foreground">
          {found.length === 0
            ? "No tool matches that. Clear the search or choose All."
            : found.length > SHOWN && `Showing ${SHOWN} of ${found.length}.`}
        </p>
        <a
          href="/tools"
          className={`mt-2 inline-flex min-h-11 items-center text-[17px] font-medium text-primary underline underline-offset-4 ${focusRing}`}
        >
          Compare all tools
        </a>
      </div>
    </section>
  );
}
