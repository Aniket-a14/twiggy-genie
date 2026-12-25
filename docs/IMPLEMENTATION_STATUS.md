# Implementation status

Updated 2026-12-25. "Verified" means it was run and observed, not only written.

| Phase | Item                                                                           | State                                                                                             |
| ----- | ------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------- |
| 1     | Workspace, contracts, service-kit, Compose, database roles                     | Verified locally                                                                                  |
| 1     | CI workflow                                                                    | Written, not yet run (no remote)                                                                  |
| 2     | Identity, catalog, dataset import (120 and 3,000 rows, re-run changes nothing) | Verified locally                                                                                  |
| 3     | Cart, order, delivery simulator                                                | Verified by integration tests                                                                     |
| 4     | Gateway and MCP server, eight tools                                            | Verified with the official MCP client (2026-07-28 and 2025-era)                                   |
| 4     | MCP Inspector, Claude Desktop or Cursor                                        | Inspector CLI added to cart and previewed on the live server; Claude Desktop and Cursor not tried |
| 5     | Deployment, public repository                                                  | Server deployed and verified (26 integration tests, 2026-12-25); repository not published         |
| 6     | Genie agent                                                                    | Running live with a real model                                                                    |
| 7     | Evaluation harness                                                             | Built; six-intent model trials run; full run pending                                              |
| 8     | Web app                                                                        | Built; browser journey being verified; not on Vercel yet                                          |
| 9     | Adversarial hardening, bonuses                                                 | Partly: safety cases are in the integration tests                                                 |
| 10    | README and documentation                                                       | Not started                                                                                       |

## Tests

`pnpm test` runs unit tests. `pnpm test:integration` needs the stack running with
`ORDER_STAGE_SECONDS=2 EVAL_TOKENS_PER_MINUTE=1000`. Against a slower stack, set `DELIVERY_WAIT_MS` (for example `180000` when
orders move every 30 seconds).
