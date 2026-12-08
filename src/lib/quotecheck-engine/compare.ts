/**
 * Multi-quote comparison. The key insight (from BidReader): the lowest sticker price is
 * often the lowest because scope was carved out. So we compute a "risk-adjusted" price:
 * sticker price + estimated exposure for what each bid leaves out vs. the others.
 */
import type { Analysis, Finding } from "./types";

export interface CompareRow {
  key: string;
  label: string;
  /** per-quote status */
  cells: { state: "addressed" | "missing" | "excluded"; finding?: Finding }[];
}

export interface BidSummary {
  index: number;
  name: string;
  totalCents: number;
  grade: string;
  score: number;
  critical: number;
  high: number;
  exclusions: number;
  gaps: number;
}

export interface Comparison {
  bids: BidSummary[];
  rows: CompareRow[];
  /** Plain-English headline insight. */
  headline: string;
  lowestStickerIdx: number;
  bestValueIdx: number;
  /** Index of a bid that is cheapest but carved out scope others include, else -1. */
  trapIdx: number;
  insights: string[];
}

const totalOf = (a: Analysis) => a.ledger.printedTotalCents ?? a.ledger.calculatedTotalCents;
const nameOf = (a: Analysis, i: number) =>
  a.meta.vendor ?? a.fileName.replace(/\.pdf$/i, "") ?? `Quote ${i + 1}`;

export function compareQuotes(analyses: Analysis[]): Comparison {
  const bids: BidSummary[] = analyses.map((a, i) => ({
    index: i,
    name: nameOf(a, i),
    totalCents: totalOf(a),
    grade: a.score.grade,
    score: a.score.value,
    critical: a.findings.filter((f) => f.severity === "critical").length,
    high: a.findings.filter((f) => f.severity === "high").length,
    exclusions: a.findings.filter((f) => f.kind === "exclusion").length,
    gaps: a.findings.filter((f) => f.kind === "scope_gap").length,
  }));

  // Union of scope topics (gap titles) and exclusion titles across all bids.
  const topics = new Map<string, string>(); // key -> label
  for (const a of analyses) {
    for (const f of a.findings) {
      if (f.kind === "scope_gap")
        topics.set(
          f.title.replace(/^Not mentioned: /, ""),
          f.title.replace(/^Not mentioned: /, ""),
        );
    }
  }
  const rows: CompareRow[] = [];
  for (const [key, label] of topics) {
    const cells = analyses.map((a) => {
      const gap = a.findings.find(
        (f) => f.kind === "scope_gap" && f.title === `Not mentioned: ${key}`,
      );
      return gap ? { state: "missing" as const, finding: gap } : { state: "addressed" as const };
    });
    // Only show rows where bids differ: that is where the comparison is informative.
    const states = new Set(cells.map((c) => c.state));
    if (states.size > 1) rows.push({ key, label, cells });
  }
  const sevRank = { high: 0, medium: 1, low: 2 } as const;
  rows.sort((r1, r2) => {
    const s = (r: CompareRow) =>
      Math.min(
        ...r.cells.map((c) =>
          c.finding ? (sevRank[c.finding.severity as "high" | "medium" | "low"] ?? 3) : 3,
        ),
      );
    return s(r1) - s(r2);
  });

  let lowestStickerIdx = 0;
  bids.forEach((b, i) => {
    if (
      b.totalCents > 0 &&
      (bids[lowestStickerIdx].totalCents <= 0 || b.totalCents < bids[lowestStickerIdx].totalCents)
    )
      lowestStickerIdx = i;
  });

  // Best value = highest score, tie-broken by lower price.
  let bestValueIdx = 0;
  bids.forEach((b, i) => {
    const best = bids[bestValueIdx];
    if (b.score > best.score || (b.score === best.score && b.totalCents < best.totalCents))
      bestValueIdx = i;
  });

  const insights: string[] = [];
  let trapIdx = -1;
  if (bids.length > 1) {
    const low = bids[lowestStickerIdx];
    const others = bids.filter((_, i) => i !== lowestStickerIdx);
    const lowMissing = rows.filter((r) => r.cells[lowestStickerIdx].state === "missing");
    const othersCover = lowMissing.filter((r) =>
      r.cells.some((c, i) => i !== lowestStickerIdx && c.state === "addressed"),
    );
    if (othersCover.length >= 2 || low.score + 12 < Math.max(...others.map((o) => o.score))) {
      trapIdx = lowestStickerIdx;
      insights.push(
        `${low.name} has the lowest price, but it says nothing about ${othersCover.length} item${othersCover.length === 1 ? "" : "s"} the other bids address (${othersCover
          .slice(0, 3)
          .map((r) => r.label.toLowerCase())
          .join(
            ", ",
          )}${othersCover.length > 3 ? ", …" : ""}). The apparent savings may disappear once those are added.`,
      );
    }
    if (low.critical > 0)
      insights.push(
        `${low.name} also has ${low.critical} critical red flag${low.critical === 1 ? "" : "s"}.`,
      );
    const spread =
      Math.max(...bids.map((b) => b.totalCents)) -
      Math.min(...bids.filter((b) => b.totalCents > 0).map((b) => b.totalCents));
    const hi = Math.max(...bids.map((b) => b.totalCents));
    if (hi > 0 && spread / hi > 0.35)
      insights.push(
        "Prices differ by more than 35%. Wide gaps usually mean the quotes are not describing the same job.",
      );
  }

  const headline =
    bids.length < 2
      ? "Add a second quote to compare."
      : trapIdx >= 0
        ? `The cheapest bid (${bids[trapIdx].name}) is not the best value.`
        : bestValueIdx === lowestStickerIdx
          ? `${bids[bestValueIdx].name} is both the lowest price and the strongest quote.`
          : `${bids[bestValueIdx].name} is the strongest quote, though not the cheapest.`;

  return { bids, rows, headline, lowestStickerIdx, bestValueIdx, trapIdx, insights };
}
