# Data model

One database, one schema per owner. The SQL is in each service's `migrations/` folder. Money is
stored as integer paise.

```mermaid
erDiagram
  users ||--|| profiles : has
  users ||--o{ addresses : has
  users ||--o{ tokens : has
  restaurants ||--o{ dishes : serves
  carts ||--o{ cart_items : holds
  confirmations |o--o| orders : creates
  orders ||--o{ order_items : contains
  orders ||--o{ status_history : records
  conversations ||--o{ messages : has
  conversations ||--o| pending_actions : awaits
```

`user_id` in the cart, order and agent schemas is not a foreign key: those services do not read the
identity tables.

| Schema   | Table             | Holds                                                                            |
| -------- | ----------------- | -------------------------------------------------------------------------------- |
| identity | `users`           | name, email, Argon2id password hash (null for evaluation users)                  |
|          | `profiles`        | diet, allergens, unverifiable allergens, city, budget, `version`                 |
|          | `addresses`       | label, line, city, coordinates; at most one default                              |
|          | `tokens`          | SHA-256 of each token, expiry, revocation, scope                                 |
| catalog  | `restaurants`     | the dataset fields, parsed opening hours                                         |
|          | `dishes`          | price, veg type, Jain flag, spice, allergens, preparation time                   |
|          | `import_runs`     | file checksums and import report                                                 |
| cart     | `carts`           | `version`, restaurant, stated limit, approved over-budget total, lock            |
|          | `cart_items`      | dish, quantity (1–50), order                                                     |
| orders   | `confirmations`   | hash of the id, user, cart and profile versions, total, status, expiry, approval |
|          | `orders`          | snapshot of charges, address, ETA, status; `confirmation_hash` is unique         |
|          | `order_items`     | snapshot of each item, so later catalogue changes do not alter an order          |
|          | `status_history`  | when each stage was reached                                                      |
|          | `outbox`          | "this cart was ordered", until the cart service confirms                         |
| agent    | `conversations`   | owner and title; deleted after 30 days without use                               |
|          | `messages`        | model messages, including tool calls and results                                 |
|          | `pending_actions` | the one yes-or-no question that is open, with its expiry                         |
|          | `tool_calls`      | tool, outcome, duration                                                          |
|          | `llm_usage`       | model, calls, tokens, duration                                                   |

## Concurrency

- **Cart:** each write names the version it read and fails if the cart has moved on or is locked.
- **Confirmation:** `PENDING → CLAIMED → USED`, each step a conditional update.
- **Order status:** updated only from the expected current status.
- **One order per confirmation:** enforced by a unique column as well as by code.

## Dataset

`data/raw` holds the official files, unchanged. The importer validates every record strictly, checks
references and checksums, records anything rejected or suspicious, and only rewrites changed rows.
The dataset's fields are described in `data/raw/README.md`.
