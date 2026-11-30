import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { getUserRow } from "@/lib/usage";

export async function POST() {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Not authenticated" }, { status: 401 });

  const row = await getUserRow(user.id);
  if (!row?.stripe_customer_id) {
    return NextResponse.json(
      { error: "No Stripe account yet — subscribe to a plan first." },
      { status: 400 }
    );
  }

  const { default: Stripe } = await import("stripe");
  const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, {
    apiVersion: "2025-02-24.acacia",
  });

  const session = await stripe.billingPortal.sessions.create({
    customer: row.stripe_customer_id,
    return_url: `${process.env.NEXT_PUBLIC_APP_URL}/billing`,
  });

  return NextResponse.json({ url: session.url });
}
