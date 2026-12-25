# Security

What protects the platform, and where. Threats and what is left open are in
[THREAT_MODEL.md](THREAT_MODEL.md).

## Identity

- Passwords: Argon2id (19 MiB, 2 passes). A login for an unknown email does the same work as for a
  known one.
- External tokens: 32 random bytes, stored only as SHA-256, expire after 7 days, revoked by logout.
- A connection token for an outside assistant works only at the MCP server: identity refuses to
  exchange it for anyone else. Its orders need approval from a signed-in user, which it cannot give.
- Internal tokens: EdDSA JWTs valid for 60 seconds with a fixed issuer and audience. A service takes
  the user id only from a verified JWT.
- Service credentials: compared in constant time; internal endpoints accept only the named service.

## Authorisation

Every query for a cart, order, confirmation, address or conversation includes the user id. Another
user's id is answered as "not found".

## Input

Every request is validated against a schema. Bodies are limited to 256 KiB. Database access uses
parameterised queries.

## Food safety and spending

- Diet, allergen, city, opening-hours and availability rules exist once, in catalog. Cart and order
  ask for a quote and refuse if catalog cannot answer.
- Adding, previewing and placing all check again.
- An allergy the data has no tag for blocks ordering instead of being ignored.
- Orders need a single-use confirmation; above ₹2,000 a second approval.

## The model

The model is not trusted. See the agent section of [ARCHITECTURE.md](../ARCHITECTURE.md): it cannot
place orders, cannot set consent flags, never sees confirmation ids, and summaries are written by
code. Restaurant descriptions never reach it.

## Web app

- The token is in an `httpOnly`, `SameSite=Lax` cookie, `Secure` in production; page scripts cannot
  read it.
- Writes must carry an `Origin` matching the site.
- Only listed API paths are forwarded.
- `X-Content-Type-Options`, `X-Frame-Options: DENY` and `Referrer-Policy: same-origin` are set; the
  server adds HSTS.

## Infrastructure and secrets

- Only Caddy (80, 443) is public; SSH is limited to one address.
- Each service has its own database role limited to its schema.
- Containers run as an unprivileged user, with memory limits.
- Secrets live in `.env` files that are never committed; the server's is mode 600.
- Logs redact authorisation headers, cookies, passwords and tokens, and omit query strings.

## Privacy

Conversations are deleted 30 days after last use, and users can delete them earlier. Chat text is
sent to the model providers (Google, and Groq or Cloudflare when the first fails), whose free tiers
may retain it. Do not enter anything sensitive.

## Reporting

Report a problem privately to the repository owner rather than in a public issue.
