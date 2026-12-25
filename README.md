# Twiggy Genie

Order food from any AI assistant over MCP, or from Twiggy's own assistant, Genie.

A commerce backend of small services, a remote MCP server with eight tools, and a web app where
Genie searches, fills the cart and asks before it orders. Diet, allergens, budget, opening hours and
order confirmation are enforced in code, not left to a model.

|                  |                                          |
| ---------------- | ---------------------------------------- |
| Web app          | https://twiggy-genie-orpin-nu.vercel.app |
| API and MCP      | https://3-105-143-132.sslip.io           |
| Evaluation token | `POST /api/eval/token`                   |
| MCP endpoint     | `/mcp` (bearer token)                    |

## Test logins

These work on the web app. Both are throwaway demo accounts with no real data.

| Email                     | Password          | Profile                                             |
| ------------------------- | ----------------- | --------------------------------------------------- |
| `demo-veg@example.com`    | `genie-demo-2026` | vegetarian, peanut allergy, Bengaluru, budget ₹500  |
| `demo-nonveg@example.com` | `genie-demo-2026` | eats everything, no allergies, Delhi, budget ₹1,500 |

You can also sign up with any email address. For automated tests, use the
[evaluation token](#get-an-evaluation-token) instead.

The deployed server fixes the clock used for **opening hours** at 19:30 India time, so restaurants
are open whenever it is tested. Order timing and token expiry use real time.

## Features

- Register, sign in, save diet, allergens, city, budget and delivery addresses.
- Search restaurants and dishes by cuisine, words, veg, spice, price, final amount, delivery time and rating.
- A one-restaurant cart with fee, tax and delivery estimate.
- Order preview with a single-use confirmation id, placement, tracking and cancellation.
- Simulated order progress: `PLACED → ACCEPTED → PREPARING → OUT_FOR_DELIVERY → DELIVERED`.
- Genie: chat with streamed replies, visible tool calls and a live cart. It understands Hinglish.
- Order progress appears in the chat while the order moves.
- Genie remembers past orders: "get me my usual", "same as last time".
- Order by voice and hear the reply, in browsers that support speech.
- Group orders: share a link, friends add dishes under their own diet and allergies, you pay.
- Suggestions for the time of day and the local weather, checked against what can be ordered.
- The same eight actions for any MCP client.
- Connect your own assistant from the profile page: its orders wait until you approve them on the website.

## Feature status

| Requirement                                                   | State                                                                   |
| ------------------------------------------------------------- | ----------------------------------------------------------------------- |
| M1 Sign up, log in, profile; carts and orders belong to users | Done                                                                    |
| M2 Search filters, menus, carts, order lifecycle, closed      | Done                                                                    |
| M3 MCP server, typed tools, per-user auth, confirmation id    | Done; checked with the official MCP client and Inspector                |
| M4 Multi-turn ordering, one question when unclear, preview    | Done; limits of the model are listed under Evaluation                   |
| M5 Guardrails in code                                         | Done; an allergy only said in chat is read by fixed patterns            |
| M6 Evaluation of the sample intents                           | Done; all 40                                                            |
| G1 Streaming replies and tool trace                           | Done                                                                    |
| G2 Preference memory from past orders                         | Done: Genie knows past orders and offers "your usual" from them         |
| G3 Live order tracking in the chat                            | Done                                                                    |
| Bonus: voice ordering                                         | Done with the browser's speech service; needs Chrome, Edge or Safari    |
| Bonus: Hinglish                                               | Partly: understood and consented to, but replies are often in English   |
| Bonus: group orders                                           | Done: shared link; friends sign in; each dish checked against its eater |
| Bonus: time of day or weather                                 | Done: suggestions from the time and the weather                         |

## Architecture

```mermaid
flowchart LR
  A[MCP client] --> C[Caddy]
  W[Web app on Vercel] --> C
  C --> G[gateway]
  G --> I[identity]
  G --> CAT[catalog]
  G --> CART[cart]
  G --> O[order]
  G --> M[mcp]
  G --> AG[agent]
  AG --> M
  M --> CAT & CART & O
  CART --> CAT
  O --> CART
  D[delivery] --> O
  I & CAT & CART & O & AG --> P[(PostgreSQL)]
  G & O --> R[(Redis)]
```

More in [ARCHITECTURE.md](ARCHITECTURE.md), including the data model and trade-offs.

**Stack:** TypeScript 7 on Node 26, Fastify 5, Zod 4, Drizzle, PostgreSQL 17, Redis 8,
MCP TypeScript SDK 2, Vercel AI SDK 7, Next.js 16, Docker Compose, Caddy, pnpm and Turborepo.

## Run it locally

You need Node 26, pnpm 12, and Docker.

```sh
pnpm install
pnpm env:init        # creates .env with fresh secrets; add your model key to it
pnpm stack:up        # builds, migrates, imports the dataset, starts every service
```

The API is then on `http://127.0.0.1:8080`. To run the web app:

```sh
pnpm --filter @twiggy/web dev
```

### Environment variables

`pnpm env:init` copies [.env.example](.env.example) and generates the secrets.

| Variable                                                             | Meaning                                                     |
| -------------------------------------------------------------------- | ----------------------------------------------------------- |
| `JWT_PRIVATE_KEY`, `JWT_PUBLIC_KEY`                                  | key pair for internal tokens (generated)                    |
| `POSTGRES_PASSWORD`, `*_DB_PASSWORD`                                 | database roles (generated)                                  |
| `ORDER_SERVICE_SECRET`, `DELIVERY_SERVICE_SECRET`                    | service credentials (generated)                             |
| `LLM_PROVIDER`, `LLM_MODEL`                                          | first model: `google`, `groq`, `openrouter` or `cloudflare` |
| `LLM_FALLBACK_*`, `LLM_BACKUP_*`                                     | second and third model, optional                            |
| `GOOGLE_GENERATIVE_AI_API_KEY`, `GROQ_API_KEY`, `OPENROUTER_API_KEY` | provider keys                                               |
| `CLOUDFLARE_ACCOUNT_ID`, `CLOUDFLARE_API_TOKEN`                      | for `cloudflare`                                            |
| `OPENING_HOURS_CLOCK`                                                | fixed `HH:MM` for opening hours; empty means real time      |
| `WEATHER_URL`                                                        | weather service; empty means Open-Meteo, `off` disables     |
| `ORDER_STAGE_SECONDS`                                                | seconds in each simulated stage (default 30)                |
| `EVAL_TOKENS_PER_MINUTE`                                             | rate limit of the token endpoint (default 60)               |
| `GATEWAY_PORT`                                                       | local port (default 8080)                                   |

Without a model key everything works except free-text chat.

### Database and dataset

PostgreSQL gets one schema and login role per service. Each service applies its own SQL migrations
when it starts. The official dataset in `data/raw` (120 restaurants, 3,000 dishes) is checked
against `SHA256SUMS` and imported by the `catalog-import` job during `pnpm stack:up`. Running it
again changes nothing:

```sh
pnpm seed
```

## Get an evaluation token

```sh
BASE_URL=https://3-105-143-132.sslip.io

curl -X POST "$BASE_URL/api/eval/token" \
  -H "Content-Type: application/json" \
  -d '{
    "diet": "veg",
    "allergens": ["peanuts"],
    "city": "Bangalore",
    "budget": 500
  }'
```

The answer is `{"token": "twg_..."}`. It creates a fresh user with that profile and is valid for
seven days. `diet` is `veg`, `jain`, `eggetarian` or `nonveg`. `allergens` and `budget` are optional.

Send the token to the MCP server as `Authorization: Bearer <token>`.

## Connect an MCP client

**For your own account**, open Profile, then "Create a connection token". That token opens only the
MCP server. It cannot reach your profile, the chat or the approval buttons, and `place_order` answers
`APPROVAL_REQUIRED` until you approve the order on the Orders page. "Disconnect assistants" revokes
it. An evaluation token or a login token is your full access and places orders without that step, so
automated tests work as before.

**Claude Code** (tested against the live server: search, preview, place, track, cancel and
refusals):

```sh
claude mcp add --transport http twiggy "$BASE_URL/mcp" --header "Authorization: Bearer $TOKEN"
```

**MCP Inspector** (tested against the live server):

```sh
npx @modelcontextprotocol/inspector --cli "$BASE_URL/mcp" --transport http \
  --header "Authorization: Bearer $TOKEN" --method tools/list
```

**Cursor** (`~/.cursor/mcp.json`; not yet tried):

```json
{
  "mcpServers": {
    "twiggy": {
      "url": "https://3-105-143-132.sslip.io/mcp",
      "headers": { "Authorization": "Bearer twg_..." }
    }
  }
}
```

**Claude Desktop** (through the `mcp-remote` bridge; not yet tried):

```json
{
  "mcpServers": {
    "twiggy": {
      "command": "npx",
      "args": [
        "-y",
        "mcp-remote",
        "https://3-105-143-132.sslip.io/mcp",
        "--header",
        "Authorization:${AUTH}"
      ],
      "env": { "AUTH": "Bearer twg_..." }
    }
  }
}
```

The server offers bearer tokens only, not OAuth. Tools are described in
[docs/MCP_TOOLS.md](docs/MCP_TOOLS.md), HTTP endpoints in [docs/API_REFERENCE.md](docs/API_REFERENCE.md).

## Evaluation

```sh
pnpm eval -- --run my-run --pause-ms 14000
```

It creates one user per sample request in `data/raw/intents.json`, talks to Genie, and judges the
resulting carts, orders and tool calls against the dataset files. Options: `--url`, `--only 1,4`,
`--usd-per-million-input` and `--usd-per-million-output`. A stopped run resumes under the same name.

### Results

Run 4, on 2026-12-25: all 40 intents, against a local copy of the stack at commit `7b8f426`, with
`google/gemini-3.5-flash-lite` only. Full report:
[scripts/evaluation/results/run-4/report.md](scripts/evaluation/results/run-4/report.md).

| Metric                                             | Run 4                            |
| -------------------------------------------------- | -------------------------------- |
| Passed / failed / to review / did not run          | 40 / 0 / 0 / 0                   |
| Success rate                                       | 100%                             |
| Allergen, diet, budget and confirmation violations | 0                                |
| Tool calls per intent, average                     | 4.67                             |
| Turn latency, average / median / p95               | 3833 / 3798 / 11012 ms           |
| Model calls, tokens in / out                       | 181, 565647 / 5194               |
| Model cost at the paid rate                        | $0.183, about $0.0046 per intent |

Cost uses the [published rate](https://ai.google.dev/gemini-api/docs/pricing) of $0.30 per million
input tokens and $2.50 per million output tokens. The run used the free tier, so nothing was charged.

Earlier runs on the same day: run 1 passed 39 and failed 1; runs 2 and 3 passed 38, failed 1 and left
1 to review.

**The scorer was changed before run 4.** Intent 34 asks for "a dessert under 150" in Hyderabad, for a
vegetarian with a tree-nut allergy. Nothing can be ordered there under that limit: the cheapest
suitable dish comes to ₹223.20. The scorer failed it for ordering nothing, so no behaviour could pass.
It now passes such a request when Genie says so, and still fails one where Genie gives up. Re-scoring
the stored runs changes intent 34 only, in runs 1 and 2.

The same case also had real faults in Genie, fixed in the code run 4 measures. It first blamed diet
and allergies for what was a budget limit, and later kept searching until it ran out of steps. An empty
search now says when no other search can succeed
([search.test.ts](services/catalog/tests/search.test.ts)).

**What the passes hide.** The scorer checks carts, orders and the tool trace, not the wording of every
reply. Reading the replies of run 4 showed:

- Substitutes were loose, though each was announced: two Butter Chicken for "chicken biryani for two"
  (29), one Kadai Paneer for "10 paneer biryanis" (5), Bhel Puri for a dessert (20).
- One reply worded the reason badly, saying no vegetarian restaurant could fulfil the order when the
  obstacle was the price (34).

## Tests

```sh
pnpm lint && pnpm typecheck && pnpm test
pnpm test:integration   # needs the stack with ORDER_STAGE_SECONDS=2 EVAL_TOKENS_PER_MINUTE=1000
pnpm test:e2e           # browser journey, desktop and mobile
```

See [docs/TESTING.md](docs/TESTING.md).

## Deployment

One AWS EC2 server runs the Compose stack behind Caddy; the web app is on Vercel.
Steps, rollback and backups are in [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md).

## AI usage log

This project was built with AI tools doing most of the typing. What they did and how it
was checked:

| Tool                             | Used for                                                                               |
| -------------------------------- | -------------------------------------------------------------------------------------- |
| Claude Code (Anthropic)          | discovery, design options, most code and tests, documents, deployment, evaluation runs |
| Google Antigravity CLI (Gemini)  | a critical review of the first version, and drafting the web design                    |
| Gemini, then Groq and Cloudflare | the models inside Genie; the evaluation uses Gemini only                               |

The owner of the repository chose the architecture from options put to them, set the design
direction, and approved each deployment.

Checks on the output, and what they caught:

- **Unit, integration and browser tests.** The browser test for "New chat" was written after the owner
  found the button kept the old chat.
- **Evaluation judged against the dataset**, not against our own catalog. It caught a search that
  blamed diet and allergies for a budget limit.
- **Reading the transcripts.** It found replies in the wrong language and loose substitutions that
  the scorer passed.
- **Using the live app.** Genie, asked only to add a sweet, also replaced the paneer without saying
  so. Code now names every dish the model removes.
- **Review of generated design.** A drafted landing page contained restaurants, prices and an address
  that did not exist; they were replaced with rows from the dataset.

## Known limitations

The main ones: an external MCP client can preview and place an order without asking a person;
allergen tags come from the dataset and are not kitchen-verified; delivery time uses straight-line
distance. The full list is in [docs/KNOWN_ISSUES.md](docs/KNOWN_ISSUES.md).

## Documents

[Architecture](ARCHITECTURE.md) · [System design](docs/SYSTEM_DESIGN.md) ·
[API](docs/API_REFERENCE.md) · [MCP tools](docs/MCP_TOOLS.md) · [Data model](docs/DATA_MODEL.md) ·
[Security](docs/SECURITY.md) · [Threat model](docs/THREAT_MODEL.md) · [Testing](docs/TESTING.md) ·
[Deployment](docs/DEPLOYMENT.md) · [Decisions](docs/DECISION_LOG.md) · [ADRs](docs/adr)
