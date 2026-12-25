# 1. Separate services for cart, order and delivery

Status: accepted, 2026-12-25. See ARCH-003 and ARCH-005 in [the decision log](../DECISION_LOG.md).

## Context

The project set out to use separate services. Placing an order must check the cart, the confirmation and create the order
without errors or duplicates. A combined cart-and-order service would have made that one database transaction and
was recommended for the short schedule; the owner chose the full split.

## Decision

Gateway, identity, catalog, cart, order, delivery, MCP, agent and web are separate processes. Order placement
crosses cart and order with a claim on the confirmation, a version lock on the cart and an outbox entry.

## Consequences

Services can fail and be changed independently. The price is a consistency protocol with its own failure cases,
which the integration tests exercise, and more moving parts to run on one server.
