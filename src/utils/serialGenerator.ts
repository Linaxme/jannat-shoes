import { Order, DuePaymentLog, TrashItem, SystemConfig } from '../types';

const MAX_VALID_SEQ = 999999;

/**
 * Extracts a numeric memo sequence for the specified year (or un-yeared MEMO-XXXX).
 * Ignores timestamp-sized or malformed outliers.
 */
export function extractMemoSeq(memoNo: string | undefined, targetYear: number): number {
  if (!memoNo) return 0;
  const trimmed = String(memoNo).trim();

  const yearSpecific = trimmed.match(new RegExp(`^MEMO-${targetYear}-(\\d+)$`, 'i'));
  if (yearSpecific && yearSpecific[1]) {
    const seq = parseInt(yearSpecific[1], 10);
    return !isNaN(seq) && seq > 0 && seq <= MAX_VALID_SEQ ? seq : 0;
  }

  const unyeared = trimmed.match(/^MEMO-(\d+)$/i);
  if (unyeared && unyeared[1]) {
    const seq = parseInt(unyeared[1], 10);
    return !isNaN(seq) && seq > 0 && seq <= MAX_VALID_SEQ ? seq : 0;
  }

  return 0;
}

/**
 * Formats a memo number cleanly as MEMO-YYYY-XXXX (minimum 4 digits).
 */
export function formatMemoNo(year: number, seq: number): string {
  const padded = String(Math.max(1, Math.floor(seq))).padStart(4, '0');
  return `MEMO-${year}-${padded}`;
}

/**
 * Extracts a numeric receipt sequence for the specified year (or un-yeared REC-XXXX).
 * Ignores legacy RCP- timestamp strings and out-of-range outliers.
 */
export function extractReceiptSeq(receiptNo: string | undefined, targetYear: number): number {
  if (!receiptNo) return 0;
  const trimmed = String(receiptNo).trim();

  const yearSpecific = trimmed.match(new RegExp(`^REC-${targetYear}-(\\d+)$`, 'i'));
  if (yearSpecific && yearSpecific[1]) {
    const seq = parseInt(yearSpecific[1], 10);
    return !isNaN(seq) && seq > 0 && seq <= MAX_VALID_SEQ ? seq : 0;
  }

  const unyeared = trimmed.match(/^REC-(\d+)$/i);
  if (unyeared && unyeared[1]) {
    const seq = parseInt(unyeared[1], 10);
    return !isNaN(seq) && seq > 0 && seq <= MAX_VALID_SEQ ? seq : 0;
  }

  return 0;
}

/**
 * Formats a receipt number cleanly as REC-YYYY-XXXX (minimum 4 digits).
 */
export function formatReceiptNo(year: number, seq: number): string {
  const padded = String(Math.max(1, Math.floor(seq))).padStart(4, '0');
  return `REC-${year}-${padded}`;
}

/**
 * Computes the highest existing memo sequence for the current year across active orders,
 * trashed orders, and persisted systemConfig.
 */
export function getMaxMemoSeq(
  orders: Order[] = [],
  trashItems: TrashItem[] = [],
  systemConfig?: SystemConfig,
  targetYear: number = new Date().getFullYear()
): number {
  let maxSeq = 0;

  for (const o of orders) {
    const seq = extractMemoSeq(o.memoNo, targetYear);
    if (seq > maxSeq) maxSeq = seq;
  }

  for (const item of trashItems) {
    if (item.itemType === 'order' && item.originalData) {
      const seq = extractMemoSeq(item.originalData.memoNo, targetYear);
      if (seq > maxSeq) maxSeq = seq;
    }
  }

  if (systemConfig && systemConfig.memoSequenceYear === targetYear && typeof systemConfig.lastMemoSeq === 'number') {
    if (systemConfig.lastMemoSeq > maxSeq && systemConfig.lastMemoSeq <= MAX_VALID_SEQ) {
      maxSeq = systemConfig.lastMemoSeq;
    }
  }

  return maxSeq;
}

/**
 * Generates the next sequential memo number based on active orders, trashed orders,
 * and persisted systemConfig sequence counter.
 * Format: MEMO-YYYY-XXXX (e.g. MEMO-2026-10013)
 */
export function generateNextMemoNo(
  orders: Order[] = [],
  trashItems: TrashItem[] = [],
  systemConfig?: SystemConfig
): string {
  const currentYear = new Date().getFullYear();
  const maxSeq = getMaxMemoSeq(orders, trashItems, systemConfig, currentYear);
  return formatMemoNo(currentYear, maxSeq + 1);
}

/**
 * Computes the highest existing receipt sequence for the current year across payment logs
 * and persisted systemConfig.
 */
export function getMaxReceiptSeq(
  paymentLogs: DuePaymentLog[] = [],
  systemConfig?: SystemConfig,
  targetYear: number = new Date().getFullYear()
): number {
  let maxSeq = 0;

  for (const p of paymentLogs) {
    const seq = extractReceiptSeq(p.receiptNo, targetYear);
    if (seq > maxSeq) maxSeq = seq;
  }

  if (systemConfig && systemConfig.receiptSequenceYear === targetYear && typeof systemConfig.lastReceiptSeq === 'number') {
    if (systemConfig.lastReceiptSeq > maxSeq && systemConfig.lastReceiptSeq <= MAX_VALID_SEQ) {
      maxSeq = systemConfig.lastReceiptSeq;
    }
  }

  return maxSeq;
}

/**
 * Generates the next sequential money receipt number based on existing payment logs
 * and persisted systemConfig sequence counter.
 * Format: REC-YYYY-XXXX (e.g. REC-2026-0981)
 */
export function generateNextReceiptNo(
  paymentLogs: DuePaymentLog[] = [],
  systemConfig?: SystemConfig
): string {
  const currentYear = new Date().getFullYear();
  const maxSeq = getMaxReceiptSeq(paymentLogs, systemConfig, currentYear);
  return formatReceiptNo(currentYear, maxSeq + 1);
}
