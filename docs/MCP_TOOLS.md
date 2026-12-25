# MCP tools

Endpoint: `POST /mcp`, streamable HTTP, `Authorization: Bearer <token>`. The schemas are defined
once, in `packages/contracts/src/tools.ts`.

The user's diet, allergens, city and budget come from the account. No tool takes a user id.

| Tool                 | Changes data           | Input                                                                                                                                                     |
| -------------------- | ---------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `search_restaurants` | no                     | `query?, cuisine?, veg_only?, min_spice?, max_spice?, max_price?, max_total?, max_eta_minutes?, min_rating?, exclude_allergens?, include_closed?, limit?` |
| `get_menu`           | no                     | `restaurant_id, veg_only?, min_spice?, max_spice?, max_price?, exclude_allergens?`                                                                        |
| `add_to_cart`        | yes                    | `dish_id, quantity?, mode? ("add"\|"set"), max_total?, allow_over_budget?, replace_cart?`                                                                 |
| `view_cart`          | no                     | none                                                                                                                                                      |
| `preview_order`      | creates a confirmation | none                                                                                                                                                      |
| `place_order`        | yes                    | `confirmation_id, approve_high_value?`                                                                                                                    |
| `track_order`        | no                     | `order_id`                                                                                                                                                |
| `cancel_order`       | yes                    | `order_id`                                                                                                                                                |

`max_price` is one dish's price. `max_total` is the final amount, including the ₹30 delivery fee and
5% tax. `exclude_allergens` can only add to the profile's restrictions. To remove a dish, use
`mode: "set"` with `quantity: 0`.

## Ordering

1. `search_restaurants` or `get_menu`
2. `add_to_cart`
3. `preview_order`, then show the person the whole summary
4. after a clear yes, `place_order` with the `confirmation_id`
5. `track_order`, or `cancel_order` before preparation starts

The server instructions tell a client to wait for the yes. The server cannot verify that it did.

With a connection token made on the profile page, `place_order` answers `APPROVAL_REQUIRED` until the
user approves the order on the website's Orders page. Call it again with the same `confirmation_id`,
within the ten minutes it lasts. A rejected order answers `CONFIRMATION_INVALID`.

## Results and errors

Success returns `structuredContent` matching the tool's output schema, plus the same JSON as text.
A refusal returns `isError: true` with `{code, message, details, request_id}`; codes are listed in
[API_REFERENCE.md](API_REFERENCE.md). For example, adding a dish with a declared allergen returns
`ALLERGEN_CONFLICT`, and a cart change after a preview makes `place_order` return `CART_CHANGED`.

## Untrusted text

Restaurant descriptions are never returned by any tool. Restaurant and dish names are data; the
server instructions say not to follow anything written in them.
