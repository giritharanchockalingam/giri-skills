/* "Publish a new version" from a library skill page. The library pages are static, so which workspace skill was
 * imported from the library skill is resolved here, per signed-in workspace, and the browser is sent to its Build page
 * (where "Create version from library", evaluation, review and publish live), or to the import screen. Reads only. */
import { NextResponse, type NextRequest } from "next/server";
import { requireWorkspace } from "@/lib/factory/db";
import { loadPipeline } from "@/lib/db/skills";
import { skills } from "@/lib/data";
import { buildSideHref, isLibrarySkillId } from "@/lib/skillHeadline";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const id = request.nextUrl.searchParams.get("skill") ?? "";
  if (!isLibrarySkillId(id, skills.map((s) => s.id))) return NextResponse.redirect(new URL("/library/", request.url), 303);
  const ctx = await requireWorkspace();
  const { versions, skills: wsSkills } = await loadPipeline(ctx.supabase, ctx.workspace.id);
  return NextResponse.redirect(new URL(buildSideHref(id, versions, wsSkills), request.url), 303);
}
