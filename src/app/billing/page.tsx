import Navbar from "@/components/Navbar";
import BillingClient from "@/components/BillingClient";
import { createClient } from "@/lib/supabase/server";
import { getUserRow } from "@/lib/usage";

export const dynamic = "force-dynamic";

export default async function BillingPage({
  searchParams,
}: {
  searchParams: { success?: string; canceled?: string; upgrade?: string };
}) {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const row = user ? await getUserRow(user.id) : null;

  return (
    <>
      <Navbar />
      <main className="mx-auto max-w-4xl px-4 py-8">
        <h1 className="mb-1 text-3xl font-extrabold">Billing</h1>
        <p className="mb-8 text-slate-600 dark:text-slate-400">
          Manage your subscription, plan and usage.
        </p>
        <BillingClient
          plan={row?.plan ?? "free"}
          used={row?.generations_used ?? 0}
          hasStripeAccount={!!row?.stripe_customer_id}
          urlParams={searchParams}
        />
      </main>
    </>
  );
}
