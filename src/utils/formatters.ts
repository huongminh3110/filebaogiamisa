import { CartItem, PlanTotals, QuoteMeta } from '../types';

export function formatVND(amount: number): string {
  const num = Math.round(Number(amount) || 0);
  return `${num.toLocaleString('vi-VN')}đ`;
}

export function formatSignedVND(amount: number): string {
  const num = Math.round(Number(amount) || 0);
  if (num === 0) return '0đ';
  const sign = num > 0 ? '+' : '-';
  return `${sign}${Math.abs(num).toLocaleString('vi-VN')}đ`;
}

export function formatDateVN(isoDate: string): string {
  if (!isoDate) return '';
  const parts = isoDate.split('-');
  if (parts.length !== 3) return isoDate;
  return `${parts[2]}/${parts[1]}/${parts[0]}`;
}

export function calcPlanTotals(
  items: CartItem[],
  vatRate = 0,
  voucherDiscount = 0
): PlanTotals {
  const listTotal = items.reduce(
    (sum, it) => sum + Math.max(it.listPrice || 0, it.unitPrice) * it.qty,
    0
  );
  const subTotal = items.reduce((sum, it) => sum + it.unitPrice * it.qty, 0);
  const itemDiscount = Math.max(0, listTotal - subTotal);
  const safeVoucher = Math.max(0, Number(voucherDiscount) || 0);
  const afterVoucher = Math.max(0, subTotal - safeVoucher);
  const safeVat = Math.max(0, Number(vatRate) || 0);
  const vatAmount = Math.round(afterVoucher * (safeVat / 100));
  const grandTotal = afterVoucher + vatAmount;
  const totalDiscount = itemDiscount + Math.min(subTotal, safeVoucher);
  const discountPercent =
    listTotal > 0 ? Math.round((totalDiscount / listTotal) * 1000) / 10 : 0;

  const maxYears = items.reduce(
    (max, it) => Math.max(max, Number(it.years) || 0),
    0
  );
  const effectiveYears = maxYears > 0 ? maxYears : 1;
  const perYear = Math.round(grandTotal / effectiveYears);
  const perMonth = Math.round(grandTotal / (effectiveYears * 12));

  return {
    listTotal,
    subTotal,
    itemDiscount,
    voucherDiscount: safeVoucher,
    totalDiscount,
    discountPercent,
    afterVoucher,
    vatAmount,
    grandTotal,
    maxYears: effectiveYears,
    perYear,
    perMonth,
  };
}

const DIGITS = [
  'không',
  'một',
  'hai',
  'ba',
  'bốn',
  'năm',
  'sáu',
  'bảy',
  'tám',
  'chín',
];

function readThreeDigits(num: number, showZeroHundred: boolean): string {
  const hundred = Math.floor(num / 100);
  const ten = Math.floor((num % 100) / 10);
  const unit = num % 10;
  let res = '';

  if (hundred > 0 || showZeroHundred) {
    res += `${DIGITS[hundred]} trăm `;
  }
  if (ten > 1) {
    res += `${DIGITS[ten]} mươi `;
    if (unit === 1) res += 'mốt';
    else if (unit === 5) res += 'lăm';
    else if (unit > 0) res += DIGITS[unit];
  } else if (ten === 1) {
    res += 'mười ';
    if (unit === 5) res += 'lăm';
    else if (unit > 0) res += DIGITS[unit];
  } else if (unit > 0) {
    if (res !== '') res += 'lẻ ';
    res += DIGITS[unit];
  }

  return res.trim();
}

export function numberToVietnameseWords(amount: number): string {
  const num = Math.round(Math.abs(Number(amount) || 0));
  if (num === 0) return 'Không đồng';

  const units = ['', 'nghìn', 'triệu', 'tỷ', 'nghìn tỷ', 'triệu tỷ'];
  let temp = num;
  const groups: number[] = [];

  while (temp > 0) {
    groups.push(temp % 1000);
    temp = Math.floor(temp / 1000);
  }

  let result = '';
  for (let i = groups.length - 1; i >= 0; i--) {
    const g = groups[i];
    if (g > 0) {
      const showZeroHundred = i < groups.length - 1;
      const part = readThreeDigits(g, showZeroHundred);
      result += `${part} ${units[i]} `;
    }
  }

  const clean = result.replace(/\s+/g, ' ').trim();
  return `${clean.charAt(0).toUpperCase()}${clean.slice(1)} đồng`;
}

export function buildZaloMessage(
  meta: QuoteMeta,
  items: CartItem[],
  voucher: number,
  planLabel?: string
): string {
  const customer = (meta.customerName || '').trim();
  const taxCode = (meta.customerTaxCode || '').trim();
  const deadline = (meta.voucherDeadline || '').trim();
  const consultant = (meta.consultant || '').trim();
  const greeting = customer
    ? `Em gửi bảng báo giá chi tiết phần mềm MISA cho ${customer} ạ.`
    : 'Em gửi bảng báo giá chi tiết phần mềm MISA ạ.';

  const totals = calcPlanTotals(items, meta.vatRate, voucher);
  const lines: string[] = [greeting];

  if (taxCode) {
    lines.push(`Mã số thuế: ${taxCode}`);
  }

  if (planLabel) {
    lines.push(`(${planLabel})`);
  }

  if (items.length > 0) {
    lines.push('');
    items.forEach((it, idx) => {
      const lineTotal = it.unitPrice * it.qty;
      lines.push(
        `${idx + 1}. ${it.name} — SL: ${it.qty} (${it.unit}): ${formatVND(lineTotal)}`
      );
      if (it.bonusNote) {
        lines.push(`   🎁 ${it.bonusNote}`);
      }
    });
  }

  lines.push('');
  lines.push(`• Tổng giá niêm yết: ${formatVND(totals.listTotal)}`);
  if (totals.totalDiscount > 0) {
    lines.push(
      `• TỔNG ƯU ĐÃI GIẢM GIÁ / TIẾT KIỆM: -${formatVND(totals.totalDiscount)} (${totals.discountPercent}%)`
    );
  }
  if (meta.vatRate > 0) {
    lines.push(`• Thuế GTGT (${meta.vatRate}%): ${formatVND(totals.vatAmount)}`);
  }
  lines.push(`=> TỔNG THANH TOÁN: ${formatVND(totals.grandTotal)}`);
  lines.push(`(Bằng chữ: ${numberToVietnameseWords(totals.grandTotal)})`);
  lines.push(
    `• Quy đổi bình quân: ${formatVND(totals.perYear)}/năm (~${formatVND(totals.perMonth)}/tháng)`
  );

  if (deadline) {
    lines.push(`🔥 ${deadline}`);
  }
  if (consultant) {
    lines.push(`• Tư vấn viên: ${consultant}`);
  }

  return lines.join('\n');
}
