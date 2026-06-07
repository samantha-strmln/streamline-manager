/**
 * @file Stripe integration module.
 * Provides functions for creating checkout sessions, handling webhooks,
 * and managing customer portal sessions.
 */

import Stripe from 'stripe';
import 'dotenv/config';

/** @type {Stripe} */
const stripe = new Stripe(process.env.STRIPE_SECRET_KEY, {
  apiVersion: '2025-02-24.acacia',
});

/**
 * Create a Stripe Checkout Session for subscription checkout.
 *
 * @param {object} options
 * @param {string} options.priceId - The Stripe Price ID to subscribe to.
 * @param {string} options.customerId - The Stripe Customer ID (optional — creates guest checkout if omitted).
 * @param {string} options.successUrl - Redirect URL on successful payment.
 * @param {string} options.cancelUrl  - Redirect URL if the user cancels.
 * @returns {Promise<import('stripe').Stripe.Checkout.Session>}
 */
export async function createCheckoutSession({ priceId, customerId, successUrl, cancelUrl }) {
  if (!priceId) {
    throw new Error('priceId is required to create a checkout session');
  }

  const session = await stripe.checkout.sessions.create({
    mode: 'subscription',
    line_items: [
      {
        price: priceId,
        quantity: 1,
      },
    ],
    customer: customerId || undefined,
    success_url: successUrl || 'https://streamline-manager.app/success?session_id={CHECKOUT_SESSION_ID}',
    cancel_url: cancelUrl || 'https://streamline-manager.app/cancel',
  });

  return session;
}

/**
 * Handle an incoming Stripe webhook event.
 * Verifies the signature using the raw request body and the webhook secret.
 *
 * @param {Buffer|string} rawBody - Raw request body (must be unparsed JSON).
 * @param {string} signature - Value of the `stripe-signature` header.
 * @returns {Promise<import('stripe').Stripe.Event>} The parsed and verified event.
 * @throws {Error} If signature verification fails.
 */
export async function handleWebhook(rawBody, signature) {
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;

  if (!webhookSecret) {
    throw new Error('STRIPE_WEBHOOK_SECRET is not configured');
  }

  const event = stripe.webhooks.constructEvent(rawBody, signature, webhookSecret);
  return event;
}

/**
 * Create a Stripe Customer Portal session so the user can manage their
 * subscription (upgrade, downgrade, cancel, update payment method).
 *
 * @param {object} options
 * @param {string} options.customerId - The Stripe Customer ID.
 * @param {string} options.returnUrl  - URL to redirect the user back to after they leave the portal.
 * @returns {Promise<import('stripe').Stripe.BillingPortal.Session>}
 */
export async function createPortalSession({ customerId, returnUrl }) {
  if (!customerId) {
    throw new Error('customerId is required to create a portal session');
  }

  const session = await stripe.billingPortal.sessions.create({
    customer: customerId,
    return_url: returnUrl || 'https://streamline-manager.app/dashboard',
  });

  return session;
}
