import { test } from "node:test";
import assert from "node:assert/strict";
import { headlineMetrics, purposeLine, isLibrarySkillId, buildSideHref, publishHref, METRIC_TIPS } from "../lib/skillHeadline.ts";

test("exactly three headline metrics, each explained on hover", () => {
  const m = headlineMetrics({ triggerAcc: 0.92, lift: 0.35, agentPass: 1 });
  assert.deepEqual(m.map((x) => x.key), ["picked", "lift", "checks"]);
  assert.deepEqual(m.map((x) => x.value), ["92%", "+35 pts", "100%"]);
  for (const x of m) assert.equal(x.tip, METRIC_TIPS[x.key]);
});

test("unmeasured numbers show a dash, never a made-up value", () => {
  for (const sc of [null, undefined, { triggerAcc: null, lift: null, agentPass: null }]) {
    const m = headlineMetrics(sc);
    assert.deepEqual(m.map((x) => x.value), ["—", "—", "—"]);
    assert.ok(m.every((x) => x.tone === "none"));
  }
});

test("tones follow the scorecard thresholds", () => {
  const [p, l, c] = headlineMetrics({ triggerAcc: 0.79, lift: -0.05, agentPass: 0.5 });
  assert.equal(p.tone, "bad"); assert.equal(l.tone, "bad"); assert.equal(c.tone, "bad");
  assert.equal(l.value, "-5 pts");
  assert.equal(headlineMetrics({ triggerAcc: 0.8, lift: 0.1, agentPass: 0.9 })[1].tone, "neutral");
  assert.equal(headlineMetrics({ triggerAcc: 0.8, lift: 0.2, agentPass: 0.9 })[1].tone, "good");
});

test("purpose is one sentence, capped at a word boundary", () => {
  assert.equal(purposeLine("Security findings by severity, with fixes"), "Security findings by severity, with fixes");
  assert.equal(purposeLine("Use when a PR needs review. It then writes a report."), "A PR needs review.");
  const long = purposeLine("word ".repeat(80));
  assert.ok(long.length <= 160 && long.endsWith("…"));
  assert.doesNotMatch(long, /\s…$/);
});

test("library skill ids are validated against what this deployment ships", () => {
  const known = ["build/security-review"];
  assert.equal(isLibrarySkillId("build/security-review", known), true);
  assert.equal(isLibrarySkillId("build/other", known), false);
  assert.equal(isLibrarySkillId("../etc/passwd", known), false);
  assert.equal(isLibrarySkillId("https://evil.example/x", known), false);
});

test("publish link resolves to the workspace skill imported from the library, newest version wins", () => {
  const ws = [{ id: "s1", slug: "security-review" }, { id: "s2", slug: "sec-review-copy" }];
  const versions = [
    { skill_id: "s1", version: 1, source: { kind: "repo", repo_skill: "build/security-review" } },
    { skill_id: "s2", version: 3, source: { kind: "repo", repo_skill: "build/security-review" } },
    { skill_id: "s9", version: 9, source: { kind: "repo", repo_skill: "build/security-review" } },   // another workspace's skill
    { skill_id: "s1", version: 5, source: { kind: "authored" } },
  ];
  assert.equal(buildSideHref("build/security-review", versions, ws), "/skills/sec-review-copy/");
});

test("a library skill the workspace has not imported goes to the import screen", () => {
  assert.equal(buildSideHref("build/security-review", [], [{ id: "s1", slug: "x" }]), "/pipeline?import=1");
  assert.equal(publishHref("build/security-review"), "/library/publish?skill=build%2Fsecurity-review");
});
