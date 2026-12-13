const currencyFormatter = new Intl.NumberFormat(
  "en-IN",
  {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }
);

export const formatCurrency = (
  amount: number
): string => {
  return currencyFormatter.format(amount);
};