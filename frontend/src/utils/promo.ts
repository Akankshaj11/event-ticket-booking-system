export interface PromoRule {
  code: string;
  type: "PERCENT" | "FLAT";
  /** Percentage (0–100) for PERCENT, or integer paise for FLAT */
  value: number;
  label: string;
}

const PROMO_RULES: Record<string, PromoRule> = {
  EVENTLY10: {
    code: "EVENTLY10",
    type: "PERCENT",
    value: 10,
    label: "10% off",
  },
  WELCOME20: {
    code: "WELCOME20",
    type: "PERCENT",
    value: 20,
    label: "20% off",
  },
  SAVE100: {
    code: "SAVE100",
    type: "FLAT",
    value: 10000,
    label: "₹100 off",
  },
};

export interface EventPromoConfig {
  code?: string;
  discount?: number;
}

export interface PromoPreview {
  code: string;
  label: string;
  discountAmount: number;
  finalAmount: number;
}

/**
 * Formats a rupee amount cleanly for promo copy (e.g. 100 -> "100", 99.5 -> "99.50").
 */
export const formatPromoRupees = (amount: number): string =>
  Number.isInteger(amount) ? String(amount) : amount.toFixed(2);

/**
 * Computes the automatic percentage discount for an event matching backend integer-paise math.
 */
export const calculateEventDiscountAmount = (
  subtotalRupees: number,
  discountPercent?: number
): number => {
  if (!discountPercent || discountPercent <= 0 || subtotalRupees <= 0) {
    return 0;
  }

  const subtotalPaise = Math.round(subtotalRupees * 100);
  const discountPaise = Math.floor(
    (subtotalPaise * Math.round(discountPercent * 100)) / 10000
  );

  return Math.max(0, Math.min(discountPaise, subtotalPaise)) / 100;
};

/**
 * Computes a promo discount preview matching the backend's integer-paise math.
 * Checks the event-specific promo code first, then falls back to global codes.
 */
export const previewPromoCode = (
  subtotalRupees: number,
  rawCode: string,
  eventPromo?: EventPromoConfig
): PromoPreview | null => {
  const normalizedCode = rawCode.trim().toUpperCase();
  const subtotalPaise = Math.round(subtotalRupees * 100);

  if (
    eventPromo?.code &&
    eventPromo.discount !== undefined &&
    eventPromo.discount > 0 &&
    normalizedCode === eventPromo.code.trim().toUpperCase()
  ) {
    const promoPaise = Math.round(eventPromo.discount * 100);
    const discountPaise = Math.max(0, Math.min(promoPaise, subtotalPaise));

    return {
      code: eventPromo.code.trim().toUpperCase(),
      label: `Rs. ${formatPromoRupees(eventPromo.discount)} off`,
      discountAmount: discountPaise / 100,
      finalAmount: (subtotalPaise - discountPaise) / 100,
    };
  }

  const rule = PROMO_RULES[normalizedCode];

  if (!rule) {
    return null;
  }

  const rawDiscountPaise =
    rule.type === "PERCENT"
      ? Math.floor((subtotalPaise * rule.value) / 100)
      : rule.value;
  const discountPaise = Math.max(0, Math.min(rawDiscountPaise, subtotalPaise));

  return {
    code: rule.code,
    label: rule.label,
    discountAmount: discountPaise / 100,
    finalAmount: (subtotalPaise - discountPaise) / 100,
  };
};
