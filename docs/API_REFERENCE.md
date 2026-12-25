# API reference

Base URL: the server (`https://3-105-143-132.sslip.io`) or `http://127.0.0.1:8080` locally.
Request and response shapes are the Zod schemas in `packages/contracts`; each service also serves
its own OpenAPI document at `/openapi.json` inside the network.

Amounts are rupees with up to two decimals. Authenticated calls send `Authorization: Bearer <token>`.

## Errors

```json
{ "code": "BUDGET_EXCEEDED", "message": "…", "details": {}, "request_id": "…" }
```

| Status   | Codes                                                                                                                                                                                                                                   |
| -------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 400      | `VALIDATION_FAILED`, `UNKNOWN_CITY`                                                                                                                                                                                                     |
| 401      | `UNAUTHENTICATED`, `INVALID_CREDENTIALS`                                                                                                                                                                                                |
| 403      | `FORBIDDEN`                                                                                                                                                                                                                             |
| 404      | `NOT_FOUND` (also for another user's ids)                                                                                                                                                                                               |
| 409      | `EMAIL_TAKEN`, `DIFFERENT_RESTAURANT`, `CART_LOCKED`, `CART_CHANGED`, `CONFIRMATION_USED`, `ORDER_NOT_CANCELLABLE`, `INVALID_TRANSITION`, `CONVERSATION_BUSY`                                                                           |
| 422      | `ALLERGEN_CONFLICT`, `ALLERGEN_UNVERIFIABLE`, `DIET_CONFLICT`, `RESTAURANT_CLOSED`, `OUT_OF_CITY`, `BUDGET_EXCEEDED`, `CART_EMPTY`, `CONFIRMATION_INVALID`, `APPROVAL_REQUIRED`, `CONFIRMATION_EXPIRED`, `HIGH_VALUE_APPROVAL_REQUIRED` |
| 429      | `RATE_LIMITED` (with `Retry-After`)                                                                                                                                                                                                     |
| 500, 503 | `INTERNAL`, `UPSTREAM_UNAVAILABLE`                                                                                                                                                                                                      |

## Rate limits, per client address per minute

| Endpoints                 | Limit                         |
| ------------------------- | ----------------------------- |
| `/api/eval/token`         | 60 (`EVAL_TOKENS_PER_MINUTE`) |
| `/api/auth/*` (each)      | 20                            |
| other `/api/*` and `/mcp` | 600                           |
| `/agent/*`                | 60                            |

## Open endpoints

| Method and path           | Body                                                      | Answer                         |
| ------------------------- | --------------------------------------------------------- | ------------------------------ |
| `GET /`                   |                                                           | what this address is           |
| `GET /health`             |                                                           | `{service, status, upstreams}` |
| `POST /api/eval/token`    | `{diet, allergens?, city, budget?}`                       | `{token}`                      |
| `POST /api/auth/register` | the above plus `{name, email, password}` (10+ characters) | `201 {token, expires_at}`      |
| `POST /api/auth/login`    | `{email, password}`                                       | `{token, expires_at}`          |
| `POST /api/auth/logout`   | bearer token                                              | `204`; the token stops working |

## Profile and addresses

| Method and path             | Body                                                                      |
| --------------------------- | ------------------------------------------------------------------------- |
| `GET /api/profile`          |                                                                           |
| `PATCH /api/profile`        | any of `{name, diet, allergens, city, budget}`; `budget: null` removes it |
| `GET /api/addresses`        |                                                                           |
| `POST /api/addresses`       | `{label, line, city, latitude?, longitude?, is_default?}`                 |
| `DELETE /api/addresses/:id` |                                                                           |

| Method and path                       | Result                                                       |
| ------------------------------------- | ------------------------------------------------------------ |
| `POST /api/profile/assistant-token`   | `201 {token, expires_at}`: a token that works only at `/mcp` |
| `DELETE /api/profile/assistant-token` | `204`; every connection token of the user stops working      |

A new default address also becomes the ordering city. Unknown allergens are kept and block ordering.

## Catalogue

| Method and path                 | Query                                                                                                                                                                               |
| ------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `GET /api/restaurants`          | `query, cuisine, veg_only, min_spice, max_spice, max_price, max_total, max_eta_minutes, min_rating, exclude_allergens` (comma separated), `include_closed, limit` (1–20, default 8) |
| `GET /api/restaurants/:id/menu` | `veg_only, min_spice, max_spice, max_price, exclude_allergens`                                                                                                                      |
| `GET /api/dishes/:id`           |                                                                                                                                                                                     |

Search and menu use the signed-in user's city, diet and allergens. Unsafe dishes are left out.

## Cart

| Method and path        | Body                                                                                     |
| ---------------------- | ---------------------------------------------------------------------------------------- |
| `GET /api/cart`        |                                                                                          |
| `POST /api/cart/items` | `{dish_id, quantity, mode: "add"\|"set", max_total?, allow_over_budget?, replace_cart?}` |
| `DELETE /api/cart`     |                                                                                          |

### Group orders

The host shares a link to their cart; signed-in friends add to it. A link lasts two hours and closes
when the cart is emptied or ordered.

| Method and path                                  | Who    | Body or result                                 |
| ------------------------------------------------ | ------ | ---------------------------------------------- |
| `POST /api/cart/group`                           | host   | new link `{link: {code, expires_at}}`          |
| `GET /api/cart/group`                            | host   | the open link, or `{link: null}`               |
| `DELETE /api/cart/group`                         | host   | stop sharing                                   |
| `GET /api/cart/group/:code`                      | anyone | restaurant, who added what, total              |
| `POST /api/cart/group/:code/items`               | friend | `{dish_id, quantity}`; 0 removes your own dish |
| `DELETE /api/cart/group-items/:friendId/:dishId` | host   | take out a friend's dish                       |

## Genie extras

`GET /agent/suggestions` returns the meal time, the local weather and dishes that can be ordered now.

## Orders

| Method and path                                       | Body or result                                            |
| ----------------------------------------------------- | --------------------------------------------------------- |
| `POST /api/orders/preview`                            | full summary and a `confirmation_id` valid for 10 minutes |
| `POST /api/orders`                                    | `{confirmation_id, approve_high_value?}` → `201` order    |
| `GET /api/orders`                                     | the latest 20 orders                                      |
| `GET /api/orders/:id`                                 | one order with status history                             |
| `POST /api/orders/:id/cancel`                         | before preparation only                                   |
| `GET /api/orders/events`                              | server-sent events for the user's status changes          |
| `GET /api/orders/approvals`                           | orders an outside assistant is waiting to place           |
| `POST /api/orders/approvals/:id/approve` or `/reject` | `204`                                                     |

## Genie

| Method and path                   | Body or result                                                                          |
| --------------------------------- | --------------------------------------------------------------------------------------- |
| `POST /agent/chat`                | `{conversation_id?, message, action?: "confirm"\|"decline"\|"checkout"}` → event stream |
| `GET /agent/conversations`        | the user's conversations                                                                |
| `GET /agent/conversations/:id`    | messages                                                                                |
| `DELETE /agent/conversations/:id` | `204`                                                                                   |

Stream events: `conversation`, `text`, `tool` (running, done or error), `result`, `pending` (a
yes-or-no question is open), `error`, `done` (model and token counts).

## Internal endpoints

Not reachable through the gateway: `/v1/internal/tokens/*` (identity), `/v1/internal/quote`
(catalog), `/v1/internal/cart/*` (cart), `/v1/internal/orders/*` (order).

## Web app paths

The browser calls `/api/auth/*`, `/api/twiggy/*` (profile, addresses, restaurants, dishes, cart,
orders) and `/api/genie/*`, which forward with the token from the cookie. `/api/eval/token` and `/mcp`
on the web address forward to the server for callers that bring their own token.
