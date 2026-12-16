/* The library skill page's header in plain words: one sentence of purpose, three headline numbers whose meaning is on
 * hover (no legend paragraph), and where a new version is published (the Build side). Pure, so it is unit-tested. */

/** The scorecard fields the header uses; null means "not measured", shown as a dash, never as a made-up number. */
export interface HeadlineScore { triggerAcc: number | null; lift: number | null; agentPass: number | null }

export type MetricTone = "good" | "bad" | "neutral" | "none";
export interface HeadlineMetric { key: "picked" | "lift" | "checks"; label: string; value: string; tip: string; tone: MetricTone }

export const METRIC_TIPS = {
  picked: "Share of this skill's own requests where it was the skill chosen",
  lift: "How much more of the expected answer it got right with the skill than without it, in percentage points",
  checks: "Share of output checks passed when the skill ran end to end on its test inputs",
} as const;

const pct = (n: number) => `${Math.round(n * 100)}%`;

/** The three numbers a reader acts on: is it chosen, does it help, does it run. Thresholds match the scorecard's colouring. */
export function headlineMetrics(sc: HeadlineScore | null | undefined): HeadlineMetric[] {
  const t = sc?.triggerAcc ?? null, l = sc?.lift ?? null, a = sc?.agentPass ?? null;
  return [
    { key: "picked", label: "Picked correctly", value: t == null ? "—" : pct(t), tip: METRIC_TIPS.picked, tone: t == null ? "none" : t < 0.8 ? "bad" : "neutral" },
    { key: "lift", label: "Better with it", value: l == null ? "—" : `${l > 0 ? "+" : ""}${Math.round(l * 100)} pts`, tip: METRIC_TIPS.lift, tone: l == null ? "none" : l < 0 ? "bad" : l >= 0.2 ? "good" : "neutral" },
    { key: "checks", label: "End-to-end checks", value: a == null ? "—" : pct(a), tip: METRIC_TIPS.checks, tone: a == null ? "none" : a < 0.8 ? "bad" : "neutral" },
  ];
}

/** One sentence that says what the skill gives you. Prefers the skill's own card line; otherwise the first sentence of
 *  the given summary, cut at a word boundary so the header never grows past one line of purpose. */
export function purposeLine(text: string, max = 160): string {
  const clean = text.replace(/\s+/g, " ").trim().replace(/^Use (when|for)\s+/i, "");
  const first = clean.match(/^.*?[.!?](?=\s|$)/)?.[0] ?? clean;
  const s = first.charAt(0).toUpperCase() + first.slice(1);
  if (s.length <= max) return s;
  const cut = s.slice(0, max - 1);
  return `${cut.slice(0, Math.max(cut.lastIndexOf(" "), 1)).replace(/[,;:\s—-]+$/, "")}…`;
}

/** A library skill id looks like "<domain>/<name>" and must be one this deployment ships. */
export function isLibrarySkillId(id: string, known: readonly string[]): boolean {
  return /^[a-z][a-z-]*\/[a-z0-9][a-z0-9-]*$/.test(id) && known.includes(id);
}

/** Where to publish a new version of a library skill: the workspace skill imported from it (its page has
 *  "Create version from library"), or the import screen when the workspace has not imported it yet. */
export function buildSideHref(
  repoId: string,
  versions: readonly { skill_id: string; version: number; source: { kind: string; repo_skill?: string | null } }[],
  wsSkills: readonly { id: string; slug: string }[],
): string {
  const slugById = new Map(wsSkills.map((s) => [s.id, s.slug]));
  const match = versions
    .filter((v) => v.source.kind === "repo" && v.source.repo_skill === repoId && slugById.get(v.skill_id))
    .sort((a, b) => b.version - a.version)[0];
  return match ? `/skills/${encodeURIComponent(slugById.get(match.skill_id) as string)}/` : "/pipeline?import=1";
}

/** The route the "Publish a new version" link points at; it resolves the workspace skill at request time. */
export const publishHref = (repoId: string) => `/library/publish?skill=${encodeURIComponent(repoId)}`;
