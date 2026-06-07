/**
 * @file Fly.io deployment module.
 * Manages the lifecycle of agent machines on Fly.io using the Fly Machines API.
 *
 * @see https://fly.io/docs/machines/api/
 */

import 'dotenv/config';

/** Base URL for the Fly Machines API. */
const FLY_API_BASE = 'https://api.machines.dev/v1';

/**
 * Return headers common to all Fly Machines API requests.
 *
 * @param {string} token - Fly.io API token.
 * @returns {Record<string, string>}
 */
function headers(token) {
  return {
    Authorization: `Bearer ${token}`,
    'Content-Type': 'application/json',
  };
}

/**
 * Resolve the full app name from config or environment.
 *
 * @param {object} [config] - Deploy config that may include appName.
 * @param {string} [config.appName] - Override for the Fly app name.
 * @returns {string}
 */
function resolveAppName(config = {}) {
  return config.appName || process.env.FLY_APP_NAME || 'streamline-agents';
}

// ── Agent Machine Config Helpers ─────────────────────────────

/**
 * Build the Fly Machine configuration body for an agent.
 *
 * @param {string} token - Telegram bot token for the agent.
 * @param {object} [opts] - Additional configuration overrides.
 * @param {string} [opts.soul] - SOUL.md content to inject.
 * @param {string} [opts.openrouterKey] - OpenRouter API key.
 * @param {string} [opts.agentConfig] - Arbitrary JSON config blob.
 * @param {string} [opts.name] - Human-friendly machine name.
 * @param {string} [opts.image] - Container image to use (default: public.ecr.aws/nousresearch/hermes-agent:latest).
 * @param {number} [opts.cpus] - Number of CPU cores.
 * @param {number} [opts.memoryMb] - Memory in MB.
 * @param {string} [opts.region] - Fly region to deploy into.
 * @returns {object} Fly Machines API request body.
 */
function buildMachineConfig(token, opts = {}) {
  return {
    name: opts.name || `agent-${Date.now()}`,
    region: opts.region || process.env.FLY_MACHINE_REGION || 'ord',
    config: {
      image: opts.image || 'public.ecr.aws/nousresearch/hermes-agent:latest',
      env: {
        TELEGRAM_BOT_TOKEN: token,
        OPENROUTER_API_KEY: opts.openrouterKey || process.env.OPENROUTER_API_KEY || '',
        AGENT_CONFIG: opts.agentConfig || '{}',
        ...(opts.soul ? { SOUL_MD: opts.soul } : {}),
      },
      guest: {
        cpu_kind: 'shared',
        cpus: opts.cpus || parseInt(process.env.FLY_MACHINE_CPU_CORES || '1', 10),
        memory_mb: opts.memoryMb || parseInt(process.env.FLY_MACHINE_MEMORY_MB || '512', 10),
      },
      auto_destroy: true,
      restart: {
        policy: 'on-fail',
        max_retries: 3,
      },
    },
  };
}

// ── Public API ───────────────────────────────────────────────

/**
 * Deploy a new agent as a Fly.io machine.
 *
 * @param {string} token - Telegram bot token for the agent.
 * @param {object} [config] - Deployment configuration.
 * @param {string} [config.name] - Machine name.
 * @param {string} [config.soul] - SOUL.md content.
 * @param {string} [config.openrouterKey] - OpenRouter API key.
 * @param {string} [config.agentConfig] - Extra agent configuration as JSON.
 * @param {object} [config.flyToken] - Optional Fly API token override.
 * @param {object} [config.image] - Container image override.
 * @returns {Promise<object>} The Fly Machine object from the API response.
 */
