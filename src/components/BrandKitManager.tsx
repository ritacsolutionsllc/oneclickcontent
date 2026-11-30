"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import UpgradeModal from "./UpgradeModal";
import { PLANS, type Plan } from "@/lib/plans";

interface Kit {
  id: string;
  name: string;
  audience: string | null;
  voice: string | null;
  banned_words: string | null;
  default_hashtags: string | null;
}

interface Props {
  initialKits: Kit[];
  maxKits: number;
  plan: Plan;
}

export default function BrandKitManager({ initialKits, maxKits, plan }: Props) {
  const router = useRouter();
  const [kits, setKits] = useState<Kit[]>(initialKits);
  const [upgrade, setUpgrade] = useState<string | null>(null);
  const [savingId, setSavingId] = useState<string | null>(null);

  function canAdd() {
    if (maxKits === 0) {
      setUpgrade("Brand Kits are available on the Creator plan and above.");
      return false;
    }
    if (kits.length >= maxKits) {
      setUpgrade(
        `Your ${PLANS[plan].name} plan allows ${maxKits} brand kit${maxKits > 1 ? "s" : ""}. Upgrade for more.`
      );
      return false;
    }
    return true;
  }

  async function addKit() {
    if (!canAdd()) return;
    const supabase = createClient();
    const { data, error } = await supabase
      .from("brand_kits")
      .insert({ name: `Brand kit ${kits.length + 1}` })
      .select()
      .single();
    if (error) return;
    setKits((prev) => [...prev, data]);
    router.refresh();
  }

  async function saveKit(kit: Kit) {
    setSavingId(kit.id);
    const supabase = createClient();
    await supabase
      .from("brand_kits")
      .update({
        name: kit.name,
        audience: kit.audience,
        voice: kit.voice,
        banned_words: kit.banned_words,
        default_hashtags: kit.default_hashtags,
      })
      .eq("id", kit.id);
    setSavingId(null);
    router.refresh();
  }

  async function deleteKit(id: string) {
    if (!confirm("Delete this brand kit?")) return;
    const supabase = createClient();
    await supabase.from("brand_kits").delete().eq("id", id);
    setKits((prev) => prev.filter((k) => k.id !== id));
    router.refresh();
  }

  return (
    <div className="space-y-6">
      <UpgradeModal open={!!upgrade} reason={upgrade ?? undefined} currentPlan={plan} onClose={() => setUpgrade(null)} />

      {kits.map((kit) => (
        <KitForm
          key={kit.id}
          kit={kit}
          saving={savingId === kit.id}
          onChange={(k) =>
            setKits((prev) => prev.map((x) => (x.id === kit.id ? k : x)))
          }
          onSave={() => saveKit(kit)}
          onDelete={() => deleteKit(kit.id)}
        />
      ))}

      {maxKits > 0 && (
        <button onClick={addKit} className="btn-ghost w-full">
          + Add brand kit ({kits.length}/{maxKits})
        </button>
      )}
      {maxKits === 0 && (
        <div className="card p-6 text-center">
          <p className="mb-3 font-semibold">🔒 Brand Kits are a Creator feature</p>
          <p className="mb-4 text-sm text-slate-500">
            Upgrade to Creator ($15/mo) to save your voice, audience and hashtags —
            automatically applied to every generation.
          </p>
          <Link href="/billing?upgrade=creator" className="btn-primary">
            Upgrade to Creator
          </Link>
        </div>
      )}
    </div>
  );
}

function KitForm({
  kit,
  saving,
  onChange,
  onSave,
  onDelete,
}: {
  kit: Kit;
  saving: boolean;
  onChange: (k: Kit) => void;
  onSave: () => void;
  onDelete: () => void;
}) {
  const set = (field: keyof Kit) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    onChange({ ...kit, [field]: e.target.value });

  return (
    <div className="card space-y-4 p-6">
      <div className="flex items-center justify-between gap-3">
        <input
          className="input flex-1 font-bold"
          value={kit.name}
          onChange={set("name")}
          placeholder="Brand kit name"
        />
        <button onClick={onDelete} className="px-2 text-lg" title="Delete">🗑</button>
      </div>
      <div>
        <label className="label">Target audience</label>
        <input className="input" value={kit.audience ?? ""} onChange={set("audience")} placeholder="e.g. solo founders in SaaS, 25-45" />
      </div>
      <div>
        <label className="label">Brand voice notes</label>
        <textarea className="input min-h-[90px]" value={kit.voice ?? ""} onChange={set("voice")} placeholder="e.g. punchy, no corporate jargon, sentence case, light humor" />
      </div>
      <div>
        <label className="label">Banned words (comma-separated)</label>
        <input className="input" value={kit.banned_words ?? ""} onChange={set("banned_words")} placeholder="e.g. synergy, guru, hustle" />
      </div>
      <div>
        <label className="label">Default hashtags (comma or space separated)</label>
        <input className="input" value={kit.default_hashtags ?? ""} onChange={set("default_hashtags")} placeholder="#buildinpublic #saas" />
      </div>
      <button onClick={onSave} disabled={saving} className="btn-primary !py-2 text-sm">
        {saving ? "Saving..." : "Save brand kit"}
      </button>
    </div>
  );
}
