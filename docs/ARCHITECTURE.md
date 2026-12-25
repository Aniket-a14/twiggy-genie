# Architecture

## Services

| Service  | Responsibility                                                                         | Stores                        | Called by                     |
| -------- | -------------------------------------------------------------------------------------- | ----------------------------- | ----------------------------- |
| gateway  | the only public entry: routing, rate limits, token exchange                            | Redis counters                | clients                       |
| identity | users, profiles, addresses, tokens, internal token signing                             | `identity` schema             | gateway, mcp, agent, services |
| catalog  | restaurants, dishes, search, and the only copy of the eligibility, price and ETA rules | `catalog` schema              | gateway, mcp, cart            |
| cart     | one versioned cart per user                                                            | `cart` schema                 | gateway, mcp, order           |
| order    | previews, confirmations, orders, status history                                        | `orders` schema, Redis events | gateway, mcp, delivery        |
| delivery | moves orders through their stages                                                      | none                          | nobody                        |
| mcp      | the eight tools; no business rules                                                     | none                          | gateway                       |
| agent    | Genie: conversations, the model, the consent gates                                     | `agent` schema                | gateway                       |
| web      | Next.js app                                                                            | none                          | browsers                      |

Each service has `domain`, `application`, `http` and `infrastructure` folders as far as it needs
them. Shared code is limited to `packages/contracts` (Zod schemas for APIs, tools and errors) and
`packages/service-kit` (configuration, logging, token checks, HTTP client, health). Neither holds
business rules.

## Components and communication

```mermaid
flowchart TB
  subgraph public
    BR[Browser]
    MC[MCP client]
  end
  subgraph Vercel
    WEB[web: route handlers keep the token in an httpOnly cookie]
  end
  subgraph EC2
    CADDY[Caddy, TLS] --> GW[gateway]
    GW -->|/api/auth, profile, addresses| ID[identity]
    GW -->|/api/restaurants, dishes| CAT[catalog]
    GW -->|/api/cart| CART[cart]
    GW -->|/api/orders| ORD[order]
    GW -->|/mcp| MCP[mcp]
    GW -->|/agent| AG[agent]
    AG -->|MCP over HTTP, user's token| MCP
    MCP --> CAT & CART & ORD
    CART -->|quote| CAT
    ORD -->|snapshot, lock, release, consume| CART
    DEL[delivery] -->|due, advance| ORD
    ORD -.status events.-> RED[(Redis)]
    GW -.rate limits.-> RED
  end
  BR --> WEB --> CADDY
  MC --> CADDY
  AG -->|HTTPS| LLM[Gemini, then Groq, then Cloudflare]
```

Services talk REST with JSON, validated by the shared schemas. Calls have timeouts; only reads and
idempotent writes are retried. Every request carries an `x-request-id` that appears in all logs.

## Database

One PostgreSQL instance, one schema and one login role per owner. A role can use only its own
schema, so a service cannot read another's tables. There are no cross-schema queries or foreign keys.
Tables are listed in [DATA_MODEL.md](DATA_MODEL.md).

Redis holds rate-limit counters and order status events. Nothing in it is needed to stay correct:
if Redis is down, rate limiting lets requests through and live updates are lost.

## Authentication flow

```mermaid
sequenceDiagram
  participant C as Client
  participant G as gateway or mcp
  participant I as identity
  participant S as service
  C->>I: register, login or /api/eval/token
  I-->>C: opaque token (7 days; only its hash is stored)
  C->>G: request with Bearer token
  G->>I: exchange token
  I-->>G: signed JWT, valid 60 seconds
  G->>S: request with the JWT
  S->>S: verify signature; take the user id only from it
```

