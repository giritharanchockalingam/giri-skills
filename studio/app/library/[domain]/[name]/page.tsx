import { humanName } from "@/lib/names";
import Link from "next/link";
import { verdictInfo, agentVerdictInfo } from "@/lib/verdict";
import { loadRepoSkill, repoSkillParams, type RepoParams } from "@/lib/repoSkill";
import { VerdictBadge, AgentBadge } from "@/components/Badge";

export function generateStaticParams() { return repoSkillParams(); }
export const dynamicParams = false;

export async function generateMetadata({ params }: { params: RepoParams }) {
  const { name } = await params;
  return { title: `${humanName(name)} · Library · Skills Factory` };
}

const plural = (n: number, w: string) => `${n} ${w}${n === 1 ? "" : "s"}`;

/** Overview: the details behind the header, folded. Each row says what it holds; open one to read it. */
export default async function RepoSkillOverview({ params }: { params: RepoParams }) {
  const d = await loadRepoSkill(params);
  const { skill, score: sc, proposal, agentCases } = d;
  const a = skill.agent;
  const info = verdictInfo(sc?.verdict), agentInfo = agentVerdictInfo(sc?.agentVerdict);
  const useWhen = skill.description.match(/^.*?[.!?](?=\s|$)/)?.[0] ?? skill.description;
  const agentPassed = agentCases.reduce((n, c) => n + c.passed, 0), agentTotal = agentCases.reduce((n, c) => n + c.total, 0);
  return (
    <div className="stack min-w-0" style={{ maxWidth: 880 }}>
      <details className="card card-pad disclosure">
        <summary>When to use it</summary>
        <p className="mt-3" style={{ maxWidth: "84ch" }}>{useWhen}</p>
        <dl className="kv mt-3">
          <dt>Runs</dt><dd>{a ? <>{plural(a.steps.length, "step")} ({a.steps.map((s) => s.kind).join(", ")})</> : <span className="none">As instructions only</span>}</dd>
        </dl>
      </details>
      <details className="card card-pad disclosure">
        <summary>Inputs and outputs <span className="caption font-normal">{a ? `${plural(a.inputs.length, "input")} · ${plural(a.outputs.length, "output")}` : "not declared"}</span></summary>
        {!a || a.inputs.length === 0 ? <p className="none mt-2">{a ? "No inputs." : "Nothing to supply."}</p> : (
          <div className="tablewrap"><table className="mini agent-inputs mt-2">
            <thead><tr><th>Name</th><th>Required</th><th>Type</th></tr></thead>
            <tbody>{a.inputs.map((i) => (
              <tr key={i.name}><td><code>{i.name}</code></td><td>{i.required ? <span className="agent-req">yes</span> : <span className="muted">no</span>}</td><td className="muted">{i.type || "—"}</td></tr>
            ))}</tbody>
          </table></div>
        )}
        {a && a.outputs.length > 0 && (
          <ul className="agent-list mt-3">{a.outputs.map((o) => <li key={o.path}><code>{o.path}</code>{o.checks.length > 0 && <span className="caption">{plural(o.checks.length, "check")}</span>}</li>)}</ul>
        )}
      </details>
      <details className="card card-pad disclosure">
        <summary>Evidence <span className="caption font-normal">{plural(skill.cases.length, "eval case")} · {plural(agentCases.length, "end-to-end case")}</span></summary>
        <dl className="kv mt-3">
          <dt>Eval verdict</dt><dd><VerdictBadge v={sc?.verdict} small /><div className="caption mt-1">{info.explanation}</div></dd>
          <dt>End to end</dt><dd><AgentBadge v={sc?.agentVerdict} small />{agentTotal > 0 && <span className="caption"> {agentPassed} of {agentTotal} checks</span>}<div className="caption mt-1">{agentInfo.explanation}</div></dd>
          <dt>Results</dt><dd><Link href={`${d.base}/evals/`} className="link">Open the Evals tab</Link></dd>
          {proposal && <><dt>Finding</dt><dd><Link href={`/findings/#${proposal.number}`} className="link-flame">Fix proposal #{proposal.number} →</Link> <span className="caption tnum">{proposal.stats}</span></dd></>}
        </dl>
      </details>
    </div>
  );
}
