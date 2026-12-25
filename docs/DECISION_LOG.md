# Decision Log

Statuses: Proposed, Awaiting approval, Approved, Implemented, Superseded. Status is given per entry.

Constraints given by the owner on 2026-12-25: deadline Sunday 2026-12-27 23:59; budget zero; has a Gemini key, Groq/OpenRouter access and AWS/GCP accounts.

Each entry records context, alternatives, recommendation, trade-offs and risks. "Selected" and "Reason" are filled in on approval.

## ARCH-001 Language and core stack

- Status: Approved (2026-12-25). Date raised: 2026-12-25. Selected: A: TypeScript, Fastify, Zod, Drizzle, Next.js, Vitest.
- Reason: Approved the recommendation.
- Context: shared contracts across gateway, services, MCP, agent and web.
- Alternatives: (A) TypeScript on Node with Fastify, Zod, Drizzle, Next.js, Vitest; (B) same with NestJS and Prisma; (C) Python FastAPI backend with Next.js.
- Recommendation: A.
- Trade-offs: less built-in structure than NestJS; layering is our discipline.
- Risks: Drizzle is pre-1.0; lint tooling support for TypeScript 7 needs checking.

## ARCH-002 Repository layout

- Status: Approved (2026-12-25). Date raised: 2026-12-25. Selected: A: monorepo with pnpm workspaces and Turborepo.
- Reason: Approved as part of the bundle answered "Add Redis".
- Context: one challenge submission with shared contracts.
- Alternatives: (A) monorepo with pnpm workspaces and Turborepo; (B) polyrepo.
- Recommendation: A.
- Trade-offs: CI needs affected-package filtering; boundaries need lint rules.
- Risks: accidental coupling through shared packages.

## ARCH-003 Service boundaries

- Status: Approved (2026-12-25). Date raised: 2026-12-25. Selected: B: the brief's full split, with separate cart, order and delivery services.
- Reason: Owner's choice over the recommendation, after the 2.5 day deadline was stated. Consequence: order placement crosses cart and order services, so it needs an explicit consistency design.
- Context: place_order must check cart, confirmation and create the order atomically.
- Alternatives: (A) gateway, identity, catalog, commerce (cart and order) with a separate worker process, mcp, agent, web; (B) the brief's proposal with separate cart, order and delivery services; (C) modular monolith plus mcp and web (conflicts with the brief).
- Recommendation: A.
- Trade-offs: cart and order cannot be deployed independently.
- Risks: evaluators may expect a separate cart service; document the reason in an ADR.

## ARCH-004 Database

- Status: Approved (2026-12-25). Date raised: 2026-12-25. Selected: A: one PostgreSQL instance, schema and role per service.
- Reason: Approved as part of the bundle answered "Add Redis".
- Context: data ownership per service on a small budget.
- Alternatives: (A) one PostgreSQL instance, one schema and role per service; (B) one database per service; (C) MongoDB.
- Recommendation: A, with no cross-schema queries or foreign keys.
- Trade-offs: shared failure domain.
- Risks: connection limits on free hosted tiers.

## ARCH-005 Inter-service communication

- Status: Approved (2026-12-25). Date raised: 2026-12-25. Selected: REST between services, plus Redis.
- Reason: Owner added Redis. Its exact uses (rate limits, events, jobs) are still to be agreed in system design.
- Context: mostly request/response; only order progression is asynchronous.
- Alternatives: (A) REST/JSON with Zod contracts and OpenAPI, Postgres-backed jobs, no broker; (B) gRPC; (C) REST plus Redis Streams, RabbitMQ or NATS.
- Recommendation: A, with timeouts and retries only on reads or idempotent writes.
- Trade-offs: no event fan-out; polling latency in the worker.
- Risks: chains of synchronous calls add latency.

## ARCH-006 Authentication

