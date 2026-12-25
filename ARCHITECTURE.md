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
    AG -->|profile and past orders, read only| ID & ORD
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

```mermaid
erDiagram
  users ||--|| profiles : has
  users ||--o{ tokens : holds
  users ||--o| carts : has
  restaurants ||--o{ dishes : serves
  carts ||--o{ cart_items : contains
  users ||--o{ confirmations : previews
  confirmations ||--o| orders : "creates at most one"
  orders ||--|{ order_items : "snapshot of"
  orders ||--o{ status_history : records
  users ||--o{ conversations : has
  conversations ||--o{ messages : contains
```

Lines between different services are references by id, not foreign keys. Tables are listed in [docs/DATA_MODEL.md](docs/DATA_MODEL.md).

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
  LLM --> SAY[code checks each sentence against the tool results before it is shown]
  GATE -->|needs the user's answer| ASK[code writes the question and stops the model]
```

- The model is never offered `place_order`.
- Genie acts only through the MCP tools. It reads the profile and past orders directly, so it can
  offer "your usual"; adding it goes through the same checks as any other dish.
- Flags that stand for consent (`allow_over_budget`, `replace_cart`, `approve_high_value`) are set
  only by code after a yes.
- Order summaries and yes-or-no questions are written by code from tool results.
- A spending limit or an allergy said in chat is read from the user's words and applied to tool
  calls, whatever the model passes.
- A sentence that states a price or a restaurant found in no tool result or message, or that advises
  saving an allergy already saved, is held back. A dish the model takes out of the cart is named to
  the user by code.
- Facts come from typed lookups in the database, not from retrieval over embedded text.
- Suggestions are made from the time of day and the weather, then each is searched for, so only what
  this user can order is offered.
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

An assistant connected with a token from the profile page cannot pass on a yes by itself:
`place_order` is refused until the user approves that confirmation on the website. The token carries
a scope that identity honours only for the MCP server, so it cannot call the approval endpoints.

Failure before the order is written releases the lock and the claim. After it, the order stands and
the outbox retries clearing the cart; the user's next preview waits for that first.

## Group orders

The host's cart is the shared order: a friend's line is stored with who added it and the diet rules
it was checked against. Catalog applies those rules to that line in every quote, so preview and
placement check each dish against the person who will eat it. The host's budget, preview,
confirmation and second approval above ₹2,000 are unchanged, and a friend adding after a preview
voids its confirmation.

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
Vercel. See [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md).

## Scalability

- gateway, catalog, cart, order, mcp and identity keep no state in memory and can run as several
  copies. Order event streams work across copies because events go through Redis.
- The agent tracks busy conversations in memory, so it needs one instance or a shared lock first.
- PostgreSQL is the single point of failure and the first limit; schemas can move to separate
  instances without code changes because nothing crosses them.
- Catalog search reads a city's restaurants and dishes and filters in memory. That suits 3,000
  dishes; a much larger catalogue would need the filters in SQL.
- The free model tiers limit chat throughput far before the services do.

## Trade-offs

| Choice                                                       | What it buys                                                                           | What it costs                                                                                                              |
| ------------------------------------------------------------ | -------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------- |
| Cart, order, delivery and the rest as separate services      | each owns its data, and can fail and change alone                                      | placing an order needs a claim, a cart lock and an outbox where one transaction would have done; more to run on one server |
| The confirmation id and every consent flag live in code      | a model, a prompt or injected text cannot place an order or lift a limit through Genie | Genie accepts a narrow set of yes and no phrases; another MCP client can still call both tools without asking its user     |
| Code writes money, order and yes-or-no messages              | totals and consent are never paraphrased                                               | those messages read the same every time                                                                                    |
| Database lookups with a reply check, not vector retrieval    | exact filters on price, allergen and time; nothing to keep in sync                     | a search word matches names and a fixed list of food kinds, so some synonyms are missed                                    |
| Allergies and limits said in chat are read by fixed patterns | the same words always have the same effect                                             | unusual wording can be missed; only the saved profile always holds                                                         |
| Free model tiers with a fallback chain                       | no running cost                                                                        | daily and per-minute quotas; a reply already streaming is not moved to another model                                       |
| Catalog filters a city in memory                             | simple code that is fast for 3,000 dishes                                              | a much larger catalogue needs the filters in SQL                                                                           |
| One server on AWS credits                                    | cheap and easy to reason about                                                         | a single point of failure; a release takes it down for about a minute                                                      |
| Speech handled by the browser                                | voice with no server, key or cost                                                      | only in browsers that have it, and Chrome sends the audio to Google                                                        |

The decisions behind these are in [docs/adr](docs/adr) and [docs/DECISION_LOG.md](docs/DECISION_LOG.md).
