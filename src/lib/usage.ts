import { createAdminClient } from "@/lib/supabase/admin";
import { PLANS, planOf, type Plan } from "@/lib/plans";

export interface UsageRow {
  id: string;
  email: string;
  plan: Plan;
  stripe_customer_id: string | null;
  generations_used: number;
  period_reset_date: string;
}

export async function getUserRow(userId: string): Promise<UsageRow | null> {
  const admin = createAdminClient();
  const { data } = await admin
    .from("users")
    .select("id, email, plan, stripe_customer_id, generations_used, period_reset_date")
    .eq("id", userId)
    .maybeSingle();

  if (data) return data as UsageRow;

  // Fallback if the signup trigger hasn't run (e.g. pre-existing users table)
  return null;
}

export function monthlyLimit(plan: Plan): number | null {
  return PLANS[plan].generationsPerMonth;
}

export async function checkAndConsumeGeneration(
  row: UsageRow
): Promise<{ ok: boolean; reason?: string; plan: Plan }> {
  const plan = planOf(row.plan);
  const limit = monthlyLimit(plan);
  if (limit === null) return { ok: true, plan };

  if (row.generations_used >= limit) {
    return { ok: false, reason: `Monthly limit of ${limit} generations reached on the ${PLANS[plan].name} plan.`, plan };
  }

  const admin = createAdminClient();
  const { error } = await admin
    .from("users")
    .update({
      generations_used: row.generations_used + 1,
      period_reset_date: row.period_reset_date,
    })
    .eq("id", row.id);
  if (error) return { ok: false, reason: "Failed to track usage", plan };
  return { ok: true, plan };
}
