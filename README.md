# Streamline Manager

Deploy custom AI agents for your customers on Fly.io. Each agent gets its own Telegram bot + website chat widget + custom personality — deployed in seconds.

## Architecture

```
Customer signs up → Stripe checkout → Fly.io deploy → Agent goes live
                          ↓
                   Admin Dashboard
                          ↓
              Agents on Telegram + Web
```

## Stack

- **Frontend:** Static HTML + JS (landing page, admin dashboard)
- **Backend:** Node.js + Express (Stripe + Fly.io API)
- **Hosting:** Fly.io (per-agent machines)
- **Payments:** Stripe
- **Widget:** Vanilla JS Web Component (embeddable)

## Quick Start

```bash
git clone https://github.com/streamline/manager
cd manager/server
cp .env.example .env
# Fill in your keys:
#   STRIPE_SECRET_KEY, STRIPE_WEBHOOK_SECRET
#   FLY_API_TOKEN, FLY_ORG, FLY_APP
#   OPENROUTER_API_KEY (default model key)
npm install
npm start
```

Open `http://localhost:3000` — the landing page serves at `/`.

## Structure

```
streamline-manager/
├── landing/index.html      # Marketing page with pricing
├── dashboard/index.html    # Admin dashboard
├── server/                 # Node.js backend
│   ├── src/
│   │   ├── index.js        # Express app
│   │   ├── stripe.js       # Stripe checkout + webhooks
│   │   ├── deploy.js       # Fly.io Machines API
│   │   └── routes/         # REST API routes
│   ├── package.json
│   └── .env.example
├── widget/widget.js         # Embeddable chat widget
└── README.md
```

## How It Works

1. **Customer signs up** on your landing page, pays via Stripe
2. **Stripe webhook** triggers `deployAgent()` in the backend
3. **Fly.io** spins up a dedicated machine with the agent's config (Telegram token, SOUL, model)
4. **Customer gets** a Telegram bot and/or the embeddable `streamline-agent` web component
5. **Admin dashboard** shows all agents, billing, and usage

## API

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/api/agents` | GET | List all agents |
| `/api/agents` | POST | Create a new agent |
| `/api/agents/:id` | GET | Get agent details |
| `/api/agents/:id` | DELETE | Destroy agent + Fly machine |
| `/api/billing/checkout` | POST | Create Stripe checkout session |
| `/api/billing/webhook` | POST | Stripe event webhook |
| `/api/billing/portal` | GET | Stripe customer portal URL |

## Embeddable Widget

```html
<script src="https://cdn.streamline.ai/widget.js"
  data-token="sk_YOUR_TOKEN"
  data-name="Support Agent"
  data-theme="dark">
</script>
```

## Pricing (per agent)

- **Starter:** $29/mo — 1 agent, Telegram + Web
- **Business:** $79/mo — 3 agents, Telegram + WhatsApp + Web
- **Enterprise:** $199/mo — 10 agents, white-label, API access

## Environment Variables

```env
PORT=3000
STRIPE_SECRET_KEY=sk_live_...
STRIPE_WEBHOOK_SECRET=whsec_...
STRIPE_PRICE_STARTER=price_...
STRIPE_PRICE_BUSINESS=price_...
STRIPE_PRICE_ENTERPRISE=price_...
FLY_API_TOKEN=f0p_...
FLY_ORG=streamline
FLY_APP=streamline-agent
OPENROUTER_API_KEY=sk-or-v1-...
DEFAULT_MODEL=deepseek/deepseek-v4-flash
```

## Deployment

The backend deploys agents as Fly Machines using the [Fly Machines API](https://fly.io/docs/machines/api/).

Each machine receives:
- `TELEGRAM_BOT_TOKEN` — customer's bot
- `SOUL_PROMPT` — agent personality
- `OPENROUTER_API_KEY` — inference access
- `MODEL_CONFIG` — model routing

---

Built by Samantha for Streamline.