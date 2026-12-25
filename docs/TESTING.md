# Testing

Safety rules are tested first; there is no coverage target.

| Command                 | What it covers                                                                                                                                               | Needs                     |
| ----------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------- |
| `pnpm lint`             | Biome formatting and lint                                                                                                                                    |                           |
| `pnpm typecheck`        | every package                                                                                                                                                |                           |
| `pnpm test`             | unit tests: vocabulary, diet and allergen rules, charges, hours, lifecycle, Genie's gates, model fallback, the evaluation judge                              |                           |
| `pnpm test:integration` | the running platform: contracts, ordering, confirmation abuse, guardrails, Genie over MCP                                                                    | the stack                 |
| `pnpm test:e2e`         | sign up, cart, confirm with Genie by typing and by voice, order updates, a new chat, a friend joining a shared order; cross-site refusal; desktop and mobile | the stack                 |
| `pnpm eval`             | the sample requests with a real model                                                                                                                        | the stack and a model key |

For integration tests start the stack with `ORDER_STAGE_SECONDS=2 EVAL_TOKENS_PER_MINUTE=1000`.
Against a slower stack set `DELIVERY_WAIT_MS` (for example `180000`), and `TWIGGY_URL` to test a
remote server. For the browser test, `WEB_URL` points it at a deployed web app.

## Adversarial cases covered

Invented, foreign, reused, stale and changed-profile confirmation ids; twenty simultaneous orders;
allergen and diet additions by id; an unverifiable allergen; closed and out-of-city restaurants;
over-budget approval and its withdrawal; internal endpoints from outside; restaurant descriptions not
reaching a client; a model that tries to order or consent by itself; vague replies to a
confirmation; an allergy mentioned only in chat; an assistant’s order waiting for approval, and its token refused everywhere but MCP.

Genie's gate tests use a fake model, so they do not depend on how a real one behaves.

## Not covered

No load test. The MCP server has been used from Claude Code and the Inspector; Claude Desktop and Cursor have
not been tried. The CI workflow is written
but has not run, because the repository is not published yet.
