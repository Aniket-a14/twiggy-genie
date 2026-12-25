export const DELIVERY_FEE_PAISE = 3_000;
const TAX_PERCENT = 5;

export interface Charges {
  subtotal: number;
  deliveryFee: number;
  tax: number;
  total: number;
}

/** All amounts in paise. */
export function charge(subtotal: number): Charges {
  const deliveryFee = subtotal > 0 ? DELIVERY_FEE_PAISE : 0;
  const tax = Math.round((subtotal * TAX_PERCENT) / 100);
  return { subtotal, deliveryFee, tax, total: subtotal + deliveryFee + tax };
}
