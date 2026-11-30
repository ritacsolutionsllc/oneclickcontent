import Link from "next/link";
import DarkModeToggle from "./DarkModeToggle";
import LogoutButton from "./LogoutButton";
import { createClient } from "@/lib/supabase/server";

export default async function Navbar() {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  return (
    <header className="no-print sticky top-0 z-40 border-b border-slate-200 bg-white/80 backdrop-blur dark:border-slate-800 dark:bg-slate-950/80">
      <nav className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3">
        <Link href="/" className="flex items-center gap-2 text-lg font-extrabold">
          <span className="rounded-lg bg-primary px-2 py-0.5 text-white">⚡</span>
          OneClick <span className="text-primary">Content</span>
        </Link>
        <div className="flex items-center gap-3 text-sm">
          {user ? (
            <>
              <Link href="/dashboard" className="hidden font-medium hover:text-primary sm:block">
                Dashboard
              </Link>
              <Link href="/brand" className="hidden font-medium hover:text-primary sm:block">
                Brand Kit
              </Link>
              <Link href="/billing" className="hidden font-medium hover:text-primary sm:block">
                Billing
              </Link>
              <LogoutButton />
            </>
          ) : (
            <>
              <Link href="/login" className="font-medium hover:text-primary">
                Log in
              </Link>
              <Link href="/signup" className="btn-primary !px-4 !py-2 text-sm">
                Start free
              </Link>
            </>
          )}
          <DarkModeToggle />
        </div>
      </nav>
    </header>
  );
}
