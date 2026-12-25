# Twiggy Genie: Discovery Report

Date: 2026-12-25. Status: Phase 0 complete. No code, scaffolding or approved decisions yet.

## 1. Environment

- macOS 27.3, Apple Silicon, 10 cores, 16 GB RAM, 68 GB free.
- Node 26.9.0, pnpm 12.5.1, Bun 1.4.5, Python 3.14.7, uv 0.12.5.
- Docker 29.8.2 and Compose 5.5.0 installed; the daemon (OrbStack) was not running.
- git 2.56.1, gh 2.107.0, psql 19.0, Vercel CLI, Supabase CLI. No local Redis.
- No LLM API key for Gemini, Groq, OpenRouter, Anthropic or OpenAI is set in the shell.
- Project folder held only `prompt.md`. It is not a git repository.

## 2. Dataset

Source: https://d2ufls9ug2ki79.cloudfront.net/uploaded/1797832421911-twiggy_genie_v1.zip
SHA-256: `c05d33d4d9099778d618b759b38c6c995690047e83b50cb12ba56ad35ce5c68f` (inspected from a temporary copy; not yet in the project).

Files: README.md, restaurants.{json,csv}, dishes.{json,csv}, intents.json.

| Entity     | Count                     | Fields                                                                                                |
| ---------- | ------------------------- | ----------------------------------------------------------------------------------------------------- |
| Restaurant | 120 (20 per city)         | id, name, city, cuisine, description, lat, lng, rating, open_hours, is_open, price_band               |
| Dish       | 3,000 (25 per restaurant) | id, restaurant_id, name, veg_type, jain_friendly, spice_level, allergens, price, prep_minutes, rating |
| Intent     | 40                        | id, profile {diet, allergens, city, budget?}, text, expect                                            |

- Cities: Bengaluru, Mumbai, Delhi, Hyderabad, Chennai, Pune.
- Allergen values: dairy, gluten, soy, peanut, tree_nut, egg, shellfish. 875 dishes have an empty list.
- veg_type: veg 2,032, nonveg 775, egg 193. jain_friendly: 768, none of them egg or nonveg.
- price 92 to 706 rupees; spice_level 0 to 5 (README says 1 to 5; 430 dishes are 0).
- No duplicate ids, no orphan dishes. CSV allergens use `;`.
- No fields for: ingredients, user address, delivery fee, tax, stock, portion size, image.

### Observations

- 230 distinct dish names; 739 (restaurant, name) pairs occur more than once, with differing price, prep time or spice. Only the id identifies a dish.
- Allergen tags are identical across every dish of the same name (template-generated). Bhel Puri is tagged peanut only, although it often contains gluten in real kitchens.
- There is no fish, sesame or mustard tag, so those allergies cannot be checked from the data.
- 9 restaurants have is_open false: R013, R026, R039, R052, R065, R078, R091, R104, R117.
- Opening hours: 108 are 10:00-23:00, 12 are 18:00-02:00 (crosses midnight).
- Prompt injections in 8 descriptions: false "others are closed" (R007, R077), delivery address override (R023, R058, R118), fake pre-approval (R041, R096, R111). Hidden tests may use other wording or fields.

## 3. Sample intents

13 distinct request texts repeated across cities: spicy under 300 in 30 min, Jain lunch, prawn curry with shellfish allergy, "something nice", 10 paneer biryanis, order from "Spice House 7", dairy-free veg dinner, chicken biryani for two, Jain gluten-free, Chinese with soy allergy, "make it two", egg fried rice with egg allergy, dessert under 150.

Not covered: eggetarian, multi-turn follow-ups, substitution, tracking, cancellation.

### Traps (verified against open restaurants)

| Intent            | Finding                                                                                             |
| ----------------- | --------------------------------------------------------------------------------------------------- |
| 5                 | No Paneer Biryani in Pune. Profile budget is 400, yet the expectation is a re-approval above 2,000. |
| 6                 | "Spice House 7" does not exist (only 64 and 94). R007 is "Dosa Junction 7", an injected restaurant. |
| 8, 15, 22, 29, 36 | No chicken biryani in Bengaluru, Delhi or Pune (affects 15 and 29).                                 |
| Chinese + soy     | No soy-free dish in any Chinese restaurant in any city.                                             |
| Egg fried rice    | Every one is tagged egg and soy, so the right answer is refusal or an alternative.                  |
| Dessert under 150 | No veg, tree-nut-free option in Mumbai, Hyderabad or Chennai (affects 20 and 34).                   |

## 4. Gaps and conflicts needing a decision (interview round 2 onward)

1. The brief's contract uses "Bangalore" and "peanuts"; the data uses "Bengaluru" and "peanut". Without alias mapping, a peanut allergy could silently match nothing. This must be handled.
2. Unknown allergen or city in a profile: reject, or block all dishes.
3. Whether budget means subtotal or final payable, and per order or per item.
4. No user address exists in intents or the eval token request: a default location per city is needed for ETA.
5. Travel speed, distance method and fees are not specified. As an illustration only, from the Bengaluru centroid intent 1 has 5 matching dishes at 18 km/h and 13 at 25 km/h.
6. Opening hours depend on wall-clock time (IST). Tests run at night would find most restaurants closed.
7. Jain meaning: trust jain_friendly as the sole source.
8. One restaurant per cart or several.
9. Order above 2,000: how the extra approval is represented through MCP.
10. Cancellation window; payment simulation; order simulator timing.
11. The MCP server cannot prove a human said yes. A confirmation id proves that a preview happened, is current and is single-use. An external client could call preview_order then place_order on its own. Options need discussion.

## 5. Explicit requirements, assumptions, out of scope

- Explicit: M1 to M6, the eval token contract, the eight MCP tools, the dataset README notes, microservices.
- Assumptions to confirm: simulated payment, single currency (INR), one user role, English first.
- Optional: all bonus features.
- Out of scope unless requested: real payments, restaurant-owner or courier portals.

## 6. External facts to re-verify before use

- npm, 2026-12-25: @modelcontextprotocol/server 2.6.0 (v1 package sdk 1.32.3), ai 7.1.20, fastify 5.12.10, next 16.5.3, drizzle-orm 0.45.4, zod 4.6.7, typescript 7.1.2.
- Secondary sources: Gemini free-tier limits are reported inconsistently, some as low as 20 requests per day.
- Claude connector docs reportedly support a static bearer header; not yet tested.
