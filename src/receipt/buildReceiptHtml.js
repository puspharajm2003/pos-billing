import { formatCurrency, formatDateTime } from "../utils/format";

export function buildReceiptHtml(receipt) {
  const paperSize = receipt.paperSize === "A4" ? "A4" : "A5";
  const pageWidth = paperSize === "A4" ? "190mm" : "128mm";
  const pagePadding = paperSize === "A4" ? "12mm" : "10mm";
  const baseFont = paperSize === "A4" ? "12px" : "11px";
  const headingSize = paperSize === "A4" ? "24px" : "21px";
  const rows = receipt.items
    .map(
      (item) => `
        <tr>
          <td>
            <strong>${escapeHtml(item.name)}</strong>
            <div class="sku">${escapeHtml(item.barcode)}</div>
          </td>
          <td class="right">${item.quantity}</td>
          <td class="right">${formatCurrency(item.price)}</td>
          <td class="right">${formatCurrency(item.price * item.quantity)}</td>
        </tr>
      `,
    )
    .join("");

  return `<!DOCTYPE html>
  <html>
    <head>
      <meta charset="utf-8" />
      <title>${escapeHtml(receipt.billId)}</title>
      <style>
        @page {
          size: ${paperSize} portrait;
          margin: 0;
        }

        html, body {
          margin: 0;
          padding: 0;
          width: 100%;
          font-family: Arial, sans-serif;
          color: #141414;
          background: #ffffff;
        }

        body {
          padding: ${pagePadding};
        }

        .sheet {
          width: ${pageWidth};
          margin: 0 auto;
        }

        h1, h2, p {
          margin: 0;
        }

        .header, .footer {
          text-align: center;
        }

        .header {
          padding-bottom: 6px;
          border-bottom: 1px dashed #666;
        }

        .brand {
          font-size: ${headingSize};
          font-weight: 800;
          letter-spacing: 0.08em;
        }

        .sub {
          font-size: ${baseFont};
          color: #555;
          margin-top: 4px;
        }

        .meta {
          margin: 8px 0;
          display: grid;
          gap: 4px;
          font-size: ${baseFont};
        }

        table {
          width: 100%;
          border-collapse: collapse;
          font-size: ${baseFont};
          margin-top: 8px;
        }

        th, td {
          padding: 6px 0;
          border-bottom: 1px dashed #999;
          vertical-align: top;
        }

        .right {
          text-align: right;
          white-space: nowrap;
        }

        .sku {
          font-size: calc(${baseFont} - 1px);
          color: #666;
          margin-top: 2px;
        }

        .summary {
          margin-top: 8px;
          display: grid;
          gap: 4px;
          font-size: calc(${baseFont} + 1px);
        }

        .summary-line {
          display: flex;
          justify-content: space-between;
        }

        .summary-line.total {
          padding-top: 6px;
          border-top: 1px dashed #666;
          font-size: calc(${baseFont} + 3px);
          font-weight: 700;
        }

        .footer {
          margin-top: 10px;
          padding-top: 8px;
          border-top: 1px dashed #666;
          font-size: ${baseFont};
          color: #555;
        }
      </style>
    </head>
    <body>
      <main class="sheet">
        <section class="header">
          <div class="brand">RETAILFLOW POS</div>
          <p class="sub">Billing print layout - ${paperSize}</p>
        </section>
        <section class="meta">
          <p><strong>Bill:</strong> ${escapeHtml(receipt.billId)}</p>
          <p><strong>Date:</strong> ${escapeHtml(formatDateTime(receipt.createdAt))}</p>
          <p><strong>Cashier:</strong> ${escapeHtml(receipt.cashier)}</p>
          <p><strong>Customer:</strong> ${escapeHtml(receipt.customer.name || "Walk-in customer")}</p>
          <p><strong>Phone:</strong> ${escapeHtml(receipt.customer.phone || "Not provided")}</p>
          <p><strong>Payment:</strong> ${escapeHtml(receipt.paymentMethod)}</p>
        </section>
        <table>
          <thead>
            <tr>
              <th>Item</th>
              <th class="right">Qty</th>
              <th class="right">Rate</th>
              <th class="right">Total</th>
            </tr>
          </thead>
          <tbody>${rows}</tbody>
        </table>
        <section class="summary">
          <div class="summary-line"><span>Subtotal</span><strong>${formatCurrency(receipt.totals.subtotal)}</strong></div>
          <div class="summary-line"><span>Discount</span><strong>${formatCurrency(receipt.totals.discountValue)}</strong></div>
          <div class="summary-line"><span>Tax</span><strong>${formatCurrency(receipt.totals.taxValue)}</strong></div>
          <div class="summary-line total"><span>Grand Total</span><strong>${formatCurrency(receipt.totals.grandTotal)}</strong></div>
        </section>
        <section class="footer">
          <p>Thank you for shopping with us.</p>
          <p>Barcode-ready billing for growing retail shops.</p>
        </section>
      </main>
    </body>
  </html>`;
}

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}
