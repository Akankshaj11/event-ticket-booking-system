export const rupeesToPaise = (amount: number): number => {
  return Math.round(amount * 100);
};

export const paiseToRupees = (amount: number): number => {
  return amount / 100;
};