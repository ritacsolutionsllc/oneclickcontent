import { NextResponse } from "next/server";
import Stripe from "stripe";
import { createClient } from "@/lib/supabase/server";
import { getUserRow } from "@/lib/usage";
import { PLANS, planOf } from "@/lib/plans";

function getStripe(): Stripe {
  return new Stripe(process.env.STRIPE_SECRET_KEY!, { apiVersion: "2025-02-24.acacia" });
}

export async function POST(request: Request) {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Not authenticated" }, { status: 401 });

  const row = await getUserRow(user.id);
  if (!row) return NextResponse.json({ error: "User record missing" }, { status: 500 });

  const stripe = getStripe();
  const { plan } = (await request.json()) as { plan: string };

  // Existing customer → billing portal (upgrade/downgrade/cancel)
  if (row.stripe_customer_id) {
    const session = await stripe.billingPortal.sessions.create({
      customer: row.stripe_customer_id,
      return_url: `${process.env.NEXT_PUBLIC_APP_URL}/billing`,
    });
    return NextResponse.json({ url: session.url });
  }

  // New customer → checkout for the selected plan
  const planConfig = PLANS[planOf(plan)];
  const priceEnv = planConfig.priceEnv;
  if (!priceEnv || !process.env[priceEnv]) {
    return NextResponse.json({ error: "Price not configured for this plan" }, { status: 400 });
  }

  const session = await stripe.checkout.sessions.create({
    mode: "subscription",
    customer_email: row.email,
    line_items: [{ price: process.env[priceEnv]!, quantity: 1 }],
    subscription_data: { metadata: { user_id: row.id } },
    success_url: `${process.env.NEXT_PUBLIC_APP_URL}/billing?success=1`,
    cancel_url: `${process.env.NEXT_PUBLIC_APP_URL}/billing?canceled=1`,
  });

  return NextResponse.json({ url: session.url });
}
