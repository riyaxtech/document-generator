import { calculateDocumentTotals } from './currency.js';

/**
 * Computes dashboard analytics without double-counting quotations, invoices, and receipts.
 *
 * Rules:
 * - Total Documents: count of all saved documents.
 * - Total Invoices: count of saved invoices.
 * - Total Quotations: count of saved quotations.
 * - Payments Received:
 *   - For each Invoice: sums linked Payment Receipts (matching invoiceRef === invoice.documentNumber).
 *     If Invoice status is 'Paid', received = max(invoice.grandTotal, linkedReceiptsSum).
 *     Otherwise received = max(invoice.amountPaid || 0, linkedReceiptsSum), capped at grandTotal only if needed? No, actual received is max of recorded amountPaid and linked receipts.
 *   - Any Payment Receipt whose invoiceRef does not match an existing saved Invoice is added once as standalone received payment.
 *   - Quotations, Proforma Invoices, Proposals, and Reminders are never counted in Payments Received.
 * - Pending Payments:
 *   - Sum of max(0, invoice.grandTotal - receivedForThatInvoice) across all non-Draft invoices.
 *   - Payment Reminders and Quotations are never added on top of invoices.
 */
export function computeDashboardAnalytics(documents = []) {
  const invoices = documents.filter((d) => d.type === 'invoice');
  const quotations = documents.filter((d) => d.type === 'quotation');
  const receipts = documents.filter((d) => d.type === 'receipt');

  const receiptsByInvoice = new Map();
  let standaloneReceiptsTotal = 0;

  const invoiceNumbers = new Set(
    invoices.map((inv) => String(inv.documentNumber || '').trim().toUpperCase()).filter(Boolean)
  );

  for (const rec of receipts) {
    const amount = Math.max(0, Number(rec?.receipt?.amountReceived) || 0);
    const ref = String(rec?.receipt?.invoiceRef || '').trim().toUpperCase();
    if (ref && invoiceNumbers.has(ref)) {
      receiptsByInvoice.set(ref, (receiptsByInvoice.get(ref) || 0) + amount);
    } else {
      standaloneReceiptsTotal += amount;
    }
  }

  let paymentsReceived = standaloneReceiptsTotal;
  let pendingPayments = 0;
  let totalInvoicedValue = 0;

  for (const inv of invoices) {
    const totals = calculateDocumentTotals(inv);
    const grandTotal = totals.grandTotal;
    const invNo = String(inv.documentNumber || '').trim().toUpperCase();
    const linkedReceiptSum = receiptsByInvoice.get(invNo) || 0;

    let receivedForInv = 0;
    if (inv.status === 'Paid') {
      receivedForInv = Math.max(grandTotal, linkedReceiptSum);
    } else if (
      inv.status === 'Partially Paid' ||
      inv.status === 'Advance' ||
      inv.showAdvanceBreakdown
    ) {
      receivedForInv = Math.max(Number(inv.amountPaid) || 0, linkedReceiptSum);
    } else {
      receivedForInv = linkedReceiptSum;
    }

    paymentsReceived += receivedForInv;

    if (inv.status !== 'Draft') {
      totalInvoicedValue += grandTotal;
      pendingPayments += Math.max(0, grandTotal - receivedForInv);
    }
  }

  return {
    totalDocuments: documents.length,
    totalInvoices: invoices.length,
    totalQuotations: quotations.length,
    paymentsReceived: Math.round(paymentsReceived * 100) / 100,
    pendingPayments: Math.round(pendingPayments * 100) / 100,
    totalInvoicedValue: Math.round(totalInvoicedValue * 100) / 100,
  };
}

/**
 * Computes the primary monetary amount shown in "My Documents" table for any document type.
 */
export function getDocumentDisplayAmount(doc) {
  if (!doc) return null;
  if (doc.type === 'receipt') {
    return Number(doc?.receipt?.amountReceived) || 0;
  }
  if (doc.type === 'reminder') {
    return Number(doc?.reminder?.pendingAmount) || 0;
  }
  if (doc.type === 'handover') {
    return null;
  }
  const { grandTotal } = calculateDocumentTotals(doc);
  return grandTotal;
}
