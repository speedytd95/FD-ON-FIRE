import { createClient } from "npm:@supabase/supabase-js@2";

const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const STRIPE_SECRET_KEY = Deno.env.get("STRIPE_SECRET_KEY")!;
const STRIPE_WEBHOOK_SECRET = Deno.env.get("STRIPE_WEBHOOK_SECRET")!;

function hex(bytes: ArrayBuffer) {
  return [...new Uint8Array(bytes)].map(b => b.toString(16).padStart(2, "0")).join("");
}

async function verifySignature(payload: string, header: string, secret: string) {
  const values = header.split(",").map(part => part.trim().split("=", 2));
  const timestamp = values.find(([key]) => key === "t")?.[1];
  const signatures = values.filter(([key]) => key === "v1").map(([, value]) => value);
  if (!timestamp || !/^\d+$/.test(timestamp) || !signatures.length) return false;
  if (Math.abs(Date.now() / 1000 - Number(timestamp)) > 300) return false;
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const expected = hex(await crypto.subtle.sign(
    "HMAC",
    key,
    new TextEncoder().encode(timestamp + "." + payload)
  ));
  return signatures.some(signature => {
    if (signature.length !== expected.length) return false;
    let difference = 0;
    for (let i = 0; i < expected.length; i++) {
      difference |= expected.charCodeAt(i) ^ signature.charCodeAt(i);
    }
    return difference === 0;
  });
}

