import { NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { getUserRow } from "@/lib/usage";
import { PLANS, planOf, PLATFORM_LIMITS } from "@/lib/plans";
import { generateWeek } from "@/lib/mistral";
import { rateLimit } from "@/lib/rate-limit";

const bodySchema = z.object({
  postId: z.string().uuid(),
  tone: z.string().min(1),
});

export async function POST(request: Request) {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Not authenticated" }, { status: 401 });

  const rl = rateLimit(`regen:${user.id}`, 30, 60 * 60 * 1000);
  if (!rl.ok) {
    return NextResponse.json({ error: "Rate limit reached, slow down." }, { status: 429 });
  }

  let body: z.infer<typeof bodySchema>;
  try {
    body = bodySchema.parse(await request.json());
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }

  const { data: post } = await supabase
    .from("posts")
    .select("id, project_id, day, platform, copy, hashtags, image_idea, post_time, is_favorite")
    .eq("id", body.postId)
    .single();
  if (!post) return NextResponse.json({ error: "Post not found" }, { status: 404 });

  const { data: project } = await supabase
    .from("projects")
    .select("id, user_id, source_input, source_type, brand_kit_id, platforms, days")
    .eq("id", post.project_id)
    .eq("user_id", user.id)
    .single();
  if (!project) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const row = await getUserRow(user.id);
  if (!row) return NextResponse.json({ error: "User record missing" }, { status: 500 });
  const plan = planOf(row.plan);

  let brandKit = null;
  if (project.brand_kit_id && PLANS[plan].brandKits > 0) {
    const { data } = await supabase
      .from("brand_kits")
      .select("name, audience, voice, banned_words, default_hashtags")
      .eq("id", project.brand_kit_id)
      .eq("user_id", user.id)
      .maybeSingle();
    brandKit = data;
  }

  try {
    const week = await generateWeek({
      sourceText: project.source_input,
      tone: body.tone,
      platforms: [post.platform as never],
      days: 1,
      brandKit,
      watermark: PLANS[plan].watermark,
    });

    const newPost = week.days[0]?.posts[0];
    if (!newPost) throw new Error("AI returned no post");

    const { data: updated, error } = await supabase
      .from("posts")
      .update({
        copy: newPost.copy,
        hashtags: newPost.hashtags,
        image_idea: newPost.image_idea,
        post_time: newPost.post_time,
      })
      .eq("id", post.id)
      .select()
      .single();

    if (error) throw new Error(error.message);
    return NextResponse.json({ post: updated });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Regeneration failed" },
      { status: 502 }
    );
  }
}
