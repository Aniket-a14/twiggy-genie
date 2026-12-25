# Deployment

## Current server

| Item           | Value                                                            |
| -------------- | ---------------------------------------------------------------- |
| Region         | ap-southeast-2 (Sydney)                                          |
| Instance       | m7i-flex.large, 30 GB encrypted disk                             |
| Fixed IP       | 3.105.143.132                                                    |
| Public address | https://3-105-143-132.sslip.io                                   |
| Security group | 80 and 443 open, 22 from the owner only                          |
| Created        | 2026-12-25                                                       |
| Web app        | https://twiggy-genie-orpin-nu.vercel.app (Vercel, region `syd1`) |

## Shape

One Ubuntu server runs the whole Compose stack. Caddy is the only process reachable from outside
(ports 80 and 443) and obtains the TLS certificate. The web app runs on Vercel and talks to the
server's public address. SSH is limited to the owner's IP address.

## First deployment

1. Create the server with a fixed IP address and a security group allowing 80 and 443 from anywhere
   and 22 from one address.
2. Copy `scripts/deploy/provision.sh` to it and run it with `sudo`.
3. On a local machine, create the server's secrets: run `pnpm env:init` in an empty copy of the
   repository, then set these values in that `.env`:
   - `SITE_ADDRESS`: the public host name, for example `203-0-113-7.sslip.io`
   - `OPENING_HOURS_CLOCK=19:30`
   - the model provider, model names and keys. An optional third model on Cloudflare needs
     `LLM_BACKUP_PROVIDER=cloudflare`, `LLM_BACKUP_MODEL=@cf/openai/gpt-oss-120b`,
     `CLOUDFLARE_ACCOUNT_ID` and a `CLOUDFLARE_API_TOKEN` with Workers AI permission
4. Copy that file to `/opt/twiggy/.env` with mode 600. It is never committed.
5. Deploy: `scripts/deploy/deploy.sh ubuntu@<address> <ssh key>`.
6. Check `https://<host>/health`, request a token from `/api/eval/token`, and connect an MCP client
   to `https://<host>/mcp`.

Database passwords are applied when the database is first created. Changing them in `.env` later
does not change the database.

## Later releases and rollback

`deploy.sh` ships the committed code into `/opt/twiggy/releases/<commit>`, builds it there, and
points `/opt/twiggy/current` at it once every service is healthy. Data lives in named volumes and
survives releases. To roll back, run `release.sh` from an older release folder:

```sh
sh /opt/twiggy/releases/<commit>/scripts/deploy/release.sh /opt/twiggy/releases/<commit>
```

Migrations only move forward, so rolling back code does not undo a schema change.

A release recreates the containers, including the database, so the service is unavailable for about
a minute. Do not deploy while it is being assessed.

## Web app

Vercel project `twiggy-genie` with root directory `apps/web` and these production variables:

- `GATEWAY_URL`: `https://<host>`
- `ENABLE_EXPERIMENTAL_COREPACK`: `1`, so Vercel uses the pnpm version the repository pins

It also serves `/mcp` and `/api/eval/token`. Route handlers forward them to the server, because
Vercel rewrites refused the `sslip.io` address (`DNS_HOSTNAME_RESOLVED_PRIVATE`).

The project is connected to the GitHub repository, so a push to `main` builds and deploys the web
app. The server is not part of that: deploy it first when a change needs both. To deploy the web app
by hand, export the committed code into an empty folder and deploy from there:

```sh
git archive HEAD | tar -x -C <empty folder>
cd <empty folder>
vercel link --yes --project twiggy-genie --scope <team>
vercel deploy --prod --yes --scope <team>
```

## Backups

`backup.sh` runs daily from cron, writes a compressed dump to `/opt/twiggy/backups` and keeps seven
days. The dumps stay on the same server, so they protect against a bad change, not a lost server.

## After judging

The live links have to stay up until 31 January 2027. After that date, stop or terminate the server
and release the fixed IP address. A fixed IP can be charged for even while the server is stopped.