async function stripeGet(path: string) {
  const response = await fetch("https://api.stripe.com/v1/" + path, {
    headers: { Authorization: "Bearer " + STRIPE_SECRET_KEY }
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error?.message || "Stripe API request failed.");
  return data;
}

const subscriptionEvents = new Set([
  "customer.subscription.created",
  "customer.subscription.updated",
  "customer.subscription.deleted",
  "customer.subscription.paused",
  "customer.subscription.resumed",
  "customer.subscription.pending_update_applied",
  "customer.subscription.pending_update_expired"
]);
const invoiceEvents = new Set([
  "invoice.paid",
  "invoice.payment_failed",
  "invoice.payment_action_required"
]);
const riskEvents = new Set([
  "charge.dispute.created",
  "charge.dispute.closed",
  "charge.refunded",
  "radar.early_fraud_warning.created"
]);

Deno.serve(async (req: Request) => {
  if (req.method !== "POST") return new Response("Method not allowed", { status: 405 });
  if (!STRIPE_SECRET_KEY || !STRIPE_WEBHOOK_SECRET || !SUPABASE_SERVICE_ROLE_KEY) {
    return new Response("Webhook secrets are not configured.", { status: 503 });
  }

  const raw = await req.text();
  const signature = req.headers.get("Stripe-Signature") || "";
  if (!await verifySignature(raw, signature, STRIPE_WEBHOOK_SECRET)) {
    return new Response("Invalid Stripe signature", { status: 400 });
  }

  let event: any;
  try {
    event = JSON.parse(raw);
  } catch {
    return new Response("Invalid event JSON", { status: 400 });
  }
  if (!event?.id || !event?.type || !event?.data?.object) {
    return new Response("Incomplete Stripe event", { status: 400 });
  }

  const admin = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
    auth: { persistSession: false, autoRefreshToken: false }
  });
  const object: any = event.data.object;
  const objectId = typeof object.id === "string" ? object.id : null;

  const { error: insertError } = await admin.from("fd_stripe_webhook_events").insert({
    event_id: event.id,
    event_type: event.type,
    stripe_object_id: objectId,
    processing_status: "processing"
  });

  if (insertError) {
    if (insertError.code !== "23505") {
      console.error("Could not register Stripe event", insertError);
      return new Response("Could not register event", { status: 500 });
    }
    const { data: prior, error: priorError } = await admin
      .from("fd_stripe_webhook_events")
      .select("processing_status")
      .eq("event_id", event.id)
      .maybeSingle();
    if (priorError) return new Response("Could not inspect duplicate event", { status: 500 });
    if (prior && ["processed", "risk_review", "ignored"].includes(prior.processing_status)) {
      return Response.json({ received: true, duplicate: true });
    }
    const { error: retryError } = await admin.from("fd_stripe_webhook_events")
      .update({ processing_status: "processing", error_message: null })
      .eq("event_id", event.id);
    if (retryError) return new Response("Could not retry event", { status: 500 });
  }

  try {
    let subscription: any = null;
    let customerId: string | null = null;
    let organizationId: string | null = null;
    let isRiskEvent = riskEvents.has(event.type);

    if (event.type === "checkout.session.completed") {
      const id = typeof object.subscription === "string" ? object.subscription : object.subscription?.id;
      if (id) subscription = await stripeGet("subscriptions/" + encodeURIComponent(id));
      customerId = typeof object.customer === "string" ? object.customer : object.customer?.id || null;
    } else if (subscriptionEvents.has(event.type)) {
      subscription = await stripeGet("subscriptions/" + encodeURIComponent(object.id));
    } else if (invoiceEvents.has(event.type)) {
      let id = typeof object.subscription === "string" ? object.subscription : object.subscription?.id;
      if (!id) {
        const parentSub = object.parent?.subscription_details?.subscription;
        id = typeof parentSub === "string" ? parentSub : parentSub?.id;
      }
      if (id) subscription = await stripeGet("subscriptions/" + encodeURIComponent(id));
      customerId = typeof object.customer === "string" ? object.customer : object.customer?.id || null;
    } else if (isRiskEvent) {
      let chargeId: string | null = null;
      if (event.type === "charge.refunded") chargeId = object.id;
      else {
        const charge = object.charge;
        chargeId = typeof charge === "string" ? charge : charge?.id || null;
      }
      if (chargeId) {
        const charge = await stripeGet("charges/" + encodeURIComponent(chargeId));
        customerId = typeof charge.customer === "string" ? charge.customer : charge.customer?.id || null;
        const invoiceId = typeof charge.invoice === "string" ? charge.invoice : charge.invoice?.id;
        if (invoiceId) {
          const invoice = await stripeGet("invoices/" + encodeURIComponent(invoiceId));
          let subscriptionId = typeof invoice.subscription === "string" ? invoice.subscription : invoice.subscription?.id;
          if (!subscriptionId) {
            const parentSub = invoice.parent?.subscription_details?.subscription;
            subscriptionId = typeof parentSub === "string" ? parentSub : parentSub?.id;
          }
          if (subscriptionId) subscription = await stripeGet("subscriptions/" + encodeURIComponent(subscriptionId));
        }
      }
    } else {
      await admin.from("fd_stripe_webhook_events").update({
        processing_status: "ignored",
        processed_at: new Date().toISOString()
      }).eq("event_id", event.id);
      return Response.json({ received: true, ignored: true });
    }

    if (subscription) {
      customerId = typeof subscription.customer === "string"
        ? subscription.customer
        : subscription.customer?.id || customerId;
      const { data: existingBySubscription, error: lookupError } = await admin
        .from("fd_organization_subscriptions")
        .select("organization_id")
        .eq("stripe_subscription_id", subscription.id)
        .maybeSingle();
      if (lookupError) throw lookupError;
      organizationId = existingBySubscription?.organization_id || subscription.metadata?.organization_id || null;
    }

    if (!organizationId && customerId) {
      const { data: existingByCustomer, error: customerLookupError } = await admin
        .from("fd_organization_subscriptions")
        .select("organization_id")
        .eq("stripe_customer_id", customerId)
        .maybeSingle();
      if (customerLookupError) throw customerLookupError;
      organizationId = existingByCustomer?.organization_id || null;
    }

    if (subscription && organizationId) {
      const priceId = subscription.items?.data?.[0]?.price?.id || null;
      const periodEnd = subscription.current_period_end
        ? new Date(subscription.current_period_end * 1000).toISOString()
        : null;
      const { error: upsertError } = await admin.from("fd_organization_subscriptions").upsert({
        organization_id: organizationId,
        stripe_customer_id: customerId,
        stripe_subscription_id: subscription.id,
        stripe_price_id: priceId,
        plan_key: subscription.metadata?.pricing_tier || null,
        status: subscription.status || "unknown",
        current_period_end: periodEnd,
        cancel_at_period_end: !!subscription.cancel_at_period_end,
        updated_at: new Date().toISOString()
      }, { onConflict: "organization_id" });
      if (upsertError) throw upsertError;
    }

    const finalStatus = isRiskEvent ? "risk_review" : "processed";
    const { error: finishError } = await admin.from("fd_stripe_webhook_events").update({
      organization_id: organizationId,
      processing_status: finalStatus,
      error_message: null,
      processed_at: new Date().toISOString()
    }).eq("event_id", event.id);
    if (finishError) throw finishError;

    return Response.json({
      received: true,
      event_type: event.type,
      organization_id: organizationId,
      subscription_status: subscription?.status || null,
      risk_review: isRiskEvent
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Webhook processing failed.";
    console.error("FD Stripe webhook error", event.id, message);
    await admin.from("fd_stripe_webhook_events").update({
      processing_status: "failed",
      error_message: message.slice(0, 500)
    }).eq("event_id", event.id);
    return new Response("Webhook processing failed", { status: 500 });
  }
});
