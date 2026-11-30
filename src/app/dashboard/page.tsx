import Link from "next/link";
import Navbar from "@/components/Navbar";
import Generator from "@/components/Generator";
import UsageMeter from "@/components/UsageMeter";
import { createClient } from "@/lib/supabase/server";
import { getUserRow } from "@/lib/usage";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const row = user ? await getUserRow(user.id) : null;
  const { data: brandKits } = await supabase
    .from("brand_kits")
    .select("id, name")
    .eq("user_id", user?.id ?? "")
    .order("created_at", { ascending: true });

  const { data: projects } = await supabase
    .from("projects")
    .select("id, source_type, tone, platforms, days, created_at")
    .eq("user_id", user?.id ?? "")
    .order("created_at", { ascending: false })
    .limit(10);

  return (
    <>
      <Navbar />
      <main className="mx-auto max-w-6xl px-4 py-8">
        <h1 className="mb-1 text-3xl font-extrabold">Dashboard</h1>
        <p className="mb-8 text-slate-600 dark:text-slate-400">
          Paste one piece of content. Get a week of posts.
        </p>

        <div className="grid gap-8 lg:grid-cols-[1fr_300px]">
          <div>
            <Generator
              plan={row?.plan ?? "free"}
              used={row?.generations_used ?? 0}
              brandKits={brandKits ?? []}
            />
          </div>

          <aside className="space-y-6">
            <UsageMeter plan={row?.plan ?? "free"} used={row?.generations_used ?? 0} />

            <div className="card p-5">
              <h2 className="mb-3 font-bold">Recent projects</h2>
              {projects && projects.length > 0 ? (
                <ul className="space-y-2">
                  {projects.map((p) => (
                    <li key={p.id}>
                      <Link
                        href={`/project/${p.id}`}
                        className="block rounded-xl border border-slate-100 p-3 text-sm transition hover:border-primary dark:border-slate-800"
                      >
                        <span className="font-medium">
                          {p.days}-day · {p.tone}
                        </span>
                        <span className="block text-xs text-slate-500">
                          {(p.platforms as string[]).join(", ")}
                        </span>
                        <span className="block text-xs text-slate-400">
                          {new Date(p.created_at).toLocaleDateString()}
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-sm text-slate-500">
                  No projects yet. Generate your first week!
                </p>
              )}
            </div>

            <Link href="/brand" className="card block p-5 transition hover:border-primary">
              <h2 className="font-bold">🎨 Brand Kit</h2>
              <p className="mt-1 text-sm text-slate-500">
                {brandKits && brandKits.length > 0
                  ? `${brandKits.length} kit(s) configured`
                  : "Set up your voice, audience and hashtags"}
              </p>
            </Link>
          </aside>
        </div>
      </main>
    </>
  );
}