- Status: Approved (2026-12-25). Date raised: 2026-12-25. Selected: A: opaque external tokens, short-lived signed internal JWT.
- Reason: Approved the recommendation.
- Context: the MCP bearer token comes from /api/eval/token; services must not trust a user id from a caller.
- Alternatives: (A) opaque external token stored hashed, gateway or MCP exchanges it for a short-lived signed internal JWT; (B) long-lived JWT everywhere; (C) OAuth 2.1 provider.
- Recommendation: A, with Argon2id passwords and httpOnly cookies for the web app.
- Trade-offs: identity lookup on each external request.
- Risks: MCP clients that accept only OAuth need a bridge such as mcp-remote.

## ARCH-007 Agent framework and LLM

- Status: Approved (2026-12-25). Date raised: 2026-12-25. Selected: Vercel AI SDK, free Gemini first, Groq/OpenRouter fallback.
- Reason: Approved the recommendation. Eval runs are throttled and record which model answered.
- Context: streaming, visible tool calls, eval cost and rate limits.
- Alternatives: framework: Vercel AI SDK, LangGraph, Mastra. Model: Gemini Flash-class, Groq, OpenRouter.
- Recommendation: Vercel AI SDK with our own explicit confirmation state; provider behind configuration; a paid Gemini Flash-class key with a spending cap.
- Trade-offs: state machine is ours to write; spend is not zero.
- Risks: free-tier limits may not cover a 40-intent eval run.

## ARCH-008 Deployment

- Status: Approved (2026-12-25). Date raised: 2026-12-25. Selected: A: web on Vercel, backend via Docker Compose on one AWS EC2 VM.
- Reason: owner chose it, conditional on free credits or free tier. Not yet verified on the account. Replaces the paid-VM wording below.
- Context: hidden tests need a responsive public endpoint.
- Alternatives: (A) web on Vercel, backend via Docker Compose on one small VM with TLS; (B) Google Cloud Run; (C) free sleeping tiers such as Render.
- Recommendation: A.
- Trade-offs: single point of failure; we patch the host.
- Risks: monthly cost; C risks timeouts from cold starts.

## SAFE-001 Unrecognised allergens

- Status: Approved (2026-12-25).
- Context: Profile values may not match the seven data tags.
- Alternatives: block ordering; reject profile; warn and allow.
- Selected: Map known aliases (peanuts, Bangalore). For unrecognised allergens allow browsing, block cart additions.
- Reason: owner accepted the recommendation.
- Trade-offs and risks: Some users cannot order at all.

## SAFE-002 Budget meaning

- Status: Approved (2026-12-25).
- Context: Budget could mean subtotal or payable.
- Alternatives: final payable; subtotal; no fees.
- Selected: Budget applies to the whole order's final payable amount.
- Reason: owner accepted the recommendation.
- Trade-offs and risks: Fewer dishes qualify if fees are charged.

## PROD-001 Operating hours

- Status: Approved (2026-12-25).
- Context: Tests may run while restaurants are closed.
- Alternatives: real IST with override; real IST only; flag only.
- Selected: Enforce is_open and IST hours; an env setting can fix the clock for tests and demo, documented.
- Reason: owner accepted the recommendation.
- Trade-offs and risks: An override left on in production would weaken the rule.

## SAFE-003 Order confirmation

- Status: Approved (2026-12-25).
- Context: the server cannot prove that a human agreed.
- Alternatives: id plus Genie gate; also MCP elicitation; approval in web app.
- Selected: one-time confirmation id for all clients; Genie also blocks place_order until a new user turn confirms; orders above 2,000 need an extra optional field.
- Reason: owner accepted the recommendation.
- Trade-offs and risks: an external client can still preview and place without asking a human.

## PROD-002 One restaurant per cart

- Status: Approved (2026-12-25).
- Context: ETA, availability and order lifecycle are per restaurant.
- Alternatives: one restaurant; several.
- Selected: one. Reason: owner accepted the recommendation. Trade-off: less flexible.

