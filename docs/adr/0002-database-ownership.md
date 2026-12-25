# 2. One PostgreSQL instance with a schema and role per service

Status: accepted, 2026-12-25. See ARCH-004 in [the decision log](../DECISION_LOG.md).

## Context

Each service must own its data, on a budget of one server. Alternatives were a database server per service or a
document store.

## Decision

One instance; one schema and login role per owner; no cross-schema queries or foreign keys. Redis holds only
rate-limit counters and order events.

## Consequences

Ownership is enforced by the database itself and a schema can move to its own instance later. The instance is a
shared point of failure.
