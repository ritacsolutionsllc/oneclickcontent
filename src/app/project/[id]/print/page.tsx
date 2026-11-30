import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getUserRow } from "@/lib/usage";
import { planOf } from "@/lib/plans";
import type { DayData, PostData } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function PrintPage({
  params,
}: {
  params: { id: string };
}) {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) notFound();

  const row = await getUserRow(user.id);
  if (!row || !["pro", "agency"].includes(planOf(row.plan))) {
    redirect("/dashboard?upgrade=pdf");
  }

  const { data: project } = await supabase
    .from("projects")
    .select("id, user_id, tone, days, created_at")
    .eq("id", params.id)
    .eq("user_id", user.id)
    .single();
  if (!project) notFound();

  const { data: posts } = await supabase
    .from("posts")
    .select("day, platform, copy, hashtags, image_idea, post_time, is_favorite")
    .eq("project_id", project.id)
    .order("sort_index", { ascending: true });

  const byDay = new Map<number, PostData[]>();
  for (const p of (posts ?? []) as PostData[]) {
    const list = byDay.get(p.day) ?? [];
    list.push(p);
    byDay.set(p.day, list);
  }
  const days = [...byDay.keys()].sort((a, b) => a - b);

  return (
    <main className="mx-auto max-w-3xl px-8 py-10 print:px-0">
      <h1 className="text-2xl font-extrabold">
        OneClick Content — {project.days}-day plan
      </h1>
      <p className="mb-8 text-sm text-slate-500">
        Tone: {project.tone} · {new Date(project.created_at).toLocaleDateString()}
      </p>

      {days.map((day) => (
        <section key={day} className="mb-8 break-inside-avoid">
          <h2 className="mb-3 border-b-2 border-slate-900 pb-1 text-lg font-bold">
            Day {day}
          </h2>
          {(byDay.get(day) ?? []).map((p, i) => (
            <div key={i} className="mb-5">
              <p className="font-semibold">
                {p.platform} · {p.post_time}
                {p.is_favorite ? " ⭐" : ""}
              </p>
              <p className="whitespace-pre-wrap">{p.copy}</p>
              <p className="text-sm">{p.hashtags.join(" ")}</p>
              <p className="text-sm text-slate-500">Image: {p.image_idea}</p>
            </div>
          ))}
        </section>
      ))}

      <script
        dangerouslySetInnerHTML={{ __html: "window.print()" }}
      />
    </main>
  );
}