## PROD-003 Order defaults

- Status: Approved (2026-12-25).
- Context: values the brief and dataset do not specify.
- Alternatives: approve; approve with no fees; change individual values.
- Selected: straight-line distance, 20 km/h, city-centre default address; flat delivery fee plus 5% tax; cancel before PREPARING; about 30 s per simulated stage; simulated cash; Jain means jain_friendly is true.
- Reason: owner accepted. Risks: illustrative values; the fee amount is proposed in the system design.

## ENG-001 Version control

- Status: Approved (2026-12-25).
- Context: a public repository is required, created after the brief unlocked.
- Alternatives: local git now; public GitHub now; git at the end.
- Selected: local git now; ask again before creating or pushing to GitHub. Reason: owner accepted.

## ARCH-008 note: AWS check (2026-12-25, read-only)

- Account plan: FREE, ACTIVE, about 199.99 USD credits, expires 2027-06-09.
- Blocker: an organization service control policy explicitly denies EC2 reads (tried ap-south-1 and us-east-1). Other services were not tested.
- ARCH-008 stays selected but cannot be carried out until the policy allows EC2.

## ARCH-008 note 2: full region sweep (2026-12-25, read-only and dry runs)

- Supersedes the blocker in the note above: the policy allows ap-southeast-2 (Sydney). EC2, ECS, Lambda, RDS and Lightsail reads work there; 17 regions checked, EC2 denied in the other 16. No policy change is needed.
- Sydney has a default VPC with public subnets; dry-run launches of m7i-flex.large, c7i-flex.large and t4g.small passed.
- On-demand Linux, USD per hour: t4g.small 0.0212, c7i-flex.large 0.11072, m7i-flex.large 0.1197.
- An existing Lightsail server (2 GB, running), is unrelated and must not be touched. It may draw on the same credits.

## ARCH-009 Server size and region

- Status: Approved (2026-12-25).
- Context: about 11 containers; credits of about 199.99 USD; only Sydney is allowed by policy.
- Alternatives: t4g.small, c7i-flex.large, m7i-flex.large.
- Selected: one m7i-flex.large in ap-southeast-2, created on Saturday 2026-12-26 for the first deployment.
- Reason: owner accepted the recommendation. Trade-offs and risks: roughly 94 USD a month from credits; must be stopped after judging.

## ARCH-010 System design

- Status: Approved (2026-12-25).
- Context: docs/SYSTEM_DESIGN.md, including the items marked (new).
- Selected: the design as written. A detailed implementation plan follows before any code.

## PLAN-001 Implementation plan

- Status: Approved (2026-12-25).
- Context: end-to-end plan to meet the Sunday deadline.
- Alternatives: the options offered in the planning interview.
- Selected: warm food-app look with Tailwind and shadcn/ui; bonuses SSE tracking, Hinglish, preference memory and time of day (after mandatory work, no voice); conversations saved and auto-deleted after 30 days; safety-first testing; JSON logs, correlation ids and health checks; free DNS name with automatic TLS; opening hours fixed at 19:30 IST on the live server and disclosed; one pinned model per eval run; small commits on main with the first public push after the first deployment; prompt.md stays out of the repository.
- Also approved: snake_case tool arguments (replaces camelCase in SYSTEM_DESIGN.md); budget and allergens optional in the eval token request; dishes outside the user's city viewable but not orderable; no refresh tokens; unsafe dishes hidden from menus with a count; eval and MCP paths on both the server and Vercel URLs.
- Risks: see the plan's risk table.

## ENG-002 Implementation choices made while building

- Status: Implemented (2026-12-25). Small choices, reported to the owner.
- Plain SQL migrations with the Drizzle query builder, so drizzle-kit is not needed.
- Node 26 built-ins for Argon2id and for running TypeScript directly, so there is no build step and no native module.
- One parameterised Dockerfile for all services instead of one file each.
- The dataset importer lives inside the catalog service, which owns those tables.

