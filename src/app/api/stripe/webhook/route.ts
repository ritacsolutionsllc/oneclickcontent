import { NextResponse } from "next/server";
import Stripe from "stripe";
import { createAdminClient } from "@/lib/supabase/admin";

const stripe = () =>
  new Stripe(process.env.STRIPE_SECRET_KEY!, {
    apiVersion: "2025-02-24.acacia",
  });

export async function POST(request: Request) {
  const signature = request.headers.get("stripe-signature");
  if (!signature || !process.env.STRIPE_WEBHOOK_SECRET) {
    return NextResponse.json({ error: "Missing signature" }, { status: 400 });
  }

  let event: Stripe.Event;
  const payload = await request.text();
  try {
    event = stripe().webhooks.constructEvent(
      payload,
      signature,
      process.env.STRIPE_WEBHOOK_SECRET
    );
  } catch (err) {
    return NextResponse.json(
      { error: `Webhook signature verification failed: ${err instanceof Error ? err.message : ""}` },
      { status: 400 }
    );
  }

  const admin = createAdminClient();
  const planFromPrice = (priceId?: string | null): string | null => {
    const map: Record<string, string> = {
      [process.env.STRIPE_PRICE_CREATOR ?? "###"]: "creator",
      [process.env.STRIPE_PRICE_PRO ?? "###"]: "pro",
      [process.env.STRIPE_PRICE_AGENCY ?? "###"]: "agency",
    };
    return priceId ? map[priceId] ?? null : null;
  };

  switch (event.type) {
    case "checkout.session.completed": {
      const session = event.data.object as Stripe.Checkout.Session;
      const userId = session.metadata?.user_id;
      let customerId = typeof session.customer === "string" ? session.customer : null;

      if (!customerId) {
        const sub = await stripe().subscriptions.retrieve(session.subscription as string);
        customerId = typeof sub.customer === "string" ? sub.customer : sub.customer.id;
      }

      if (userId && customerId) {
        const customer = await stripe().customers.retrieve(customerId);
        const email = !customer.deleted ? customer.email : null;
        await admin
          .from("users")
          .update({
            stripe_customer_id: customerId,
            ...(email ? { email } : {}),
            generations_used: 0,
            period_reset_date: new Date(Date.now() + 30 * 86400000)
              .toISOString()
              .slice(0, 10),
          })
          .eq("id", userId);
      }
      break;
    }
    case "customer.subscription.created":
    case "customer.subscription.updated": {
      const sub = event.data.object as Stripe.Subscription;
      const customerId = typeof sub.customer === "string" ? sub.customer : sub.customer.id;
      const priceId = sub.items.data[0]?.price?.id;
      const plan = planFromPrice(priceId) ?? "free";
      const active = ["active", "trialing", "past_due"].includes(sub.status);

      await admin
        .from("users")
        .update({
          plan: active ? plan : "free",
          ...(active
            ? {
                generations_used: 0,
                period_reset_date: new Date(sub.current_period_end * 1000)
                  .toISOString()
                  .slice(0, 10),
              }
            : {}),
        })
        .eq("stripe_customer_id", customerId);
      break;
    }
    case "customer.subscription.deleted": {
      const sub = event.data.object as Stripe.Subscription;
      const customerId = typeof sub.customer === "string" ? sub.customer : sub.customer.id;
      await admin
        .from("users")
        .update({ plan: "free" })
        .eq("stripe_customer_id", customerId);
      break;
    }
  }

  return NextResponse.json({ received: true });
}
