import Link from "next/link";
import { PLANS, planOf } from "@/lib/plans";

interface Props {
  plan: string;
  used: number;
}

export default function UsageMeter({ plan, used }: Props) {
  const config = PLANS[planOf(plan)];
  const limit = config.generationsPerMonth;
  const unlimited = limit === null;
  const pct = unlimited ? 0 : Math.min(100, Math.round((used / (limit as number)) * 100));
  const near = !unlimited && pct >= 80;

  return (
    <div className="card p-5">
      <div className="mb-2 flex items-center justify-between text-sm">
        <span className="font-semibold">{config.name} plan</span>
        <span className={near ? "font-semibold text-red-500" : "text-slate-500"}>
          {unlimited ? `${used} used · unlimited` : `${used} / ${limit} generations`}
        </span>
      </div>
      {!unlimited && (
        <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
          <div
            className={`h-full rounded-full transition-all ${
              near ? "bg-red-500" : "bg-primary"
            }`}
            style={{ width: `${pct}%` }}
          />
        </div>
      )}
      {plan === "free" && (
        <Link href="/billing" className="mt-3 inline-block text-sm font-medium text-primary hover:underline">
          Upgrade for more generations →
        </Link>
      )}
    </div>
  );
}
