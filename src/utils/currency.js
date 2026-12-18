/**
 * Indian Currency Formatting & Amount-in-Words Utilities
 */

const ONES = [
  '',
  'One',
  'Two',
  'Three',
  'Four',
  'Five',
  'Six',
  'Seven',
  'Eight',
  'Nine',
  'Ten',
  'Eleven',
  'Twelve',
  'Thirteen',
  'Fourteen',
  'Fifteen',
  'Sixteen',
  'Seventeen',
  'Eighteen',
  'Nineteen',
];

const TENS = [
  '',
  '',
  'Twenty',
  'Thirty',
  'Forty',
  'Fifty',
  'Sixty',
  'Seventy',
  'Eighty',
  'Ninety',
];

function twoDigitsToWords(n) {
  if (n === 0) return '';
  if (n < 20) return ONES[n];
  const ten = Math.floor(n / 10);
  const one = n % 10;
  return one > 0 ? `${TENS[ten]}-${ONES[one]}` : TENS[ten];
}

function threeDigitsToWords(n) {
  if (n === 0) return '';
  const hundred = Math.floor(n / 100);
  const rem = n % 100;
  const parts = [];
  if (hundred > 0) parts.push(`${ONES[hundred]} Hundred`);
  if (rem > 0) parts.push(twoDigitsToWords(rem));
  return parts.join(' ');
}

function integerToIndianWords(num) {
  if (num === 0) return 'Zero';

  let n = Math.floor(Math.abs(num));
  const parts = [];

  const crores = Math.floor(n / 10000000);
  n %= 10000000;
  if (crores > 0) {
    parts.push(`${integerToIndianWords(crores)} Crore`);
  }

  const lakhs = Math.floor(n / 100000);
  n %= 100000;
  if (lakhs > 0) {
    parts.push(`${twoDigitsToWords(lakhs)} Lakh`);
  }

  const thousands = Math.floor(n / 1000);
  n %= 1000;
  if (thousands > 0) {
    parts.push(`${twoDigitsToWords(thousands)} Thousand`);
  }

  if (n > 0) {
    parts.push(threeDigitsToWords(n));
  }

  return parts.join(' ').trim();
}

/**
 * Formats a numeric amount into Indian Rupee representation (e.g. ₹28,000 or ₹28,000.50).
 */
export function formatINR(amount, forceDecimals = false) {
  const num = Number(amount);
  if (!Number.isFinite(num)) return '₹0';
  const hasFraction = Math.abs(num % 1) > 0.001;
  const formatted = new Intl.NumberFormat('en-IN', {
    minimumFractionDigits: forceDecimals || hasFraction ? 2 : 0,
    maximumFractionDigits: 2,
  }).format(num);
  return `₹${formatted}`;
}

/**
 * Converts a numeric INR value into formal Indian English words.
 * Example: 28000 -> "Rupees Twenty-Eight Thousand Only."
 */
export function numberToIndianWords(amount) {
  const num = Number(amount);
  if (!Number.isFinite(num) || num < 0) return 'Rupees Zero Only.';

  const rounded = Math.round(num * 100) / 100;
  const rupees = Math.floor(rounded);
  const paise = Math.round((rounded - rupees) * 100);

  const rupeeWords = integerToIndianWords(rupees);
  if (paise > 0) {
    const paiseWords = twoDigitsToWords(paise);
    return `Rupees ${rupeeWords} and ${paiseWords} Paise Only.`;
  }
  return `Rupees ${rupeeWords} Only.`;
}

/**
 * Computes line-item and document totals uniformly.
 */
export function calculateDocumentTotals(doc) {
  const items = Array.isArray(doc?.items) ? doc.items : [];
  const subtotal = items.reduce((sum, item) => {
    const qty = Number(item.quantity) || 0;
    const price = Number(item.unitPrice) || 0;
    return sum + qty * price;
  }, 0);

  const discountType = doc?.discountType === 'percent' ? 'percent' : 'fixed';
  const rawDiscount = Number(doc?.discountValue) || 0;
  const discountAmount =
    discountType === 'percent'
      ? Math.min(subtotal, Math.max(0, (subtotal * rawDiscount) / 100))
      : Math.min(subtotal, Math.max(0, rawDiscount));

  const taxableAmount = Math.max(0, subtotal - discountAmount);
  const taxEnabled = Boolean(doc?.taxEnabled);
  const taxRate = taxEnabled ? Math.max(0, Number(doc?.taxRate) || 0) : 0;
  const taxAmount = taxEnabled ? (taxableAmount * taxRate) / 100 : 0;
  const grandTotal = Math.round((taxableAmount + taxAmount) * 100) / 100;

  return {
    subtotal,
    discountAmount,
    taxableAmount,
    taxAmount,
    grandTotal,
    amountInWords: numberToIndianWords(grandTotal),
  };
}
