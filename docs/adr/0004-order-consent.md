# 4. Consent is enforced in code

Status: accepted, 2026-12-25. See SAFE-003 to SAFE-006 in [the decision log](../DECISION_LOG.md).

## Context

An order costs money and may involve an allergy. A prompt can be overridden by injected text or a model mistake.

## Decision

Ordering needs a single-use confirmation id bound to the user, cart and profile. Genie's model is never offered
`place_order` or any consent flag; code acts only on a button or a whole-message yes to a question code wrote.
The check-out button and allergy checks do not involve the model.

## Consequences

No text can make Genie place an order. Replies such as "ok, and add a drink" are not taken as consent, so users
are sometimes asked again. External MCP clients are asked to get a yes, which the server cannot check.
