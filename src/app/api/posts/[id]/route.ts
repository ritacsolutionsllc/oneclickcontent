import { NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";

const patchSchema = z.object({
  copy: z.string().min(1).max(70000).optional(),
  hashtags: z.array(z.string()).optional(),
  image_idea: z.string().max(2000).optional(),
  post_time: z.string().max(20).optional(),
  is_favorite: z.boolean().optional(),
});

export async function PATCH(
  request: Request,
  { params }: { params: { id: string } }
) {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Not authenticated" }, { status: 401 });

  let patch: z.infer<typeof patchSchema>;
  try {
    patch = patchSchema.parse(await request.json());
  } catch {
    return NextResponse.json({ error: "Invalid patch" }, { status: 400 });
  }

  const { data: post, error } = await supabase
    .from("posts")
    .update(patch)
    .eq("id", params.id)
    .select("id, project_id, day, platform, copy, hashtags, image_idea, post_time, is_favorite")
    .single();

  if (error || !post) return NextResponse.json({ error: "Post not found" }, { status: 404 });

  const { data: ownership } = await supabase
    .from("projects")
    .select("id")
    .eq("id", post.project_id)
    .eq("user_id", user.id)
    .maybeSingle();

  if (!ownership) return NextResponse.json({ error: "Not found" }, { status: 404 });

  return NextResponse.json({ post });
}
