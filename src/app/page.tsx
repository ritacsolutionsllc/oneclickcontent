import Link from "next/link";
import Navbar from "@/components/Navbar";
import { PLANS } from "@/lib/plans";

const FEATURES = [
  {
    icon: "⚡",
    title: "One click, one week",
    body: "Paste a blog post, a YouTube link, or raw text. Hit one button and get a full week of platform-ready posts for Instagram, LinkedIn, X, Facebook, TikTok and Threads.",
  },
  {
    icon: "🎯",
    title: "On-brand, every time",
    body: "Your Brand Kit feeds your audience, voice, banned words and default hashtags into every prompt — so every post sounds like you, not a robot.",
  },
  {
    icon: "📅",
    title: "Calendar + export",
    body: "See the whole week in a calendar grid. Edit inline, regenerate any post, favorite the winners, then export to CSV or PDF and schedule.",
  },
];

const FAQ = [
  {
    q: "What counts as one 'generation'?",
    a: "One click of OneClick Generate — no matter how many platforms or days you selected. A week of content costs you one credit.",
  },
  {
    q: "Which platforms are supported?",
    a: "Instagram, LinkedIn, X/Twitter, Facebook, TikTok (script) and Threads. Every post respects each platform's character limit and native style.",
  },
  {
    q: "Can I edit the generated posts?",
    a: "Yes. Edit any card inline, regenerate a single post without redoing the whole week, and favorite your best ones.",
  },
  {
    q: "Can I cancel anytime?",
    a: "Yes. Manage or cancel your subscription from the billing portal in one click. Your plan stays active until the end of the period.",
  },
];

export default function LandingPage() {
  return (
    <>
      <Navbar />
      <main>
        {/* Hero */}
        <section className="mx-auto max-w-6xl px-4 pb-20 pt-16 text-center sm:pt-24">
          <span className="mb-6 inline-block rounded-full bg-lime/20 px-4 py-1 text-sm font-semibold text-primary dark:text-lime">
            ⚡ AI-powered social media repurposing
          </span>
          <h1 className="mx-auto max-w-3xl text-4xl font-extrabold leading-tight tracking-tight sm:text-6xl">
            One piece of content.{" "}
            <span className="text-primary">A week of posts.</span> One click.
          </h1>
          <p className="mx-auto mt-6 max-w-2xl text-lg text-slate-600 dark:text-slate-400">
            Drop in a blog post, YouTube video, or rough notes. OneClick Content
            writes a week of ready-to-publish posts for every platform — with
            hashtags, image ideas, and best posting times included.
          </p>
          <div className="mt-10 flex flex-col items-center justify-center gap-4 sm:flex-row">
            <Link href="/signup" className="btn-primary shadow-glow !px-8 !py-4 text-lg">
              ⚡ OneClick Generate — free
            </Link>
            <Link href="/login" className="btn-ghost">
              I already have an account
            </Link>
          </div>
        </section>

        {/* Features */}
        <section className="border-y border-slate-200 bg-slate-50 py-20 dark:border-slate-800 dark:bg-slate-900/50">
          <div className="mx-auto grid max-w-6xl gap-8 px-4 md:grid-cols-3">
            {FEATURES.map((f) => (
              <div key={f.title} className="card p-8">
                <div className="mb-4 text-4xl">{f.icon}</div>
                <h3 className="mb-2 text-xl font-bold">{f.title}</h3>
                <p className="text-slate-600 dark:text-slate-400">{f.body}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Pricing */}
        <section id="pricing" className="mx-auto max-w-6xl px-4 py-20">
          <h2 className="section-title mb-2 text-center">Simple pricing</h2>
          <p className="mb-12 text-center text-slate-600 dark:text-slate-400">
            Start free. Upgrade when your calendar fills up.
          </p>
          <div className="grid gap-6 md:grid-cols-4">
            {Object.entries(PLANS).map(([key, plan]) => (
              <div
                key={key}
                className={`card flex flex-col p-6 ${
                  key === "creator" ? "ring-2 ring-primary" : ""
                }`}
              >
                {key === "creator" && (
                  <span className="mb-3 w-fit rounded-full bg-primary px-3 py-0.5 text-xs font-semibold text-white">
                    Most popular
                  </span>
                )}
                <h3 className="text-lg font-bold">{plan.name}</h3>
                <p className="mb-4 mt-1">
                  <span className="text-3xl font-extrabold">${plan.price}</span>
                  <span className="text-slate-500">/mo</span>
                </p>
                <ul className="mb-6 flex-1 space-y-2 text-sm text-slate-600 dark:text-slate-400">
                  {plan.features.map((f) => (
                    <li key={f} className="flex gap-2">
                      <span className="text-lime">✓</span> {f}
                    </li>
                  ))}
                </ul>
                <Link
                  href="/signup"
                  className={key === "free" ? "btn-ghost" : "btn-primary"}
                >
                  {key === "free" ? "Start free" : `Get ${plan.name}`}
                </Link>
              </div>
            ))}
          </div>
        </section>

        {/* FAQ */}
        <section className="border-t border-slate-200 bg-slate-50 py-20 dark:border-slate-800 dark:bg-slate-900/50">
          <div className="mx-auto max-w-3xl px-4">
            <h2 className="section-title mb-10 text-center">FAQ</h2>
            <div className="space-y-4">
              {FAQ.map((item) => (
                <details key={item.q} className="card group p-6">
                  <summary className="cursor-pointer list-none font-semibold">
                    <span className="mr-2 text-primary group-open:hidden">+</span>
                    <span className="mr-2 hidden text-primary group-open:inline">−</span>
                    {item.q}
                  </summary>
                  <p className="mt-3 text-slate-600 dark:text-slate-400">{item.a}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

        {/* CTA */}
        <section className="mx-auto max-w-4xl px-4 py-20 text-center">
          <h2 className="section-title mb-4">
            Your next week of content is one click away.
          </h2>
          <Link href="/signup" className="btn-primary shadow-glow mt-6 !px-10 !py-4 text-lg">
            ⚡ Try it free
          </Link>
        </section>
      </main>
      <footer className="border-t border-slate-200 py-8 text-center text-sm text-slate-500 dark:border-slate-800">
        © {new Date().getFullYear()} OneClick Content
      </footer>
    </>
  );
}
