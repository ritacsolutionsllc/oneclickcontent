import { z } from "zod";
import { PLATFORM_LIMITS, TONES, type Platform } from "./plans";

const postSchema = z.object({
  platform: z.string().min(1),
  copy: z.string().min(1),
  hashtags: z.array(z.string().min(1)).min(3).max(12).default([]),
  image_idea: z.string().default(""),
  post_time: z.string().default(""),
});

const weekSchema = z.object({
  days: z
    .array(
      z.object({
        day: z.number().int().min(1).max(7),
        posts: z.array(postSchema).min(1),
      })
    )
    .min(1)
    .max(7),
});

export type GeneratedWeek = z.infer<typeof weekSchema>;
export type GeneratedPost = z.infer<typeof postSchema>;

const MAX_SOURCE_CHARS = 12_000;

function truncate(text: string): string {
  return text.length > MAX_SOURCE_CHARS
    ? text.slice(0, MAX_SOURCE_CHARS) + "\n\n[...truncated]"
    : text;
}

export interface GenerateOptions {
  sourceText: string;
  tone: string;
  platforms: Platform[];
  days: number;
  brandKit?: {
    name?: string;
    audience?: string | null;
    voice?: string | null;
    banned_words?: string | null;
    default_hashtags?: string | null;
  } | null;
  watermark?: boolean;
}

export function buildPrompt(opts: GenerateOptions): string {
  const limits = opts.platforms
    .map((p) => `- ${p}: max ${PLATFORM_LIMITS[p] ?? 1000} characters of copy`)
    .join("\n");

  const brand = opts.brandKit
    ? `BRAND KIT (must be respected):
- Business name: ${opts.brandKit.name ?? "n/a"}
- Target audience: ${opts.brandKit.audience ?? "n/a"}
- Brand voice notes: ${opts.brandKit.voice ?? "n/a"}
- Banned words (NEVER use these): ${opts.brandKit.banned_words ?? "none"}
- Always include these hashtags where natural: ${opts.brandKit.default_hashtags ?? "none"}
`
    : "BRAND KIT: none provided.\n";

  return `You are an expert social media content strategist. Turn ONE piece of source content into a full week of social media posts.

${brand}
TONE: ${opts.tone}
NUMBER OF DAYS: ${opts.days}
PLATFORMS (write exactly one post per platform for each day):
${limits}

SOURCE CONTENT:
"""
${truncate(opts.sourceText)}
"""

RULES:
1. For EVERY day (1..${opts.days}) and EVERY platform listed above, produce exactly one post.
2. Copy must respect each platform's character limit and native style (hooks, line breaks, emojis where fitting).
3. Provide 5-10 relevant hashtags per post (no # symbol duplication, include the # symbol).
4. Provide a concrete visual/image idea for each post (what the image or short video should show).
5. Suggest the best posting time for each platform in 24h format like "09:00" (consider the platform's audience).
6. Vary angles across days: day 1 announcement/hook, then tips, story, data, objection-handling, recap, CTA. Never repeat the same angle twice for the same platform.
7. Do not invent facts that contradict the source. Do not use banned words from the brand kit.
${opts.watermark ? '8. IMPORTANT: Append this exact line as the last line of every post copy: "\\n— Made with OneClick Content"' : ""}

Respond with STRICT JSON ONLY. No markdown, no commentary. Shape:
{"days":[{"day":1,"posts":[{"platform":"<exact platform name>","copy":"...","hashtags":["#..."],"image_idea":"...","post_time":"HH:MM"}]}]}`;
}

function extractJson(raw: string): unknown {
  let text = raw.trim();
  if (text.startsWith("```")) {
    text = text.replace(/^```(?:json)?\s*/, "").replace(/\s*```$/, "");
  }
  const start = text.indexOf("{");
  const end = text.lastIndexOf("}");
  if (start === -1 || end === -1) throw new Error("No JSON found in response");
  return JSON.parse(text.slice(start, end + 1));
}

function enforceLimits(week: GeneratedWeek, opts: GenerateOptions): GeneratedWeek {
  for (const day of week.days) {
    day.posts = day.posts.filter((p) =>
      (opts.platforms as string[]).includes(p.platform)
    );
    for (const post of day.posts) {
      const limit = PLATFORM_LIMITS[post.platform];
      if (limit && post.copy.length > limit) {
        post.copy = post.copy.slice(0, limit - 1).trimEnd() + "…";
      }
    }
  }
  return week;
}

async function callMistral(prompt: string): Promise<unknown> {
  const res = await fetch("https://api.mistral.ai/v1/chat/completions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${process.env.MISTRAL_API_KEY}`,
    },
    body: JSON.stringify({
      model: "mistral-large-latest",
      messages: [
        { role: "system", content: "You output only valid strict JSON." },
        { role: "user", content: prompt },
      ],
      temperature: 0.7,
      response_format: { type: "json_object" },
    }),
  });

  if (!res.ok) {
    const body = await res.text();
    throw new Error(`Mistral API error ${res.status}: ${body.slice(0, 300)}`);
  }

  const data = await res.json();
  return extractJson(data.choices?.[0]?.message?.content ?? "");
}

/**
 * Sends source text + brand kit + tone + platforms to Mistral and returns a
 * validated week of posts. Retries once with stricter instructions if the
 * JSON fails validation.
 */
export async function generateWeek(
  opts: GenerateOptions
): Promise<GeneratedWeek> {
  const prompt = buildPrompt(opts);
  let lastError: unknown = null;

  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const json = await callMistral(
        attempt === 0
          ? prompt
          : `${prompt}\n\nCRITICAL: Your previous response was invalid JSON or had the wrong shape. Return ONLY valid strict JSON matching the exact shape requested. Every day must include one post per platform.`
      );
      const parsed = weekSchema.parse(json);
      return enforceLimits(parsed, opts);
    } catch (err) {
      lastError = err;
    }
  }

  throw new Error(
    `AI generation failed validation after retry: ${
      lastError instanceof Error ? lastError.message : String(lastError)
    }`
  );
}
