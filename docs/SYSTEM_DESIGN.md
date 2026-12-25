# System Design

Status: **Approved 2026-12-25.** Items marked (new) were introduced here and approved with the design.

## 1. Processes

| Service  | Owns                                  | Notes                                                  |
| -------- | ------------------------------------- | ------------------------------------------------------ |
| gateway  | nothing                               | only public entry: /api/_, /mcp, /agent/_; rate limits |
| identity | users, profiles, addresses, tokens    | issues /api/eval/token                                 |
| catalog  | restaurants, dishes                   | search, ETA, hours, eligibility rules                  |
| cart     | carts                                 | versioned; one restaurant                              |
| order    | confirmations, orders, status history | only writer of order state                             |
| delivery | nothing                               | drives status through the order API                    |
| mcp      | nothing                               | 8 tools, no business rules                             |
| agent    | conversations                         | Genie; reaches commerce only through MCP               |
| web      | nothing                               | Next.js on Vercel                                      |

Postgres: one instance, one schema and role per owner. Redis (new): rate limits and order events. Postgres stays the source of truth; delivery finds due orders by polling the order API, so a lost event only delays a screen update.

## 2. Identity and trust

- External token: 32 random bytes, stored as SHA-256, expires in 7 days (new).
- gateway/mcp ask identity to exchange it for an EdDSA JWT valid for 60 s. Services verify it and take the user id only from it.
- Every row lookup is scoped by user id; a foreign id returns "not found".

## 3. Safety rules

- catalog is the single owner of diet, allergen and availability rules (`POST /v1/internal/quote`). cart and order call it and fail closed if it is unreachable.
- Restaurant descriptions are stored but never returned by any API or tool, so they never reach a model (new).
- Money is integer paise. Total = food + 30 rupee delivery fee (new) + 5% tax on food.
- Budget: the stricter of profile budget and a request limit (`max_total` on the cart). Exceeding it needs an explicit `allow_over_budget` (new). Above 2,000 also needs `approve_high_value` at place_order.
- An external client can set those approval fields itself. Genie only sets them after the user agrees.

## 4. Order placement across cart and order

1. preview_order: order reads the cart and its version, re-checks eligibility, hours and budget, stores a hashed confirmation id with user, cart version, snapshot and total; 10 minute expiry (new).
2. place_order: atomically move the confirmation PENDING to CLAIMED (user, expiry checked).
3. cart locks only if the version is unchanged; mutations are refused while locked; the lock expires.
4. Re-check eligibility, profile, hours and total.
5. In one transaction insert the order (unique on confirmation id) and mark the confirmation USED.
6. cart is cleared by an idempotent call, retried until it succeeds.
   Any failure before step 5 releases the lock and the claim. A stale claim expires.

## 5. Lifecycle and ETA

PLACED > ACCEPTED > PREPARING > OUT_FOR_DELIVERY > DELIVERED; CANCELLED only from PLACED or ACCEPTED. Transitions are conditional updates.
ETA minutes = max prep_minutes in cart + ceil(haversine km / 20 * 60).

## 6. MCP tools

| Tool                                                                                               | Main input                                                                                                                     |
| -------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| search_restaurants                                                                                 | query?, cuisine?, veg_only?, min_spice?, max_spice?, max_price?, max_total?, max_eta_minutes?, min_rating?, exclude_allergens? |
| get_menu                                                                                           | restaurant_id, veg_only?, min_spice?, max_spice?, max_price?, exclude_allergens?                                               |
| add_to_cart                                                                                        | dish_id, quantity, mode (add or set), max_total?, allow_over_budget?, replace_cart?                                            |
| view_cart                                                                                          | none                                                                                                                           |
| preview_order                                                                                      | none                                                                                                                           |
| place_order                                                                                        | confirmation_id, approve_high_value?                                                                                           |
| track_order                                                                                        | order_id                                                                                                                       |
| cancel_order                                                                                       | order_id                                                                                                                       |
| City, diet and allergens come from the profile. Errors are `{code, message, details, request_id}`. |

## 7. Agent

AI SDK with the MCP tools; Gemini first, then Groq, then Cloudflare Workers AI on failure. Step limit per turn. place_order is never offered to the model; code calls it when the user confirms the shown preview by button or an explicit yes in a new turn.

## 8. Layout

`apps/web`, `services/{gateway,identity,catalog,cart,order,delivery,mcp,agent}`, `packages/{contracts,service-kit}`, `scripts/`, `data/`, `tests/`, `docs/`, `infra/`.

## 9. Schedule

| When   | Target                                                |
| ------ | ----------------------------------------------------- |
| Fri 25 | foundation, identity, catalog, dataset import         |
| Sat 26 | cart, order, delivery, MCP, first deployment, agent   |
| Sun 27 | web, adversarial tests, evals, docs, final deployment |

## 10. Risks

- About 11 containers need more than a micro VM. Host region is ap-southeast-2; m7i-flex.large (8 GB) is approved.
- Free LLM limits may slow or block the 40-intent run.
- The full service split is tight for this schedule. Cut order if late: UI polish, extra contract tests, all bonuses.