## SAFE-004 How Genie confirms orders

- Status: Implemented (2026-12-25). Stricter than the approved plan, reported to the owner.
- Context: the plan offered `place_order` to the model when the newest message was a clear yes.
- Selected: the model is never offered `place_order`. Code calls it, only when a question it asked is still open and the next message is the Confirm button or a whole-message yes. The same applies to `allow_over_budget` and `replace_cart`, which are stripped from model tool calls. Order summaries and these questions are written by code.
- Reason: no prompt or injected text can place an order or claim consent.
- Trade-offs: replies such as "ok" or "yes, and add a drink" do not count; the user is asked again.

## ENG-003 Genie models

- Status: Implemented (2026-12-25).
- Context: free tiers only. Six sample intents were run per candidate, paced for rate limits.
- Alternatives: gemini-2.5-flash (5 of 6 passed), Groq openai/gpt-oss-120b (only 1 of 6 ran: token-per-minute limit, and it sends null for optional arguments).
- Selected: gemini-3.5-flash-lite (6 of 6, no safety violations), with gpt-oss-120b as the fallback on the live server. Evaluation runs use the primary only.
- Risks: the free tier allows 15 requests a minute, so a few simultaneous users will push traffic to the fallback.

## ENG-004 A third model on Cloudflare Workers AI

- Status: Approved (2026-12-25).
- Context: both free tiers in use have low limits, so a busy spell could leave Genie with no model.
- Selected: Cloudflare Workers AI `@cf/openai/gpt-oss-120b` as a third model, tried after Gemini and Groq. It is called through the OpenAI-compatible API, which refuses `content: null` on a message that only calls a tool, so that is sent as an empty string. Evaluation runs still use the primary only.
- Reason: a separate free allowance (10,000 Neurons a day) for the model already used as the fallback.
- Trade-offs: one more dependency and two more secrets. When the first two both fail, a turn can wait up to 40 seconds before the third is asked.

## SAFE-005 Allergies and budgets said in chat

- Status: Implemented (2026-12-25), after an external review.
- Context: an allergy mentioned only in chat was applied to searches only if the model remembered, and never to the cart or the order.
- Selected: Genie reads allergies from every user message in the conversation with fixed patterns. It adds them to searches, takes a matching dish straight back out of the cart, and refuses to open a confirmation for an order that contains one. An allergy the menu data has no tag for stops adding and ordering.
- Reason: an allergy must not depend on a model's memory.
- Trade-offs: patterns can miss unusual wording, and err towards excluding more. It covers Genie only; the profile is still the only thing enforced for every client.

## SAFE-006 The check-out button does not ask the model

- Status: Implemented (2026-12-25).
- Context: in the browser test the model answered "Check out my cart" by describing the cart, so no confirmation appeared.
- Selected: the button sends a `checkout` action, and code calls `preview_order` and writes the summary.
- Reason: a button should always do what it says, and it costs no model call.

## SAFE-007 Check what Genie says instead of retrieving more (no vector RAG)

- Status: Implemented (2026-12-25), approved by the owner.
- Context: two evaluation runs showed wrong statements made while the right data was at hand, such as advising users to save an allergy already saved, or giving a dish that was not asked for without saying so.
- Selected: code holds back any sentence from the model that states a price or numbered restaurant name it was never told, or that advises saving an already saved allergy. Code adds a line to the order summary when the dishes are not what was asked for. Menu search also matches kinds of food (dessert, meetha, spicy, jain).
- Alternative not taken: retrieval over dish and restaurant descriptions. Facts already come from tool calls, and descriptions are restaurant-written text that is deliberately never sent to a model.
- Trade-offs: a true figure the model worked out itself (such as money left under a budget) is also held back. Restaurant names are recognised by this dataset's "Name 12" form. The food words are a fixed list.
