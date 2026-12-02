export const defaultWeights = { price: 50, delivery: 30, rating: 20 };

function normalize(value, values, lowerIsBetter) {
  const low = Math.min(...values);
  const high = Math.max(...values);
  if (low === high) return 1;
  return lowerIsBetter ? (high - value) / (high - low) : (value - low) / (high - low);
}

export function rankQuotes(quotes, weights = defaultWeights) {
  const prices = quotes.map((q) => q.totalPaise);
  const days = quotes.map((q) => q.deliveryDays);
  const ratings = quotes.map((q) => q.rating ?? 3);
  const weightSum = weights.price + weights.delivery + weights.rating;
  if (weightSum === 0) throw new Error('Give at least one factor a positive weight.');

  const results = quotes.map((quote) => {
    // Kam daam aur kam din behtar hain. Bina rating ke supplier ko 3/5 milta hai.
    const pricePart = normalize(quote.totalPaise, prices, true);
    const deliveryPart = normalize(quote.deliveryDays, days, true);
    const ratingPart = normalize(quote.rating ?? 3, ratings, false);
    const score =
      (100 *
        (pricePart * weights.price +
          deliveryPart * weights.delivery +
          ratingPart * weights.rating)) /
      weightSum;
    return { ...quote, score };
  });
  return results.sort(
    (a, b) =>
      b.score - a.score ||
      a.totalPaise - b.totalPaise ||
      a.deliveryDays - b.deliveryDays ||
      new Date(a.submittedAt) - new Date(b.submittedAt)
  );
}
