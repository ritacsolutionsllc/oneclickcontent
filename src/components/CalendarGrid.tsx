"use client";

import PostCard from "./PostCard";
import type { DayData, PostData } from "@/lib/types";

interface Props {
  days: DayData[];
  onPatchPost?: (postId: string | undefined, patch: Partial<PostData>) => void;
  onRegeneratePost?: (postId: string | undefined) => Promise<void>;
}

export default function CalendarGrid({ days, onPatchPost, onRegeneratePost }: Props) {
  return (
    <div className="overflow-x-auto pb-4">
      <div
        className="grid gap-4"
        style={{ gridTemplateColumns: `repeat(${days.length}, minmax(280px, 1fr))` }}
      >
        {days.map((d) => (
          <div key={d.day} className="min-w-0">
            <div className="mb-3 rounded-xl bg-primary px-3 py-2 text-center font-bold text-white">
              Day {d.day}
            </div>
            <div className="space-y-4">
              {d.posts.map((post, i) => (
                <PostCard
                  key={post.id ?? `${d.day}-${post.platform}-${i}`}
                  post={post}
                  busy={false}
                  onPatch={onPatchPost ? (patch) => onPatchPost(post.id, patch) : undefined}
                  onRegenerate={
                    onRegeneratePost && post.id
                      ? () => onRegeneratePost(post.id)
                      : undefined
                  }
                />
              ))}
              {d.posts.length === 0 && (
                <p className="text-center text-sm text-slate-400">No posts</p>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
