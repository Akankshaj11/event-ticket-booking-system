export type PromoDiscountType = "PERCENT" | "FLAT";

export interface PromoRule {
  code: string;
  type: PromoDiscountType;
  /** Percentage (0–100) for PERCENT, or integer paise for FLAT */
  value: number;
  description: string;
}

const PROMO_RULES: Record<string, PromoRule> = {
  EVENTLY10: {
    code: "EVENTLY10",
    type: "PERCENT",
    value: 10,
    description: "10% off ticket subtotal",
  },
  WELCOME20: {
    code: "WELCOME20",
    type: "PERCENT",
    value: 20,
    description: "20% off ticket subtotal",
  },
  SAVE100: {
    code: "SAVE100",
    type: "FLAT",
    value: 10000, // ₹100.00 in paise
    description: "₹100 off your booking",
  },
};

export interface AppliedPromo {
  code: string;
  discountPaise: number;
  finalTotalPaise: number;
}

export const applyPromoCode = (
  subtotalPaise: number,
  rawCode: string
): AppliedPromo | null => {
  const normalizedCode = rawCode.trim().toUpperCase();
  const rule = PROMO_RULES[normalizedCode];

  if (!rule) {
    return null;
  }

  const rawDiscount =
    rule.type === "PERCENT"
      ? Math.floor((subtotalPaise * rule.value) / 100)
      : rule.value;

  const discountPaise = Math.max(0, Math.min(rawDiscount, subtotalPaise));

  return {
    code: rule.code,
    discountPaise,
    finalTotalPaise: subtotalPaise - discountPaise,
  };
};
