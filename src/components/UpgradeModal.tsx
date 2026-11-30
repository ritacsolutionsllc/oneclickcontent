"use client";

import Link from "next/link";
import { PLANS, type Plan } from "@/lib/plans";

interface Props {
  open: boolean;
  reason?: string;
  currentPlan: Plan;
  onClose: () => void;
}

export default function UpgradeModal({ open, reason, currentPlan, onClose }: Props) {
  if (!open) return null;
  const upgrades = (["creator", "pro", "agency"] as Plan[]).filter(
    (p) => PLANS[p].price > PLANS[currentPlan].price
  );

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="card animate-pop w-full max-w-lg p-8">
        <div className="mb-4 text-4xl">🔒</div>
        <h2 className="mb-2 text-xl font-bold">You&apos;ve hit your plan limit</h2>
        {reason && <p className="mb-6 text-slate-600 dark:text-slate-400">{reason}</p>}
        <div className="mb-6 space-y-3">
          {upgrades.map((p) => (
            <Link
              key={p}
              href={`/billing?upgrade=${p}`}
              className="card flex items-center justify-between p-4 transition hover:border-primary"
            >
              <span className="font-semibold">{PLANS[p].name}</span>
              <span className="text-primary">
                ${PLANS[p].price}/mo →
              </span>
            </Link>
          ))}
        </div>
        <div className="flex justify-end gap-3">
          <button onClick={onClose} className="btn-ghost">
            Maybe later
          </button>
        </div>
      </div>
    </div>
  );
}
