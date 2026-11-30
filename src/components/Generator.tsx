"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import CalendarGrid from "./CalendarGrid";
import UpgradeModal from "./UpgradeModal";
import { createClient } from "@/lib/supabase/client";
import { PLATFORMS, TONES, PLANS, planOf } from "@/lib/plans";
import { DAY_NAMES, type DayData } from "@/lib/types";

interface BrandKitOption {
  id: string;
  name: string;
}

interface Props {
  plan: string;
  used: number;
  brandKits: BrandKitOption[];
}

export default function Generator({ plan, used, brandKits }: Props) {
  const router = useRouter();
  const [sourceType, setSourceType] = useState<"url" | "youtube" | "text">("text");
  const [sourceInput, setSourceInput] = useState("");
  const [platforms, setPlatforms] = useState<string[]>([...PLATFORMS]);
  const [tone, setTone] = useState<string>("Professional");
  const [days, setDays] = useState(7);
  const [brandKitId, setBrandKitId] = useState<string>("");
  const [loading, setLoading] = useState(false);
  const [loadingLabel, setLoadingLabel] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [upgradeReason, setUpgradeReason] = useState<string | null>(null);
  const [result, setResult] = useState<DayData[] | null>(null);
  const [saving, setSaving] = useState(false);

  const planConfig = PLANS[planOf(plan)];
  const maxDays = planConfig.maxDays;

  function togglePlatform(p: string) {
    setPlatforms((prev) =>
      prev.includes(p) ? prev.filter((x) => x !== p) : [...prev, p]
    );
  }

  async function generate() {
    setError(null);
    setUpgradeReason(null);
    setResult(null);

    if (!sourceInput.trim()) {
      setError("Paste a link or some text first.");
      return;
    }
    if (platforms.length === 0) {
      setError("Pick at least one platform.");
      return;
    }

    setLoading(true);
    const labels = DAY_NAMES.slice(0, days);
    let labelIdx = 0;
    setLoadingLabel(`Writing ${labels[0]}...`);
    const ticker = setInterval(() => {
      labelIdx = (labelIdx + 1) % labels.length;
      setLoadingLabel(`Writing ${labels[labelIdx]}...`);
    }, 1800);

    try {
      const res = await fetch("/api/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sourceType,
          sourceInput,
          tone,
          platforms,
          days: Math.min(days, maxDays),
          brandKitId: brandKitId || null,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        if (data.upgrade) setUpgradeReason(data.error);
        else setError(data.error ?? "Generation failed");
        router.refresh();
        return;
      }

      setResult(data.week.days as DayData[]);
      router.refresh();
    } catch {
      setError("Network error — please try again.");
    } finally {
      clearInterval(ticker);
      setLoading(false);
    }
  }

  async function saveProject() {
    if (!result) return;
    setSaving(true);
    setError(null);
    const supabase = createClient();

    // Persist source verbatim for regenerate; store the input as given.
    const { data: project, error: projErr } = await supabase
      .from("projects")
      .insert({
        source_type: sourceType,
        source_input: sourceInput.slice(0, 100000),
        tone,
        platforms,
        days: Math.min(days, maxDays),
        brand_kit_id: brandKitId || null,
      })
      .select("id")
      .single();

    if (projErr || !project) {
      setError(projErr?.message ?? "Could not save project");
      setSaving(false);
      return;
    }

    const posts = result.flatMap((d) =>
      d.posts.map((p) => ({
        project_id: project.id,
        day: d.day,
        platform: p.platform,
        copy: p.copy,
        hashtags: p.hashtags,
        image_idea: p.image_idea,
        post_time: p.post_time,
      }))
    );

    const { error: postsErr } = await supabase.from("posts").insert(posts);
    setSaving(false);
    if (postsErr) {
      setError(postsErr.message);
      return;
    }
    router.push(`/project/${project.id}`);
  }

  function patchPost(postId: string | undefined, patch: Record<string, unknown>) {
    if (postId) return;
    setResult((prev) =>
      prev
        ? prev.map((d) => ({
            ...d,
            posts: d.posts.map((p) => ({ ...p, ...patch })),
          }))
        : prev
    );
  }

  const dayOptions = [3, 5, 7].filter((d) => d <= maxDays);

  return (
    <div className="space-y-6">
      <UpgradeModal
        open={!!upgradeReason}
        reason={upgradeReason ?? undefined}
        currentPlan={planOf(plan)}
        onClose={() => setUpgradeReason(null)}
      />

      <div className="card p-6">
        {/* Source */}
        <div className="mb-4 flex flex-wrap gap-2">
          {(
            [
              ["text", "📝 Paste text"],
              ["url", "🔗 Blog post URL"],
              ["youtube", "▶️ YouTube URL"],
            ] as const
          ).map(([type, label]) => (
            <button
              key={type}
              onClick={() => {
                setSourceType(type);
                setSourceInput("");
              }}
              className={`rounded-xl px-4 py-2 text-sm font-medium transition ${
                sourceType === type
                  ? "bg-primary text-white"
                  : "border border-slate-200 hover:border-primary dark:border-slate-700"
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {sourceType === "text" ? (
          <textarea
            className="input min-h-[140px]"
            placeholder="Paste your blog post, newsletter, notes, or any content here..."
            value={sourceInput}
            onChange={(e) => setSourceInput(e.target.value)}
          />
        ) : (
          <input
            type="url"
            className="input"
            placeholder={
              sourceType === "youtube"
                ? "https://youtube.com/watch?v=..."
                : "https://yourblog.com/post"
            }
            value={sourceInput}
            onChange={(e) => setSourceInput(e.target.value)}
          />
        )}

        {/* Options */}
        <div className="mt-5 grid gap-5 sm:grid-cols-3">
          <div className="sm:col-span-2">
            <span className="label">Platforms</span>
            <div className="flex flex-wrap gap-2">
              {PLATFORMS.map((p) => (
                <label
                  key={p}
                  className={`flex cursor-pointer items-center gap-2 rounded-xl border px-3 py-2 text-sm transition ${
                    platforms.includes(p)
                      ? "border-primary bg-primary/10 font-medium text-primary"
                      : "border-slate-200 dark:border-slate-700"
                  }`}
                >
                  <input
                    type="checkbox"
                    className="accent-[#2563EB]"
                    checked={platforms.includes(p)}
                    onChange={() => togglePlatform(p)}
                  />
                  {p}
                </label>
              ))}
            </div>
          </div>

          <div className="space-y-4">
            <div>
              <label className="label" htmlFor="tone">Tone</label>
              <select
                id="tone"
                className="input"
                value={tone}
                onChange={(e) => setTone(e.target.value)}
              >
                {TONES.map((t) => (
                  <option key={t} value={t}>{t}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="label" htmlFor="days">Days</label>
              <select
                id="days"
                className="input"
                value={days}
                onChange={(e) => setDays(Number(e.target.value))}
              >
                {dayOptions.map((d) => (
                  <option key={d} value={d}>{d} days</option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* Brand kit */}
        {planConfig.brandKits > 0 && brandKits.length > 0 && (
          <div className="mt-5">
            <label className="label" htmlFor="brandkit">Brand Kit</label>
            <select
              id="brandkit"
              className="input max-w-xs"
              value={brandKitId}
              onChange={(e) => setBrandKitId(e.target.value)}
            >
              <option value="">No brand kit</option>
              {brandKits.map((b) => (
                <option key={b.id} value={b.id}>{b.name}</option>
              ))}
            </select>
          </div>
        )}

        {/* Generate */}
        <button
          onClick={generate}
          disabled={loading}
          className="btn-primary mt-6 w-full shadow-glow !py-4 text-lg"
        >
          {loading ? (
            <span className="flex items-center gap-3">
              <span className="inline-block h-5 w-5 animate-spin rounded-full border-2 border-white border-t-transparent" />
              {loadingLabel}
            </span>
          ) : (
            "⚡ OneClick Generate"
          )}
        </button>

        {loading && (
          <div className="shimmer mt-3 h-2 w-full rounded-full" />
        )}

        {error && <p className="mt-3 text-sm text-red-500">{error}</p>}
      </div>

      {/* Results */}
      {result && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-xl font-bold">Your week is ready 🎉</h2>
            <div className="flex gap-2">
              <button
                onClick={async () => {
                  const text = result
                    .flatMap((d) =>
                      d.posts.map(
                        (p) =>
                          `Day ${d.day} — ${p.platform} (${p.post_time})\n${p.copy}\n${p.hashtags.join(" ")}\nImage: ${p.image_idea}`
                      )
                    )
                    .join("\n\n---\n\n");
                  await navigator.clipboard.writeText(text);
                }}
                className="btn-ghost !py-2 text-sm"
              >
                Copy all
              </button>
              <button onClick={saveProject} disabled={saving} className="btn-primary !py-2 text-sm">
                {saving ? "Saving..." : "💾 Save project"}
              </button>
            </div>
          </div>
          <CalendarGrid days={result} onPatchPost={patchPost} />
        </div>
      )}
    </div>
  );
}
