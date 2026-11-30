import Navbar from "@/components/Navbar";
import BrandKitManager from "@/components/BrandKitManager";
import { createClient } from "@/lib/supabase/server";
import { getUserRow } from "@/lib/usage";
import { PLANS, planOf } from "@/lib/plans";

export const dynamic = "force-dynamic";

export default async function BrandPage() {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const row = user ? await getUserRow(user.id) : null;
  const plan = planOf(row?.plan);
  const maxKits = PLANS[plan].brandKits;

  const { data: kits } = await supabase
    .from("brand_kits")
    .select("id, name, audience, voice, banned_words, default_hashtags")
    .eq("user_id", user?.id ?? "")
    .order("created_at", { ascending: true });

  return (
    <>
      <Navbar />
      <main className="mx-auto max-w-3xl px-4 py-8">
        <h1 className="mb-1 text-3xl font-extrabold">Brand Kit</h1>
        <p className="mb-8 text-slate-600 dark:text-slate-400">
          Your brand kit is fed into every AI prompt — audience, voice, banned
          words and default hashtags.
        </p>
        <BrandKitManager
          initialKits={kits ?? []}
          maxKits={maxKits}
          plan={plan}
        />
      </main>
    </>
  );
}
