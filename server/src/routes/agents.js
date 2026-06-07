/**
 * @file Agent management routes.
 * Provides CRUD endpoints for managing deployed AI agents on Fly.io.
 *
 * @module routes/agents
 */

import { Router } from 'express';
import { deployAgent, destroyAgent, listAgents } from '../deploy.js';

const router = Router();

// ── In-memory agent store (replace with a database in production) ──
/** @type {Map<string, object>} */
const agents = new Map();

// ── GET /api/agents ───────────────────────────────────────────
/**
 * List all deployed agents.
 *
 * @route GET /api/agents
 * @returns {object[]} 200 - Array of agent objects
 * @returns {object}    500 - { error: string }
 */
router.get('/api/agents', async (_req, res) => {
  try {
    const flyAgents = await listAgents();
    res.json(flyAgents);
  } catch (err) {
    /** @type {Error} */
    const error = err;
    console.error('Failed to list agents:', error.message);
    res.status(500).json({ error: error.message });
  }
});

// ── POST /api/agents ──────────────────────────────────────────
/**
 * Deploy a new agent.
 * Expects JSON body with at minimum a `token` field (Telegram bot token).
 *
 * @route POST /api/agents
 * @param {string}  body.token        - Telegram bot token (required).
 * @param {string}  [body.name]       - Optional human-friendly name.
 * @param {string}  [body.soul]       - SOUL.md content to inject.
 * @param {string}  [body.openrouterKey] - OpenRouter API key override.
 * @param {string}  [body.agentConfig]   - Custom agent configuration JSON.
 * @returns {object} 201 - Created agent machine object
 * @returns {object} 400 - { error: string } if token missing
 * @returns {object} 500 - { error: string }
 */
router.post('/api/agents', async (req, res) => {
  try {
    const { token, name, soul, openrouterKey, agentConfig } = req.body;

    if (!token) {
      return res.status(400).json({ error: 'Telegram bot token (token) is required' });
    }

    const machine = await deployAgent(token, {
      name,
      soul,
      openrouterKey,
      agentConfig,
    });

    // Store a local reference
    if (machine.id) {
      agents.set(machine.id, {
        id: machine.id,
        name: name || machine.name || machine.id,
        token: token.substring(0, 10) + '...', // never store full token
        deployedAt: new Date().toISOString(),
        state: machine.state,
        region: machine.region,
      });
    }

    res.status(201).json(machine);
  } catch (err) {
    /** @type {Error} */
    const error = err;
    console.error('Failed to deploy agent:', error.message);
    res.status(500).json({ error: error.message });
  }
});

// ── GET /api/agents/:id ───────────────────────────────────────
/**
 * Get a specific agent by Fly Machine ID.
 *
 * @route GET /api/agents/:id
 * @param {string} req.params.id - Fly Machine ID.
 * @returns {object} 200 - Agent machine object
 * @returns {object} 404 - { error: string }
 * @returns {object} 500 - { error: string }
 */
router.get('/api/agents/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const machines = await listAgents({ includeStopped: true });
    const machine = machines.find((m) => m.id === id);

    if (!machine) {
      return res.status(404).json({ error: `Agent with id "${id}" not found` });
    }

    res.json(machine);
  } catch (err) {
    /** @type {Error} */
    const error = err;
    console.error(`Failed to get agent ${req.params.id}:`, error.message);
    res.status(500).json({ error: error.message });
  }
});

// ── DELETE /api/agents/:id ────────────────────────────────────
/**
 * Destroy (undeploy) a specific agent by Fly Machine ID.
 *
 * @route DELETE /api/agents/:id
 * @param {string} req.params.id - Fly Machine ID to destroy.
 * @returns {object} 200 - { success: true, agentId: string }
 * @returns {object} 404 - { error: string }
 * @returns {object} 500 - { error: string }
 */
router.delete('/api/agents/:id', async (req, res) => {
  try {
    const { id } = req.params;

    if (!id) {
      return res.status(400).json({ error: 'Agent ID is required' });
    }

    const result = await destroyAgent(id);
    agents.delete(id);
    res.json(result);
  } catch (err) {
    /** @type {Error} */
    const error = err;
    console.error(`Failed to destroy agent ${req.params.id}:`, error.message);
    res.status(500).json({ error: error.message });
  }
});

export default router;