Services that act without a user (delivery, and order's outbox) exchange a service secret for a
service JWT, and the internal endpoints they call reject user tokens.

## MCP architecture

The MCP server is stateless: each request gets a new server object bound to that request's user, so
one user can never see another's state. It uses the streamable HTTP transport and serves both the
current protocol and 2025-era clients. Every tool has input and output schemas and returns
structured content. A bad token gets a 401 with `WWW-Authenticate: Bearer`.

## Agent architecture

```mermaid
flowchart TB
  M[message] --> P{an open question and a clear yes or no?}
  P -->|yes| CODE[code answers: place, add or drop. No model]
  P -->|checkout button| PRE[code previews. No model]
  P -->|otherwise| LLM[model with MCP tools, up to 8 steps]
  LLM --> GATE[code checks each tool call: consent flags removed, chat limit and allergies applied]
  GATE -->|needs the user's answer| ASK[code writes the question and stops the model]
```

- The model is never offered `place_order`.
- Flags that stand for consent (`allow_over_budget`, `replace_cart`, `approve_high_value`) are set
  only by code after a yes.
- Order summaries and yes-or-no questions are written by code from tool results.
- A spending limit or an allergy said in chat is read from the user's words and applied to tool
  calls, whatever the model passes.
- Only the last 40 messages are sent to the model, with older tool results shortened.
- If a model fails or says nothing for 20 seconds, the next one in the chain is asked, as long as no
  output has been sent yet.

## Order confirmation flow

```mermaid
sequenceDiagram
  participant A as assistant
  participant O as order
  participant C as cart
  participant K as catalog
  A->>O: preview_order
  O->>C: snapshot
  C->>K: quote (diet, allergens, city, hours, price, ETA)
  O->>O: store a hash of a new confirmation id with user, cart and profile versions, total; 10 minutes
  O-->>A: full summary and the id
  Note over A: the person agrees
  A->>O: place_order(id)
  O->>O: claim the id (same user, not used, not expired)
  O->>C: lock the cart at that version
  O->>C: snapshot again, re-checked by catalog
  O->>O: in one transaction: order, items, history, mark id used, outbox entry
  O->>C: consume the cart (retried until it succeeds)
```

Why the id lives in the backend: a model's memory or a prompt cannot be trusted as proof. The id is
random, stored only as a hash, bound to one user and one exact cart and profile, expires, and can
create at most one order (`orders.confirmation_hash` is unique). Twenty simultaneous attempts create
one order. Above ₹2,000, `place_order` refuses until called again with `approve_high_value`.

Failure before the order is written releases the lock and the claim. After it, the order stands and
the outbox retries clearing the cart; the user's next preview waits for that first.

## Order lifecycle

```mermaid
stateDiagram-v2
  [*] --> PLACED
  PLACED --> ACCEPTED
  ACCEPTED --> PREPARING
  PREPARING --> OUT_FOR_DELIVERY
  OUT_FOR_DELIVERY --> DELIVERED
  PLACED --> CANCELLED
  ACCEPTED --> CANCELLED
```

Only the order service writes status, with conditional updates, so two movers cannot both succeed.
The delivery service polls every two seconds for orders that have spent `ORDER_STAGE_SECONDS` in a
stage.

## Delivery estimate

`eta_minutes = longest prep_minutes in the cart + ceil(distance_km / 20 × 60)`, with straight-line
(haversine) distance from the restaurant to the default address, or the city centre.

## Deployment

One `m7i-flex.large` in Sydney runs every container under Docker Compose with memory limits and
restart policies. Caddy is the only process exposed and obtains the certificate. The web app runs on
Vercel. See [DEPLOYMENT.md](DEPLOYMENT.md).

## Scalability

- gateway, catalog, cart, order, mcp and identity keep no state in memory and can run as several
  copies. Order event streams work across copies because events go through Redis.
- The agent tracks busy conversations in memory, so it needs one instance or a shared lock first.
- PostgreSQL is the single point of failure and the first limit; schemas can move to separate
  instances without code changes because nothing crosses them.
- Catalog search reads a city's restaurants and dishes and filters in memory. That suits 3,000
  dishes; a much larger catalogue would need the filters in SQL.
- The free model tiers limit chat throughput far before the services do.
