"use client";

import { useState } from "react";
import UsageMeter from "./UsageMeter";
import { PLANS, planOf, type Plan } from "@/lib/plans";

interface Props {
  plan: string;
  used: number;
  hasStripeAccount: boolean;
  urlParams: { success?: string; canceled?: string; upgrade?: string };
}

export default function BillingClient({ plan, used, hasStripeAccount, urlParams }: Props) {
  const [loadingPlan, setLoadingPlan] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const current = planOf(plan);
  const highlighted = urlParams.upgrade as Plan | undefined;

  async function selectPlan(target: Plan) {
    setError(null);
    setLoadingPlan(target);
    try {
      const res = await fetch("/api/stripe/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ plan: target }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Could not start checkout");
        return;
      }
      window.location.href = data.url;
    } catch {
      setError("Network error");
    } finally {
      setLoadingPlan(null);
    }
  }

  async function openPortal() {
    setError(null);
    try {
      const res = await fetch("/api/stripe/portal", { method: "POST" });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Could not open portal");
        return;
      }
      window.location.href = data.url;
    } catch {
      setError("Network error");
    }
  }

  return (
    <div className="space-y-6">
      {urlParams.success && (
        <p className="rounded-xl bg-lime/20 p-4 text-sm font-medium">
          🎉 Subscription successful! Your plan will update within seconds.
        </p>
      )}
      {urlParams.canceled && (
        <p className="rounded-xl bg-slate-100 p-4 text-sm dark:bg-slate-800">
          Checkout canceled — no changes made.
        </p>
      )}
      {error && <p className="text-sm text-red-500">{error}</p>}

      <UsageMeter plan={plan} used={used} />

      {hasStripeAccount && (
        <button onClick={openPortal} className="btn-primary">
          Manage subscription (Stripe portal)
        </button>
      )}

      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
        {Object.entries(PLANS).map(([key, cfg]) => {
          const isCurrent = key === current;
          return (
            <div
              key={key}
              className={`card flex flex-col p-6 ${
                isCurrent || key === highlighted ? "ring-2 ring-primary" : ""
              }`}
            >
              <h3 className="font-bold">{cfg.name}</h3>
              <p className="mb-3 mt-1">
                <span className="text-2xl font-extrabold">${cfg.price}</span>
                <span className="text-slate-500">/mo</span>
              </p>
              <ul className="mb-4 flex-1 space-y-1.5 text-xs text-slate-600 dark:text-slate-400">
                {cfg.features.map((f) => (
                  <li key={f}>✓ {f}</li>
                ))}
              </ul>
              {isCurrent ? (
                <span className="rounded-xl bg-primary/10 px-3 py-2 text-center text-sm font-semibold text-primary">
                  Current plan
                </span>
              ) : (
                <button
                  onClick={() => selectPlan(key as Plan)}
                  disabled={loadingPlan !== null}
                  className={cfg.price > PLANS[current].price ? "btn-primary !py-2 text-sm" : "btn-ghost !py-2 text-sm"}
                >
                  {loadingPlan === key
                    ? "Redirecting..."
                    : cfg.price === 0
                      ? "Downgrade via portal"
                      : `Choose ${cfg.name}`}
                </button>
              )}
            </div>
          );
        })}
      </div>

      <p className="text-xs text-slate-500">
        Plan changes, upgrades, downgrades and cancellations are handled securely
        through Stripe. Free plan accounts keep their projects but lose export and
        brand kits.
      </p>
    </div>
  );
}
