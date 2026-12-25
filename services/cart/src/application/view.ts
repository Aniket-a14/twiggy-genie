import {
  type BlockReason,
  type CartSnapshot,
  type Eater,
  type Quote,
  toPaise,
  toRupees,
} from '@twiggy/contracts';
import type { StoredCart } from '../infrastructure/store.ts';

/** The stricter of the profile budget and the limit given for this order. */
export function spendingLimit(
  budget: number | null,
  requestLimitPaise: number | null,
): number | null {
  const limits = [budget === null ? null : toPaise(budget), requestLimitPaise].filter(
    (limit) => limit !== null,
  );
  return limits.length ? Math.min(...limits) : null;
}

/** What the user agreed to when they went over budget, and the budget they had then. */
export interface Approval {
  approvedTotalPaise: number | null;
  approvedLimitPaise: number | null;
}

export function overBudget(total: number, limit: number | null, approval: Approval) {
  const totalPaise = toPaise(total);
  if (limit === null || totalPaise <= limit) return false;
  const { approvedTotalPaise, approvedLimitPaise } = approval;
  const stillStands =
    approvedTotalPaise !== null &&
    totalPaise <= approvedTotalPaise &&
    // A lower limit set since then was never part of what they agreed to.
    approvedLimitPaise !== null &&
    limit >= approvedLimitPaise;
  return !stillStands;
}

export function budgetReason(total: number, limitPaise: number): BlockReason {
  return {
    code: 'BUDGET_EXCEEDED',
    message: `The total of ₹${total} is above the limit of ₹${toRupees(limitPaise)}`,
  };
}

/** The friend's name travels with the line. Their diet and allergies stay in the cart service. */
const addedBy = (eater: Eater | undefined) =>
  eater ? { added_by: { id: eater.id, name: eater.name } } : {};

export function emptyCart(version: number, profileVersion: number): CartSnapshot {
  return {
    version,
    profile_version: profileVersion,
    restaurant: null,
    items: [],
    subtotal: 0,
    delivery_fee: 0,
    tax: 0,
    total: 0,
    eta_minutes: null,
    delivery_address: null,
    spending_limit: null,
    can_order: false,
    problems: [],
  };
}

export function cartView(stored: StoredCart, quote: Quote): CartSnapshot {
  const limit = spendingLimit(quote.profile.budget, stored.requestLimitPaise);
  const problems = [...quote.blocked_by, ...quote.items.flatMap((item) => item.blocked_by)];
  if (limit !== null && overBudget(quote.total, limit, stored)) {
    problems.push(budgetReason(quote.total, limit));
  }
  return {
    version: stored.version,
    profile_version: quote.profile.version,
    restaurant: { id: quote.restaurant.id, name: quote.restaurant.name },
    items: quote.items.map(({ dish, quantity, line_total, blocked_by }, position) => ({
      dish_id: dish.id,
      name: dish.name,
      quantity,
      unit_price: dish.price,
      line_total,
      veg_type: dish.veg_type,
      jain_friendly: dish.jain_friendly,
      spice_level: dish.spice_level,
      allergens: dish.allergens,
      blocked_by,
      ...addedBy(stored.lines[position]?.eater),
    })),
    subtotal: quote.subtotal,
    delivery_fee: quote.delivery_fee,
    tax: quote.tax,
    total: quote.total,
    eta_minutes: quote.eta_minutes,
    delivery_address: quote.profile.delivery_location.label,
    spending_limit: limit === null ? null : toRupees(limit),
    can_order: problems.length === 0,
    problems: [...new Map(problems.map((problem) => [problem.message, problem])).values()],
  };
}
