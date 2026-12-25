# 3. Opaque tokens outside, short-lived signed tokens inside

Status: accepted, 2026-12-25. See ARCH-006 in [the decision log](../DECISION_LOG.md).

## Context

MCP clients send one bearer token from `/api/eval/token`. Services must never take a user id from a caller. The
alternatives were a long-lived JWT everywhere or a full OAuth 2.1 server.

## Decision

External tokens are random, stored hashed and revocable. Gateway, MCP and agent exchange them for an EdDSA JWT
valid for 60 seconds; services take the user id only from it.

## Consequences

A leaked internal token is useless within a minute and logout works at once. Every external request costs one
identity lookup, and clients that only speak OAuth need a bridge.
