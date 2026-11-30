import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function GET() {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Not authenticated" }, { status: 401 });

  const { data, error } = await supabase
    .from("projects")
    .select("id, source_type, tone, platforms, days, created_at")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false })
    .limit(20);

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ projects: data });
}

export async function POST(request: Request) {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Not authenticated" }, { status: 401 });

  const body = await request.json();
  const { project, posts } = body as {
    project: {
      source_type: string;
      source_input: string;
      tone: string;
      platforms: string[];
      days: number;
      brand_kit_id: string | null;
    };
    posts: Array<{
      day: number;
      platform: string;
      copy: string;
      hashtags: string[];
      image_idea: string;
      post_time: string;
    }>;
  };

  if (!project || !Array.isArray(posts) || posts.length === 0) {
    return NextResponse.json({ error: "Missing project or posts" }, { status: 400 });
  }

  const { data: inserted, error } = await supabase
    .from("projects")
    .insert({ ...project, user_id: user.id })
    .select("id")
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  const { error: postsError } = await supabase.from("posts").insert(
    posts.map((p, i) => ({ ...p, project_id: inserted.id, sort_index: i }))
  );

  if (postsError) return NextResponse.json({ error: postsError.message }, { status: 500 });

  return NextResponse.json({ id: inserted.id });
}
