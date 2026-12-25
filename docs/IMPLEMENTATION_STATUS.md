# Implementation status

Updated 2026-12-25. "Verified" means it was run and observed, not only written.

| Phase | Item                                                       | State                                                                       |
| ----- | ---------------------------------------------------------- | --------------------------------------------------------------------------- |
| 1     | Workspace, contracts, service-kit, Compose, database roles | Verified locally and on the server                                          |
| 1     | CI workflow                                                | Written, not yet run (no remote)                                            |
| 2     | Identity, catalog, dataset import                          | 120 and 3,000 rows loaded; re-run changes nothing                           |
| 3     | Cart, order, delivery simulator                            | Verified by integration tests, 29 of 29 on the live server                  |
| 4     | Gateway and MCP server, eight tools                        | Verified with the official MCP client and Inspector CLI                     |
| 4     | Claude Code, Claude Desktop or Cursor connection           | Claude Code verified; the other two not tried                               |
| 5     | Deployment                                                 | Server and web app live                                                     |
| 5     | Public repository                                          | Not published; waits for approval                                           |
| 6     | Genie agent                                                | Live with a real model                                                      |
| 7     | Evaluation harness                                         | Built; four full runs of 40, the latest 40 of 40                            |
| 8     | Web app                                                    | Live; order-slip design; browser tests 6 of 6 locally on desktop and mobile |
| 9     | Adversarial hardening                                      | External review findings fixed; safety cases in the tests                   |
| 9     | Bonuses (live tracking in chat, preference memory)         | Live tracking and voice ordering built; preference memory not built         |
| 10    | README, architecture, security and API documents, ADRs     | Written                                                                     |
| 10    | Demo script and walkthrough answers                        | Not written                                                                 |

## Tests

`pnpm test` runs unit tests. `pnpm test:integration` needs the stack running with
`ORDER_STAGE_SECONDS=2 EVAL_TOKENS_PER_MINUTE=1000`. Against a slower stack, set `DELIVERY_WAIT_MS` (for example `180000` when
orders move every 30 seconds).
