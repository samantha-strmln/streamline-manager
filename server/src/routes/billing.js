/**
 * @file Billing routes.
 * Provides Stripe checkout, webhook handling, and customer portal endpoints.
 *
 * @module routes/billing
 */

import { Router } from 'express';
import {
  createCheckoutSession,
  handleWebhook,
  createPortalSession,
} from '../stripe.js';

const router = Router();

// ── POST /api/billing/checkout ────────────────────────────────
/**
 * Create a Stripe Checkout Session for subscription.
 *
 * @route POST /api/billing/checkout
 * @param {string}  body.priceId    - Stripe Price ID (optional, uses default from env).
 * @param {string}  [body.customerId] - Stripe Customer ID (optional).
 * @param {string}  [body.successUrl] - Redirect URL on success.
 * @param {string}  [body.cancelUrl]  - Redirect URL on cancel.
 * @returns {object} 200 - { url: string } Checkout session URL to redirect the user to.
 * @returns {object} 400 - { error: string }
 * @returns {object} 500 - { error: string }
 */
router.post('/api/billing/checkout', async (req, res) => {
  try {
    const { priceId, customerId, successUrl, cancelUrl } = req.body;
    const resolvedPriceId = priceId || process.env.STRIPE_PRICE_ID;

    if (!resolvedPriceId) {
      return res.status(400).json({
        error: 'priceId is required — provide it in the request body or set STRIPE_PRICE_ID in your environment',
      });
    }

    const session = await createCheckoutSession({
      priceId: resolvedPriceId,
      customerId,
      successUrl,
      cancelUrl,
    });

    res.json({ url: session.url });
  } catch (err) {
    /** @type {Error} */
    const error = err;
    console.error('Failed to create checkout session:', error.message);
    res.status(500).json({ error: error.message });
  }
});

// ── POST /api/billing/webhook ─────────────────────────────────
/**
 * Handle an incoming Stripe webhook event.
 *
 * IMPORTANT: This route must receive the **raw** request body (Buffer)
 * for Stripe signature verification. The Express app should use
 * `express.raw({ type: 'application/json' })` specifically for this
 * route — NOT the global `express.json()` — otherwise the body will
 * be parsed before Stripe can verify the signature.
 *
 * @route POST /api/billing/webhook
 * @param {Buffer} req.body - Raw JSON body from Stripe.
 * @param {string} req.headers['stripe-signature'] - Stripe signature header.
 * @returns {object} 200 - { received: true, type: string }
 * @returns {object} 400 - { error: string }
 * @returns {object} 500 - { error: string }
 */
router.post('/api/billing/webhook', async (req, res) => {
  try {
    const signature = req.headers['stripe-signature'];

    if (!signature) {
      return res.status(400).json({ error: 'Missing stripe-signature header' });
    }

    const event = await handleWebhook(req.body, signature);

    // ── Handle specific event types ──────────────────────
    switch (event.type) {
      case 'checkout.session.completed': {
        const session = event.data.object;
        console.log(`✅ Checkout completed: ${session.id} (customer: ${session.customer})`);
        // TODO: Provision agent for this customer
        break;
      }

      case 'customer.subscription.deleted': {
        const subscription = event.data.object;
        console.log(`❌ Subscription cancelled: ${subscription.id}`);
        // TODO: Destroy agent for this customer
        break;
      }

      case 'invoice.payment_succeeded':
        console.log(`💰 Payment succeeded for invoice: ${event.data.object.id}`);
        break;

      case 'invoice.payment_failed':
        console.log(`⚠️ Payment failed for invoice: ${event.data.object.id}`);
        break;

      default:
        console.log(`ℹ️ Unhandled event type: ${event.type}`);
    }

    res.json({ received: true, type: event.type });
  } catch (err) {
    /** @type {Error} */
    const error = err;

    // Stripe signature errors are typically 400
    if (error.message?.includes('signature') || error.type?.includes('StripeSignatureVerificationError')) {
      return res.status(400).json({ error: 'Invalid webhook signature' });
    }

    console.error('Webhook handler error:', error.message);
    res.status(500).json({ error: error.message });
  }
});

// ── GET /api/billing/portal ───────────────────────────────────
/**
 * Create a Stripe Customer Portal session URL.
 * The user is redirected here to manage their subscription/billing details.
 *
 * @route GET /api/billing/portal
 * @param {string} req.query.customerId - Stripe Customer ID (required).
 * @param {string} [req.query.returnUrl] - URL to return to after portal.
 * @returns {object} 200 - { url: string }
 * @returns {object} 400 - { error: string }
 * @returns {object} 500 - { error: string }
 */
router.get('/api/billing/portal', async (req, res) => {
  try {
    const { customerId, returnUrl } = req.query;

    if (!customerId) {
      return res.status(400).json({
        error: 'customerId query parameter is required',
      });
    }

    const session = await createPortalSession({
      customerId,
      returnUrl,
    });

    res.json({ url: session.url });
  } catch (err) {
    /** @type {Error} */
    const error = err;
    console.error('Failed to create portal session:', error.message);
    res.status(500).json({ error: error.message });
  }
});

export default router;
