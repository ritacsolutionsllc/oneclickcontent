import { NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { getUserRow, checkAndConsumeGeneration } from "@/lib/usage";
import { PLANS, planOf, PLATFORMS, PLATFORM_LIMITS } from "@/lib/plans";
import { generateWeek } from "@/lib/mistral";
import { extractArticle, fetchYoutubeTranscript } from "@/lib/extract";
import { rateLimit } from "@/lib/rate-limit";

const bodySchema = z.object({
  sourceType: z.enum(["url", "youtube", "text"]),
  sourceInput: z.string().min(1).max(500_000),
  tone: z.enum(TONES_()),
  platforms: z.array(z.string()).min(1),
  days: z.number().int().min(1).max(7),
  brandKitId: z.string().uuid().nullable().optional(),
});

function TONES_() {
  return ["Professional", "Friendly", "Bold", "Funny", "Inspirational"] as const;
}

export async function POST(request: Request) {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
  }

  const rl = rateLimit(`gen:${user.id}`, 10, 60 * 60 * 1000);
  if (!rl.ok) {
    return NextResponse.json(
      { error: `Rate limit reached. Try again in ${rl.retryAfterSec} seconds.` },
      { status: 429 }
    );
  }

  let body: z.infer<typeof bodySchema>;
  try {
    body = bodySchema.parse(await request.json());
  } catch (err) {
    return NextResponse.json(
      { error: `Invalid request: ${err instanceof Error ? err.message : "bad input"}` },
      { status: 400 }
    );
  }

  const row = await getUserRow(user.id);
  if (!row) {
    return NextResponse.json({ error: "User record missing" }, { status: 500 });
  }
  const plan = planOf(row.plan);
  const planConfig = PLANS[plan];

  // Backend plan enforcement
  if (body.platforms.some((p) => !(PLATFORMS as readonly string[]).includes(p))) {
    return NextResponse.json({ error: "Unknown platform" }, { status: 400 });
  }
  if (body.days > planConfig.maxDays) {
    return NextResponse.json(
      { error: `The ${planConfig.name} plan allows a maximum of ${planConfig.maxDays} days.`, upgrade: true },
      { status: 402 }
    );
  }

  const consume = await checkAndConsumeGeneration(row);
  if (!consume.ok) {
    return NextResponse.json({ error: consume.reason, upgrade: true }, { status: 402 });
  }

  // Extract source text
  let sourceText: string;
  try {
    if (body.sourceType === "url") {
      sourceText = await extractArticle(body.sourceInput);
    } else if (body.sourceType === "youtube") {
      sourceText = await fetchYoutubeTranscript(body.sourceInput);
    } else {
      sourceText = body.sourceInput;
    }
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to read source" },
      { status: 400 }
    );
  }

  // Brand kit (gated: Creator and above)
  let brandKit = null;
  if (body.brandKitId && planConfig.brandKits > 0) {
    const { data } = await supabase
      .from("brand_kits")
      .select("name, audience, voice, banned_words, default_hashtags")
      .eq("id", body.brandKitId)
      .eq("user_id", user.id)
      .maybeSingle();
    brandKit = data;
  }

  try {
    const week = await generateWeek({
      sourceText,
      tone: body.tone,
      platforms: body.platforms as never[],
      days: body.days,
      brandKit,
      watermark: planConfig.watermark,
    });

    return NextResponse.json({
      week,
      plan,
      platformLimits: PLATFORM_LIMITS,
      usage: {
        generations_used: row.generations_used + 1,
        monthly_limit: planConfig.generationsPerMonth,
      },
    });
  } catch (err) {
    // Refund the consumed generation on failure
    const admin = await import("@/lib/supabase/admin").then((m) => m.createAdminClient());
    await admin
      .from("users")
      .update({ generations_used: Math.max(0, row.generations_used) })
      .eq("id", user.id);

    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Generation failed" },
      { status: 502 }
    );
  }
}
