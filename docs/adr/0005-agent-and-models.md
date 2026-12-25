# 5. Genie uses the public MCP tools, with a chain of free models

Status: accepted, 2026-12-25. See ARCH-007, ENG-003 and ENG-004 in [the decision log](../DECISION_LOG.md).

## Context

Genie and external assistants should behave the same, and there is no money for a paid model.

## Decision

Genie reaches commerce only through the MCP server, with the user's token, using the Vercel AI SDK. The models are
Gemini, then Groq, then Cloudflare Workers AI, each tried only if the one before fails before answering.
Evaluation runs use the first only.

## Consequences

One set of rules serves both kinds of client, at the cost of an extra hop. Free tiers limit throughput, and
behaviour can differ when a later model answers.
