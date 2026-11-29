/** "₹15,000", "$2,500": the reward as people expect to read it. */
export function formatReward({ amount, currency }: { amount: number; currency: string }) {
  try {
    return new Intl.NumberFormat("en-IN", { style: "currency", currency, maximumFractionDigits: 0 }).format(amount);
  } catch {
    return `${amount.toLocaleString("en-IN")} ${currency}`;
  }
}