export async function deployAgent(token, config = {}) {
  const apiToken = config.flyToken || process.env.FLY_API_TOKEN;
  const appName = resolveAppName(config);

  if (!apiToken) {
    throw new Error('Fly.io API token is required (set FLY_API_TOKEN or pass flyToken in config)');
  }
  if (!token) {
    throw new Error('A Telegram bot token is required to deploy an agent');
  }

  const machineConfig = buildMachineConfig(token, {
    ...config,
    name: config.name,
  });

  const url = `${FLY_API_BASE}/apps/${encodeURIComponent(appName)}/machines`;

  const response = await fetch(url, {
    method: 'POST',
    headers: headers(apiToken),
    body: JSON.stringify(machineConfig),
  });

  if (!response.ok) {
    const errorBody = await response.text();
    throw new Error(
      `Fly Machines API error: ${response.status} ${response.statusText} — ${errorBody}`
    );
  }

  /** @type {object} */
  const machine = await response.json();
  return machine;
}

/**
 * Destroy (remove) a deployed agent machine by its ID.
 *
 * @param {string} agentId - The Fly Machine ID to destroy.
 * @param {object} [config] - Optional config with flyToken or appName overrides.
 * @param {string} [config.flyToken] - Fly API token override.
 * @param {string} [config.appName] - Fly app name override.
 * @returns {Promise<{ success: boolean; agentId: string }>}
 */
export async function destroyAgent(agentId, config = {}) {
  const apiToken = config.flyToken || process.env.FLY_API_TOKEN;
  const appName = resolveAppName(config);

  if (!apiToken) {
    throw new Error('Fly.io API token is required');
  }
  if (!agentId) {
    throw new Error('agentId is required to destroy an agent');
  }

  // First stop the machine, then delete it
  const stopUrl = `${FLY_API_BASE}/apps/${encodeURIComponent(appName)}/machines/${encodeURIComponent(agentId)}/stop`;

  const stopResponse = await fetch(stopUrl, {
    method: 'POST',
    headers: headers(apiToken),
  });

  if (!stopResponse.ok && stopResponse.status !== 404) {
    const errorBody = await stopResponse.text();
    throw new Error(
      `Failed to stop Fly machine: ${stopResponse.status} ${stopResponse.statusText} — ${errorBody}`
    );
  }

  // Delete the machine
  const deleteUrl = `${FLY_API_BASE}/apps/${encodeURIComponent(appName)}/machines/${encodeURIComponent(agentId)}`;

  const deleteResponse = await fetch(deleteUrl, {
    method: 'DELETE',
    headers: headers(apiToken),
  });

  if (!deleteResponse.ok && deleteResponse.status !== 404) {
    const errorBody = await deleteResponse.text();
    throw new Error(
      `Failed to delete Fly machine: ${deleteResponse.status} ${deleteResponse.statusText} — ${errorBody}`
    );
  }

  return { success: true, agentId };
}

/**
 * List all deployed agent machines for the Fly app.
 *
 * @param {object} [config] - Optional config with flyToken or appName overrides.
 * @param {string} [config.flyToken] - Fly API token override.
 * @param {string} [config.appName] - Fly app name override.
 * @param {boolean} [config.includeStopped] - Whether to include stopped machines (default: false).
 * @returns {Promise<object[]>} Array of Fly Machine objects.
 */
export async function listAgents(config = {}) {
  const apiToken = config.flyToken || process.env.FLY_API_TOKEN;
  const appName = resolveAppName(config);

  if (!apiToken) {
    throw new Error('Fly.io API token is required');
  }

  const url = `${FLY_API_BASE}/apps/${encodeURIComponent(appName)}/machines`;

  const response = await fetch(url, {
    method: 'GET',
    headers: headers(apiToken),
  });

  if (!response.ok) {
    const errorBody = await response.text();
    throw new Error(
      `Fly Machines API error: ${response.status} ${response.statusText} — ${errorBody}`
    );
  }

  /** @type {object[]} */
  const machines = await response.json();

  if (!config.includeStopped) {
    return machines.filter(
      (m) => m.state === 'started' || m.state === 'starting'
    );
  }

  return machines;
}
