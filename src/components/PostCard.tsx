"use client";

import { useState } from "react";
import type { PostData } from "@/lib/types";
import { PLATFORM_LIMITS } from "@/lib/plans";

interface Props {
  post: PostData;
  onPatch?: (patch: Partial<PostData>) => void;
  onRegenerate?: () => Promise<void>;
  busy?: boolean;
}

export default function PostCard({ post, onPatch, onRegenerate, busy }: Props) {
  const [editing, setEditing] = useState(false);
  const [copied, setCopied] = useState(false);
  const limit = PLATFORM_LIMITS[post.platform];
  const over = limit ? post.copy.length > limit : false;

  async function copyText() {
    const text = `${post.copy}\n\n${post.hashtags.join(" ")}`;
    await navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  }

  return (
    <div
      className={`card animate-pop flex h-full flex-col p-4 ${
        post.is_favorite ? "ring-2 ring-lime" : ""
      } ${over ? "border-red-400" : ""}`}
    >
      <div className="mb-2 flex items-center justify-between gap-2">
        <span className="rounded-full bg-primary/10 px-2.5 py-0.5 text-xs font-semibold text-primary">
          {post.platform}
        </span>
        <div className="flex items-center gap-1">
          {onRegenerate && (
            <button
              onClick={onRegenerate}
              disabled={busy}
              title="Regenerate this post"
              className="rounded-lg px-2 py-1 text-sm transition hover:bg-slate-100 disabled:opacity-50 dark:hover:bg-slate-800"
            >
              🔄
            </button>
          )}
          {onPatch && (
            <button
              onClick={() => onPatch({ is_favorite: !post.is_favorite })}
              title="Favorite"
              className="rounded-lg px-2 py-1 text-sm transition hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              {post.is_favorite ? "⭐" : "☆"}
            </button>
          )}
        </div>
      </div>

      {editing ? (
        <textarea
          autoFocus
          className="input min-h-[140px] flex-1 text-sm"
          value={post.copy}
          onChange={(e) => onPatch?.({ copy: e.target.value })}
          onBlur={() => setEditing(false)}
        />
      ) : (
        <p
          className={`flex-1 whitespace-pre-wrap text-sm ${
            onPatch ? "cursor-text" : ""
          }`}
          onClick={() => onPatch && setEditing(true)}
        >
          {post.copy}
        </p>
      )}

      <p className="mt-2 text-xs text-lime-600 dark:text-lime">{post.hashtags.join(" ")}</p>

      <div className="mt-3 space-y-1 border-t border-slate-100 pt-3 text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
        <p>🖼️ {post.image_idea}</p>
        <p>⏰ Best time: <span className="font-medium">{post.post_time || "—"}</span></p>
        {limit && (
          <p className={over ? "font-semibold text-red-500" : ""}>
            {post.copy.length}/{limit} characters
          </p>
        )}
      </div>

      <div className="mt-3 flex gap-2">
        <button onClick={copyText} className="btn-ghost flex-1 !px-2 !py-1.5 text-xs">
          {copied ? "✓ Copied" : "Copy"}
        </button>
        {onPatch && (
          <button
            onClick={() => setEditing((v) => !v)}
            className="btn-ghost !px-2 !py-1.5 text-xs"
          >
            {editing ? "Done" : "Edit"}
          </button>
        )}
      </div>
    </div>
  );
}
