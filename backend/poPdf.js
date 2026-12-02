import PDFDocument from 'pdfkit';
import { fileURLToPath } from 'node:url';

const logo = fileURLToPath(new URL('./assets/logo.png', import.meta.url));
const bodyFont = fileURLToPath(new URL('./fonts/NotoSansDevanagari.ttf', import.meta.url));

function amount(paise) {
  return (paise / 100).toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  });
}

export function sendPoPdf(res, buyerName, rfq, quote) {
  const reference = 'PO-' + rfq.id.toUpperCase();
  const doc = new PDFDocument({
    size: 'A4',
    margin: 48,
    info: { Title: reference, Author: 'ProcureX' }
  });
  res.type('application/pdf').attachment(reference + '.pdf');
  doc.pipe(res);
  doc.registerFont('Kitchen', bodyFont);
  doc.image(logo, 48, 44, { width: 128 });
  doc.y = 44 + 128 * (212 / 1104) + 22;
  doc.fillColor('#0b1f3a').font('Helvetica-Bold').fontSize(27).text('Purchase order', 48);
  doc.moveDown(0.35).fontSize(10).font('Kitchen').text(reference);
  doc.moveDown().text('Issued: ' + rfq.order.createdAt.toISOString().slice(0, 10) + ' (UTC)');
  doc.text('Status: ' + rfq.order.status).text('Buyer: ' + buyerName);
  doc.text('Supplier: ' + quote.name + '   ' + quote.phone);
  doc.text('Delivery lead time: ' + quote.deliveryDays + ' day(s)');
  doc.moveDown().font('Kitchen').fontSize(13).text(rfq.title);
  const xs = [48, 251, 322, 415];
  const widths = [192, 65, 84, 131];
  function row(cells, top, bold = false) {
    doc.font(bold ? 'Helvetica-Bold' : 'Kitchen').fontSize(10);
    const heights = cells.map((cell, i) => doc.heightOfString(cell, { width: widths[i] }));
    cells.forEach((cell, i) =>
      doc.text(cell, xs[i], top, { width: widths[i], align: i === 0 ? 'left' : 'right' })
    );
    const bottom = top + Math.max(...heights) + 10;
    doc.moveTo(48, bottom).lineTo(547, bottom).strokeColor('#dbe3ec').stroke();
    return bottom + 8;
  }
  function tableHead(y) {
    return row(['Item', 'Quantity', 'Unit INR', 'Amount INR'], y, true);
  }
  let y = tableHead(doc.y + 20);
  for (const line of rfq.lines) {
    if (y > 690) {
      doc.addPage();
      y = tableHead(50);
    }
    const price = quote.lines.find((p) => p.itemId.equals(line.itemId));
    y = row(
      [
        line.name,
        line.quantity + ' ' + line.unit,
        amount(price.unitPaise),
        amount(price.linePaise)
      ],
      y
    );
  }
  if (y > 725) {
    doc.addPage();
    y = 50;
  }
  doc
    .font('Helvetica-Bold')
    .fontSize(14)
    .text('Order total   INR ' + amount(quote.totalPaise), 48, y + 12, {
      width: 499,
      align: 'right'
    });
  doc.end();
}
