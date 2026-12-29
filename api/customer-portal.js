// /api/customer-portal.js — Opens Stripe Customer Portal for managing/canceling subscription

import { getUser, SUPABASE_URL } from "./_auth.js";

export const config = {
  maxDuration: 20,
};

export default async function handler(req, res) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization");

  if (req.method === "OPTIONS") return res.status(200).end();
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });

  try {
    const user = await getUser(req);
    if (!user) return res.status(401).json({ error: "Please sign in first." });

    // Look up this user's own billing ID; never trust one sent by the browser.
    const SERVICE_KEY = process.env.SUPABASE_SERVICE_KEY;
    const lookup = await fetch(
      `${SUPABASE_URL}/rest/v1/subscriptions?user_id=eq.${user.id}&select=stripe_customer_id`,
      { headers: { apikey: SERVICE_KEY, Authorization: `Bearer ${SERVICE_KEY}` } }
    );
    const rows = lookup.ok ? await lookup.json() : [];
    const customerId = rows[0]?.stripe_customer_id;
    if (!customerId) return res.status(404).json({ error: "No billing info found." });

    const STRIPE_SECRET = process.env.STRIPE_SECRET_KEY;
    if (!STRIPE_SECRET) return res.status(500).json({ error: "Stripe not configured" });

    const origin = req.headers.origin || "https://usegathered.app";

    const params = new URLSearchParams();
    params.append("customer", customerId);
    params.append("return_url", origin);

    const stripeRes = await fetch("https://api.stripe.com/v1/billing_portal/sessions", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${STRIPE_SECRET}`,
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: params.toString(),
    });

    const session = await stripeRes.json();

    if (!stripeRes.ok) {
      return res.status(stripeRes.status).json({
        error: session.error?.message || "Portal session failed",
      });
    }

    return res.status(200).json({ url: session.url });

  } catch (err) {
    console.error("Portal error:", err);
    return res.status(500).json({ error: err.message || "Portal failed" });
  }
}
