# 6. One virtual machine for the backend, Vercel for the web app

Status: accepted, 2026-12-25. See ARCH-008 and ARCH-009 in [the decision log](../DECISION_LOG.md).

## Context

Hidden tests need a responsive public endpoint, at no cost. Free sleeping tiers risk timeouts.

## Decision

Docker Compose on one EC2 `m7i-flex.large` in Sydney, funded by account credits, behind Caddy with automatic TLS;
the Next.js app on Vercel.

## Consequences

Simple to run and to roll back. It is one server, a release takes it down for about a minute, and it must be
stopped after judging.
