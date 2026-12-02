import Rfq from '../models/Rfq.js';

export async function priceHistory(req, res) {
  const rfqs = await Rfq.find({ buyer: req.buyer.id, 'quotes.0': { $exists: true } })
    .select('title lines quotes')
    .sort({ createdAt: 1 });
  const groups = new Map();
  for (const rfq of rfqs) {
    for (const line of rfq.lines) {
      // Naam same ho sakta hai. History ko sirf same item ID aur same unit se jodo.
      const key = line.itemId + '/' + line.unit;
      if (!groups.has(key))
        groups.set(key, { key, itemId: line.itemId, unit: line.unit, rows: [] });
      const group = groups.get(key);
      group.name = line.name;
      for (const quote of rfq.quotes) {
        const price = quote.lines.find((row) => row.itemId.equals(line.itemId));
        group.rows.push({
          rfqId: rfq.id,
          title: rfq.title,
          supplier: quote.name,
          phone: quote.phone,
          date: quote.submittedAt,
          unitPaise: price.unitPaise
        });
      }
    }
  }
  for (const group of groups.values()) group.rows.sort((a, b) => a.date - b.date);
  res.json([...groups.values()].sort((a, b) => a.name.localeCompare(b.name)));
}
