# Threat model

**Assets:** users' accounts and profiles, their safety (allergens, diet), their money (orders), the
model quota, and the server.

**Untrusted:** every caller, every model reply, every MCP client, and the text in the dataset.

| Threat                                       | Defence                                                                                       | What remains                                                                                                                 |
| -------------------------------------------- | --------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| Prompt injection in a restaurant description | descriptions are never returned by any API or tool                                            | none through that path                                                                                                       |
| Injection in a dish or restaurant name       | names are length-limited, treated as data; the model cannot order or consent                  | it could mislead the wording of a reply                                                                                      |
| A model places an order by itself            | `place_order` is not offered to it; code calls it after a yes to its own question             | none in Genie                                                                                                                |
| An external MCP client orders without asking | connection token from the profile: MCP only, and each order waits for approval on the website | a client given an evaluation or login token is not held for approval                                                         |
| Guessed, stolen or replayed confirmation id  | random, hashed, user-bound, 10-minute, single use                                             | a client that leaks its own token and id                                                                                     |
| Cart changed between preview and place       | version check and lock, then a full re-check                                                  | none known                                                                                                                   |
| Double submission                            | claim step and unique constraint; 20 parallel calls make one order                            | none known                                                                                                                   |
| Allergic user served an unsafe dish          | enforced at add, preview and place; unknown allergens block                                   | dataset tags may be wrong; an allergy said only in chat may be worded in a way Genie misses, and other clients never hear it |
| One user reads another's data                | user id from the signed token only; scoped queries                                            | none known                                                                                                                   |
| Cross-site request on the web app            | SameSite cookie and Origin check                                                              | none known                                                                                                                   |
| Token theft from the browser                 | httpOnly cookie, no third-party scripts                                                       | a compromised device                                                                                                         |
| Password guessing                            | rate limit, Argon2id                                                                          | the limit is per address, and shared by web users                                                                            |
| Flooding the token endpoint or chat          | per-address rate limits, body limits                                                          | limits fail open if Redis is down; a distributed attack can exhaust the free model quota                                     |
| Forged internal request                      | only the gateway is exposed; internal paths are blocked there; JWT and service checks         | anyone with server access                                                                                                    |
| Secrets leaking                              | `.env` not committed, log redaction                                                           | model providers see chat text                                                                                                |
| Server loss or bad release                   | restart policies, daily dump, rollback script                                                 | **single server; backups stay on it**                                                                                        |

## Open items

- No alerting or monitoring beyond health checks and logs.
- Dependencies are pinned but not scanned automatically.
- Rate limits are weaker behind the web app, where many users share Vercel's addresses.
