/** Body rows of the first markdown table in `md` (or of a record list), without **bold** and `code` marks. */
export function tableRows(
  table: string | Record<string, unknown>[] | null | undefined,
): string[][] {
  if (!table) return [];
  if (typeof table !== "string")
    return table.map((r) => Object.values(r).map((v) => String(v ?? "")));
  const lines = table.split(/\r?\n/).filter((l) => l.trim().startsWith("|"));
  return lines.slice(2).map((l) =>
    l
      .trim()
      .replace(/^\||\|$/g, "")
      .split(/(?<!\\)\|/)
      .map((c) =>
        c
          .replace(/\\\|/g, "|")
          .replace(/\*\*|`/g, "")
          .trim(),
      ),
  );
}

/** Name and value pairs that say something: "not specified in available documentation" is dropped. */
export const knownFacts = (
  table: string | Record<string, unknown>[] | null | undefined,
): [string, string][] =>
  tableRows(table).flatMap(([name, value]) =>
    name && value && !/^(not specified|n\/a|-|—)/i.test(value)
      ? [[name, value] as [string, string]]
      : [],
  );

/** Splits markdown at its `## ` headings; text before the first one has no title. */
export function splitSections(md: string): { title: string | null; body: string }[] {
  const out: { title: string | null; body: string }[] = [{ title: null, body: "" }];
  let fenced = false;
  for (const line of md.split(/\r?\n/)) {
    if (/^\s*```/.test(line)) fenced = !fenced;
    const h = fenced ? null : /^##[ \t]+(.+?)[ \t#]*$/.exec(line);
    if (h) out.push({ title: h[1]!.replace(/\*\*|`/g, ""), body: "" });
    else out.at(-1)!.body += `${line}\n`;
  }
  return out
    .map((s) => ({ ...s, body: s.body.replace(/\n-{3,}\s*$/, "").trim() }))
    .filter((s) => s.title || s.body);
}

/** Inputs that set trade size, stops or limits. Judged by the group and the input's own name. */
export const isRiskInput = (group: string, name: string) =>
  /risk|exposure/i.test(group) ||
  /lots?\b|lot[A-Z_]|risk|stop ?loss|\bSL\b|money|balance|equity|drawdown|martingale|multiplier|grid|max.*(trade|order|position|loss)/i.test(
    name,
  );

export interface GuideInput {
  name: string;
  value: string;
  text: string;
  risk: boolean;
}

/** Inputs of a settings review: | Parameter | Supplied Value | Explanation | ... per group, each name once. */
export function guideInputs(groups: { group: string; table: string }[] | undefined): GuideInput[] {
  const byName = new Map<string, GuideInput>();
  for (const g of groups ?? [])
    for (const [name, value = "", text = ""] of tableRows(g.table)) {
      if (!name) continue;
      const risk = isRiskInput(g.group ?? "", name);
      const seen = byName.get(name);
      if (seen) seen.risk ||= risk;
      else byName.set(name, { name, value, text, risk });
    }
  return [...byName.values()];
}
