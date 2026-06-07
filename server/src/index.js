/**
 * @file Streamline Manager — Main Express Application
 *
 * Entry point for the Streamline Manager backend server.
 * Loads environment variables, configures middleware, mounts route
 * modules, and starts the HTTP server.
 *
 * @module index
 */

import 'dotenv/config';
import express from 'express';
import cors from 'cors';

import agentsRouter from './routes/agents.js';
import billingRouter from './routes/billing.js';

// ── Configuration ─────────────────────────────────────────────

/** Server port — defaults to 3000 if not set in environment. */
const PORT = parseInt(process.env.PORT || '3000', 10);

/** Allowed CORS origins — defaults to http://localhost:5173. */
const CORS_ORIGIN = process.env.CORS_ORIGIN || 'http://localhost:5173';

// ── Express App Setup ─────────────────────────────────────────

const app = express();

// CORS — allow the frontend origin
app.use(
  cors({
    origin: CORS_ORIGIN.split(',').map((o) => o.trim()),
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  })
);

// ── IMPORTANT: Webhook route must come BEFORE global JSON parsing ──
// The Stripe webhook endpoint needs the raw body for signature verification.
// We apply express.raw() ONLY to the webhook path so other routes still
// get the parsed JSON body from the global express.json() middleware below.
app.use(
  '/api/billing/webhook',
  express.raw({ type: 'application/json' })
);

// Global JSON body parser for all other routes
app.use(express.json());

// ── Routes ────────────────────────────────────────────────────

app.use(agentsRouter);
app.use(billingRouter);

// Health check / root endpoint
app.get('/', (_req, res) => {
  res.json({
    service: 'Streamline Manager API',
    version: '1.0.0',
    status: 'running',
  });
});

// ── 404 Handler ───────────────────────────────────────────────

app.use((_req, res) => {
  res.status(404).json({ error: 'Not found' });
});

// ── Global Error Handler ──────────────────────────────────────

/**
 * Global Express error handler.
 * Catches unhandled errors and returns a consistent JSON response.
 *
 * @param {Error} err - The thrown error.
 * @param {import('express').Request} _req - Express request object.
 * @param {import('express').Response} res - Express response object.
 * @param {import('express').NextFunction} _next - Express next function.
 */
app.use((err, _req, res, _next) => {
  console.error('Unhandled error:', err.message || err);
  res.status(err.status || 500).json({
    error: err.message || 'Internal server error',
  });
});

// ── Start Server ──────────────────────────────────────────────

app.listen(PORT, () => {
  console.log(`🚀 Streamline Manager API server running on http://localhost:${PORT}`);
});

export default app;
