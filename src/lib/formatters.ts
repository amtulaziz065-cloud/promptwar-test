/**
 * Format numeric values in Indian Rupees (en-IN grouping: ₹1,24,500).
 */
export function formatINR(amount: number, showDecimals = false): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: showDecimals ? 2 : 0,
    maximumFractionDigits: showDecimals ? 2 : 0,
  }).format(safe);
}

export function formatPercent(value: number, decimals = 1): string {
  const safe = Number.isFinite(value) ? value : 0;
  return `${safe.toFixed(decimals)}%`;
}

export function formatDate(isoOrDate: string): string {
  const date = new Date(isoOrDate);
  if (Number.isNaN(date.getTime())) return isoOrDate;
  return new Intl.DateTimeFormat('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(date);
}

/**
 * Build a WhatsApp share URL (`wa.me`) with optional Indian phone number normalization.
 */
export function buildWhatsAppShareUrl(message: string, rawPhone?: string): string {
  const encoded = encodeURIComponent(message.trim());
  if (!rawPhone) {
    return `https://wa.me/?text=${encoded}`;
  }
  const digits = rawPhone.replace(/\D/g, '');
  const normalized = digits.length === 10 ? `91${digits}` : digits;
  return normalized ? `https://wa.me/${normalized}?text=${encoded}` : `https://wa.me/?text=${encoded}`;
}
