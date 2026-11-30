import Link from "next/link";
import { notFound } from "next/navigation";
import Navbar from "@/components/Navbar";
import ProjectView from "@/components/ProjectView";
import { createClient } from "@/lib/supabase/server";
import { getUserRow } from "@/lib/usage";
import type { DayData, PostData } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function ProjectPage({
  params,
}: {
  params: { id: string };
}) {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) notFound();

  const { data: project } = await supabase
    .from("projects")
    .select("id, user_id, tone, days, platforms, source_type, created_at")
    .eq("id", params.id)
    .eq("user_id", user.id)
    .single();
  if (!project) notFound();

  const { data: posts } = await supabase
    .from("posts")
    .select("id, day, platform, copy, hashtags, image_idea, post_time, is_favorite")
    .eq("project_id", project.id)
    .order("sort_index", { ascending: true });

  const row = await getUserRow(user.id);

  const byDay = new Map<number, PostData[]>();
  for (const p of (posts ?? []) as PostData[]) {
    const list = byDay.get(p.day) ?? [];
    list.push(p);
    byDay.set(p.day, list);
  }
  const days: DayData[] = [...byDay.keys()]
    .sort((a, b) => a - b)
    .map((day) => ({ day, posts: byDay.get(day)! }));

  return (
    <>
      <Navbar />
      <main className="mx-auto max-w-6xl px-4 py-8">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-sm text-slate-500">
              <Link href="/dashboard" className="hover:text-primary">
                ← Dashboard
              </Link>{" "}
              · {new Date(project.created_at).toLocaleString()} · {project.tone}
            </p>
            <h1 className="text-3xl font-extrabold">
              {project.days}-day content plan
            </h1>
          </div>
        </div>
        <ProjectView
          projectId={project.id}
          initialDays={days}
          tone={project.tone}
          canExport={row ? row.plan === "pro" || row.plan === "agency" : false}
          plan={row?.plan ?? "free"}
        />
      </main>
    </>
  );
}
