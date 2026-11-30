"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import CalendarGrid from "./CalendarGrid";
import UpgradeModal from "./UpgradeModal";
import { createClient } from "@/lib/supabase/client";
import type { DayData, PostData } from "@/lib/types";
import { planOf, type Plan } from "@/lib/plans";

interface Props {
  projectId: string;
  initialDays: DayData[];
  tone: string;
  canExport: boolean;
  plan: string;
}

export default function ProjectView({
  projectId,
  initialDays,
  tone,
  canExport,
  plan,
}: Props) {
  const router = useRouter();
  const [days, setDays] = useState<DayData[]>(initialDays);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [upgrade, setUpgrade] = useState<string | null>(null);
  const [exportError, setExportError] = useState<string | null>(null);

  async function patchSavedPost(postId: string, patch: Partial<PostData>) {
    setDays((prev) =>
      prev.map((d) => ({
        ...d,
        posts: d.posts.map((p) => (p.id === postId ? { ...p, ...patch } : p)),
      }))
    );
    await fetch(`/api/posts/${postId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(patch),
    });
  }

  async function regeneratePost(postId: string | undefined) {
    if (!postId) return;
    setBusyId(postId);
    try {
      const res = await fetch("/api/regenerate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ postId, tone }),
      });
      const data = await res.json();
      if (!res.ok) {
        if (data.upgrade) setUpgrade(data.error);
        return;
      }
      const updated = data.post as PostData;
      setDays((prev) =>
        prev.map((d) => ({
          ...d,
          posts: d.posts.map((p) => (p.id === postId ? { ...p, ...updated } : p)),
        }))
      );
    } finally {
      setBusyId(null);
    }
  }

  async function copyAll() {
    const text = days
      .flatMap((d) =>
        d.posts.map(
          (p) =>
            `Day ${d.day} — ${p.platform} (${p.post_time})\n${p.copy}\n${p.hashtags.join(" ")}\nImage: ${p.image_idea}`
        )
      )
      .join("\n\n---\n\n");
    await navigator.clipboard.writeText(text);
  }

  async function handleExport() {
    setExportError(null);
    const res = await fetch(`/api/export/${projectId}`);
    if (res.status === 402) {
      setUpgrade("CSV/PDF export is available on the Pro plan.");
      return;
    }
    if (!res.ok) {
      setExportError("Export failed");
      return;
    }
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `oneclick-project-${projectId.slice(0, 8)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  function handlePdf() {
    if (!canExport) {
      setUpgrade("PDF export is available on the Pro plan.");
      return;
    }
    window.open(`/project/${projectId}/print`, "_blank");
  }

  async function deleteProject() {
    if (!confirm("Delete this project? This cannot be undone.")) return;
    await fetch(`/api/projects/${projectId}`, { method: "DELETE" });
    router.push("/dashboard");
    router.refresh();
  }

  return (
    <>
      <UpgradeModal
        open={!!upgrade}
        reason={upgrade ?? undefined}
        currentPlan={planOf(plan) as Plan}
        onClose={() => setUpgrade(null)}
      />
      <div className="mb-4 flex flex-wrap gap-2">
        <button onClick={copyAll} className="btn-ghost !py-2 text-sm">📋 Copy all</button>
        <button onClick={handleExport} className="btn-ghost !py-2 text-sm">⬇️ Download CSV</button>
        <button onClick={handlePdf} className="btn-ghost !py-2 text-sm">🖨️ Download PDF</button>
        <button
          onClick={deleteProject}
          className="btn-ghost !py-2 text-sm !text-red-500 hover:!border-red-500"
        >
          🗑 Delete
        </button>
      </div>
      {exportError && <p className="mb-3 text-sm text-red-500">{exportError}</p>}
      <CalendarGrid
        days={days}
        onPatchPost={(id, patch) => id && patchSavedPost(id, patch)}
        onRegeneratePost={regeneratePost}
      />
    </>
  );
}
