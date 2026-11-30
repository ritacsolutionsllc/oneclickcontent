import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { getUserRow } from "@/lib/usage";
import { PLANS, planOf } from "@/lib/plans";

function csvEscape(value: string): string {
  return `"${value.replace(/"/g, '""')}"`;
}

export async function GET(
  _request: Request,
  { params }: { params: { id: string } }
) {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Not authenticated" }, { status: 401 });

  const row = await getUserRow(user.id);
  if (!row) return NextResponse.json({ error: "User record missing" }, { status: 500 });
  const plan = planOf(row.plan);
  if (!PLANS[plan].exportEnabled) {
    return NextResponse.json(
      { error: "CSV/PDF export is available on the Pro plan.", upgrade: true },
      { status: 402 }
    );
  }

  const { data: project } = await supabase
    .from("projects")
    .select("id, user_id, tone, days, created_at")
    .eq("id", params.id)
    .eq("user_id", user.id)
    .single();
  if (!project) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const { data: posts } = await supabase
    .from("posts")
    .select("day, platform, copy, hashtags, image_idea, post_time, is_favorite")
    .eq("project_id", project.id)
    .order("day", { ascending: true });

  const header = "day,platform,copy,hashtags,image_idea,post_time,is_favorite";
  const rows = (posts ?? []).map((p) =>
    [
      p.day,
      p.platform,
      p.copy,
      (p.hashtags ?? []).join(" "),
      p.image_idea ?? "",
      p.post_time ?? "",
      p.is_favorite ? "yes" : "no",
    ]
      .map((v) => csvEscape(String(v)))
      .join(",")
  );

  const csv = [header, ...rows].join("\n");

  return new NextResponse(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="oneclick-project-${project.id.slice(0, 8)}.csv"`,
    },
  });
}
