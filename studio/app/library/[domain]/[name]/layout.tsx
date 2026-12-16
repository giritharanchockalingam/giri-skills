import { humanName, displayDescription, whatYouGet } from "@/lib/names";
import Link from "next/link";
import { loadRepoSkill, repoSkillParams, REPO_TABS, type RepoParams } from "@/lib/repoSkill";
import { headlineMetrics, purposeLine, publishHref, type MetricTone } from "@/lib/skillHeadline";
import { VerdictBadge, AgentBadge } from "@/components/Badge";
import { DetailHead } from "@/components/DetailHead";
import { TabBar } from "@/components/TabBar";

export function generateStaticParams() { return repoSkillParams(); }
export const dynamicParams = false;

export async function generateMetadata({ params }: { params: Promise<{ domain: string; name: string }> }) { const { name } = await params; return { title: `${humanName(name)} · Library · Skills Factory` }; }

const TONE: Record<MetricTone, string> = { good: "stat-num num-pos", bad: "stat-num num-neg", neutral: "stat-num", none: "muted" };

/** Repository skill header: name and status, one line of purpose, three numbers (meaning on hover), one primary action
 *  and the way to publish a new version. Everything else sits behind the tabs or folded on the overview. */
export default async function RepoSkillLayout({ children, params }: { children: React.ReactNode; params: RepoParams }) {
  const d = await loadRepoSkill(params);
  const { skill, score: sc } = d;
  const fileCount = skill.files.references.length + skill.files.assets.length + skill.files.scripts.length;
  const tabs = REPO_TABS.map((t) => ({ ...t, count: t.seg === "evals" ? skill.cases.length + d.agentCases.length : t.seg === "files" ? fileCount : undefined }));
  const card = (skill as { card?: string }).card;
  return (
    <>
      <DetailHead
        crumbs={<><Link href="/library/" className="link">Library</Link> <span aria-hidden="true">›</span> {d.domain}</>}
        title={humanName(skill.name)}
        pills={<><VerdictBadge v={sc?.verdict} small /><AgentBadge v={sc?.agentVerdict} small /></>}
        description={purposeLine(displayDescription(card || whatYouGet(skill.description)))}
        meta={<>{skill.name}{skill.metadata.version && <> · v{skill.metadata.version}</>}{skill.metadata.author && <> · {skill.metadata.author}</>}</>}
        stats={headlineMetrics(sc).map((m) => ({ label: m.label, value: <span className={TONE[m.tone]}>{m.value}</span>, title: m.tip }))}
        primary={skill.agent ? <Link href={`${d.base}/test/`} className="btn btn-primary">Test skill</Link> : <Link href={`${d.base}/instructions/`} className="btn btn-primary">Read instructions</Link>}
        secondary={<Link href={publishHref(d.id)} className="btn btn-secondary" prefetch={false}>Publish a new version →</Link>}
      />
      <TabBar base={d.base} tabs={tabs} keep={[]} label="Skill views" />
      {children}
    </>
  );
}
