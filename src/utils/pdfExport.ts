import { jsPDF } from 'jspdf';
import autoTable, { RowInput } from 'jspdf-autotable';
import { GROUPS } from '../data/catalog';
import {
  ActiveTab,
  CartItem,
  PlanKey,
  PolicyConfig,
  QuoteMeta,
  QuotePlans,
} from '../types';
import {
  calcPlanTotals,
  formatDateVN,
  formatSignedVND,
  formatVND,
  numberToVietnameseWords,
} from './formatters';

const FONT_NAME = 'NotoSansVN';
const NAVY: [number, number, number] = [15, 41, 74];
const ACCENT: [number, number, number] = [155, 233, 49];
const SALE_RED: [number, number, number] = [220, 38, 38];
const SALE_RED_BG: [number, number, number] = [254, 242, 242];
const SALE_RED_BORDER: [number, number, number] = [254, 202, 202];
const BORDER: [number, number, number] = [203, 213, 225];
const SURFACE: [number, number, number] = [248, 250, 252];
const TEXT: [number, number, number] = [17, 24, 39];
const MUTED: [number, number, number] = [107, 114, 128];

let cachedFonts: {
  regular: string;
  bold: string;
  italic: string;
} | null = null;

function arrayBufferToBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  const chunkSize = 0x8000;
  const parts: string[] = [];
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const slice = bytes.subarray(i, i + chunkSize);
    parts.push(String.fromCharCode(...slice));
  }
  return btoa(parts.join(''));
}

async function loadFontBase64(url: string): Promise<string> {
  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(`Không tải được phông chữ tiếng Việt (${url}).`);
  }
  const buffer = await res.arrayBuffer();
  return arrayBufferToBase64(buffer);
}

async function ensureVietnameseFonts(doc: jsPDF): Promise<void> {
  if (!cachedFonts) {
    const [regular, bold, italic] = await Promise.all([
      loadFontBase64('/fonts/NotoSans-Regular.ttf'),
      loadFontBase64('/fonts/NotoSans-Bold.ttf'),
      loadFontBase64('/fonts/NotoSans-Italic.ttf'),
    ]);
    cachedFonts = { regular, bold, italic };
  }

  doc.addFileToVFS(`${FONT_NAME}-Regular.ttf`, cachedFonts.regular);
  doc.addFont(`${FONT_NAME}-Regular.ttf`, FONT_NAME, 'normal');

  doc.addFileToVFS(`${FONT_NAME}-Bold.ttf`, cachedFonts.bold);
  doc.addFont(`${FONT_NAME}-Bold.ttf`, FONT_NAME, 'bold');

  doc.addFileToVFS(`${FONT_NAME}-Italic.ttf`, cachedFonts.italic);
  doc.addFont(`${FONT_NAME}-Italic.ttf`, FONT_NAME, 'italic');

  doc.setFont(FONT_NAME, 'normal');
}

function getLastTableY(doc: jsPDF, fallback: number): number {
  const d = doc as jsPDF & { lastAutoTable?: { finalY?: number } };
  return d.lastAutoTable?.finalY ?? fallback;
}

function sanitizeFileName(raw: string): string {
  return raw
    .trim()
    .replace(/[\\/:*?"<>|]+/g, '')
    .replace(/\s+/g, '_')
    .slice(0, 60);
}

function buildFileName(meta: QuoteMeta, suffix?: string): string {
  const customer = sanitizeFileName(meta.customerName || '');
  const datePart = meta.quoteDate || '';
  const parts = ['Bao_gia_MISA'];
  if (customer) parts.push(customer);
  if (suffix) parts.push(suffix);
  if (datePart) parts.push(datePart);
  return `${parts.join('_')}.pdf`;
}

function drawFlameVector(doc: jsPDF, x: number, y: number, scale = 1) {
  // Subtle crisp red flame icon in vector PDF
  doc.setFillColor(...SALE_RED);
  doc.circle(x, y + 0.6 * scale, 1.15 * scale, 'F');
  doc.triangle(
    x - 1.12 * scale,
    y + 0.35 * scale,
    x + 1.12 * scale,
    y + 0.35 * scale,
    x + 0.05 * scale,
    y - 1.85 * scale,
    'F'
  );
  // Inner warm highlight
  doc.setFillColor(254, 215, 170);
  doc.circle(x, y + 0.85 * scale, 0.45 * scale, 'F');
}

function drawLetterhead(
  doc: jsPDF,
  meta: QuoteMeta,
  pageWidth: number,
  marginX: number
): number {
  const contentWidth = pageWidth - marginX * 2;
  const colGap = 10;
  const leftColW = contentWidth * 0.48 - colGap / 2;
  const rightColX = marginX + leftColW + colGap;
  const rightColW = pageWidth - marginX - rightColX;

  // Top navy bar
  doc.setFillColor(...NAVY);
  doc.rect(0, 0, pageWidth, 4.5, 'F');

  const topY = 10;

  // === LEFT COLUMN: M logo + MISA Company Info + MST (strictly bounded) ===
  const logoSize = 9.5;
  doc.setFillColor(...NAVY);
  doc.roundedRect(marginX, topY, logoSize, logoSize, 1.5, 1.5, 'F');
  doc.setFont(FONT_NAME, 'bold');
  doc.setFontSize(12);
  doc.setTextColor(255, 255, 255);
  doc.text('M', marginX + logoSize / 2, topY + 6.4, { align: 'center' });

  const leftTextX = marginX + logoSize + 3;
  const leftTextW = leftColW - logoSize - 3;

  doc.setFont(FONT_NAME, 'bold');
  doc.setFontSize(11);
  doc.setTextColor(...NAVY);
  const companyLines = doc.splitTextToSize('CÔNG TY CỔ PHẦN MISA', leftTextW);
  doc.text(companyLines, leftTextX, topY + 3.4);
  let leftY = topY + 3.4 + (companyLines.length - 1) * 4.2 + 4.1;

  // Company MST clearly visible on its own line
  doc.setFont(FONT_NAME, 'bold');
  doc.setFontSize(8.2);
  doc.setTextColor(...TEXT);
  doc.text('MST: 0101243150', leftTextX, leftY);
  leftY += 3.9;

  // Address wrapped cleanly inside left column
  doc.setFont(FONT_NAME, 'normal');
  doc.setFontSize(7.8);
  doc.setTextColor(...MUTED);
  const addressLines = doc.splitTextToSize(
    'Tầng 9, tòa nhà Technosoft, phố Duy Tân, Cầu Giấy, Hà Nội',
    leftTextW
  );
  doc.text(addressLines, leftTextX, leftY);
  const leftBottomY = Math.max(
    topY + logoSize,
    leftY + (addressLines.length - 1) * 3.6 + 1.5
  );

  // === RIGHT COLUMN: Quote Title + optional Voucher/Deadline pill ===
  const titleText = (meta.quoteTitle || '').trim() || 'BẢNG BÁO GIÁ PHẦN MỀM MISA';
  doc.setFont(FONT_NAME, 'bold');
  doc.setFontSize(13);
  doc.setTextColor(...NAVY);
  const titleLines = doc.splitTextToSize(titleText, rightColW);
  doc.text(titleLines, pageWidth - marginX, topY + 4.2, { align: 'right' });
  let rightBottomY = topY + 4.2 + (titleLines.length - 1) * 5.0 + 1.8;

  // Only render red promo/validity pill when user actually entered content
  const subtitle = (meta.voucherDeadline || '').trim();
  if (subtitle) {
    doc.setFont(FONT_NAME, 'bold');
    doc.setFontSize(8);
    const padLeft = 6.8;
    const padRight = 3.2;
    const maxTextW = Math.max(20, rightColW - padLeft - padRight);
    const subLines = doc.splitTextToSize(subtitle, maxTextW);
    const maxLineW = Math.max(
      ...subLines.map((line: string) => doc.getTextWidth(line))
    );
    const boxW = Math.min(rightColW, maxLineW + padLeft + padRight);
    const lineH = 3.8;
    const boxH = subLines.length * lineH + 3.4;
    const boxX = Math.max(rightColX, pageWidth - marginX - boxW);
    const boxY = rightBottomY + 1.4;

    doc.setFillColor(...SALE_RED_BG);
    doc.setDrawColor(...SALE_RED_BORDER);
    doc.setLineWidth(0.3);
    doc.roundedRect(boxX, boxY, boxW, boxH, 1.2, 1.2, 'FD');

    drawFlameVector(doc, boxX + 3.5, boxY + boxH / 2 - 0.1, 0.85);

    doc.setTextColor(...SALE_RED);
    doc.text(subLines, boxX + padLeft, boxY + 4.4);
    rightBottomY = boxY + boxH;
  }

  // Horizontal divider strictly BELOW both columns
  let y = Math.max(leftBottomY, rightBottomY) + 4;
  doc.setDrawColor(...BORDER);
  doc.setLineWidth(0.35);
  doc.line(marginX, y, pageWidth - marginX, y);
  y += 5.2;

  // === CUSTOMER & QUOTE META STRIP (strictly two-column separated) ===
  const customer = (meta.customerName || '').trim();
  const taxCode = (meta.customerTaxCode || '').trim();
  const consultant = (meta.consultant || '').trim();

  const infoLeftW = contentWidth * 0.56;
  const infoRightW = contentWidth * 0.4;
  let leftInfoY = y;

  if (customer) {
    doc.setFont(FONT_NAME, 'normal');
    doc.setFontSize(9);
    doc.setTextColor(...MUTED);
    const label = 'Kính gửi: ';
    const labelW = doc.getTextWidth(label);
    doc.text(label, marginX, leftInfoY);

    doc.setFont(FONT_NAME, 'bold');
    doc.setTextColor(...NAVY);
    const custLines = doc.splitTextToSize(customer, Math.max(20, infoLeftW - labelW));
    doc.text(custLines, marginX + labelW, leftInfoY);
    leftInfoY += custLines.length * 4.4;
  }

  if (taxCode) {
    doc.setFont(FONT_NAME, 'normal');
    doc.setFontSize(8.8);
    doc.setTextColor(...MUTED);
    const taxLabel = 'Mã số thuế: ';
    const taxLabelW = doc.getTextWidth(taxLabel);
    doc.text(taxLabel, marginX, leftInfoY);

    doc.setFont(FONT_NAME, 'bold');
    doc.setTextColor(...TEXT);
    const taxLines = doc.splitTextToSize(taxCode, Math.max(20, infoLeftW - taxLabelW));
    doc.text(taxLines, marginX + taxLabelW, leftInfoY);
    leftInfoY += taxLines.length * 4.3;
  }

  let rightInfoY = y;
  doc.setFont(FONT_NAME, 'normal');
  doc.setFontSize(8.4);
  doc.setTextColor(...MUTED);
  const metaLine1 = `Ngày lập: ${formatDateVN(meta.quoteDate)}  ·  VAT: ${meta.vatRate}%`;
  const metaLines1 = doc.splitTextToSize(metaLine1, infoRightW);
  doc.text(metaLines1, pageWidth - marginX, rightInfoY, { align: 'right' });
  rightInfoY += metaLines1.length * 4.1;

  if (consultant) {
    const consultLines = doc.splitTextToSize(`Tư vấn: ${consultant}`, infoRightW);
    doc.text(consultLines, pageWidth - marginX, rightInfoY, { align: 'right' });
    rightInfoY += consultLines.length * 4.1;
  }

  return Math.max(leftInfoY, rightInfoY) + 3.5;
}

function drawPolicyBlock(
  doc: jsPDF,
  policy: PolicyConfig,
  startY: number,
  pageWidth: number,
  marginX: number
) {
  if (!policy.showPolicy) return;
  const pageHeight = doc.internal.pageSize.getHeight();
  const contentWidth = pageWidth - marginX * 2;
  const colGap = 10;
  const colW = (contentWidth - colGap) / 2;

  doc.setFont(FONT_NAME, 'normal');
  doc.setFontSize(8);

  const leftLines = [
    `Đơn vị thụ hưởng: ${policy.bankOwner}`,
    `Số tài khoản: ${policy.bankAccount}`,
    `Ngân hàng: ${policy.bankName}`,
    `Nội dung CK: ${policy.transferContent}`,
  ].flatMap((line) => doc.splitTextToSize(line, colW));

  const rightLines = doc.splitTextToSize(policy.refundNote || '', colW);
  const blockHeight = Math.max(leftLines.length, rightLines.length) * 3.9 + 12;

  let y = startY;
  if (y + blockHeight > pageHeight - 14) {
    doc.addPage();
    y = 14;
  }

  doc.setDrawColor(...BORDER);
  doc.setLineWidth(0.3);
  doc.line(marginX, y, pageWidth - marginX, y);
  y += 5;

  // Left column
  doc.setFont(FONT_NAME, 'bold');
  doc.setFontSize(8.4);
  doc.setTextColor(...NAVY);
  doc.text('1. THÔNG TIN THANH TOÁN CHUYỂN KHOẢN', marginX, y);

  doc.setFont(FONT_NAME, 'normal');
  doc.setFontSize(8);
  doc.setTextColor(...TEXT);
  doc.text(leftLines, marginX, y + 4.8);

  // Right column
  const rightX = marginX + colW + colGap;
  doc.setFont(FONT_NAME, 'bold');
  doc.setFontSize(8.4);
  doc.setTextColor(...NAVY);
  doc.text('2. QUY ĐỊNH CHUNG & HOÀN HỦY', rightX, y);

  doc.setFont(FONT_NAME, 'normal');
  doc.setFontSize(8);
  doc.setTextColor(...TEXT);
  doc.text(rightLines, rightX, y + 4.8);
}

function addPageNumbers(doc: jsPDF, marginX: number) {
  const totalPages = doc.getNumberOfPages();
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  for (let i = 1; i <= totalPages; i++) {
    doc.setPage(i);
    doc.setFont(FONT_NAME, 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(...MUTED);
    doc.text(
      'Báo giá được xuất từ công cụ Báo giá Phần mềm MISA',
      marginX,
      pageHeight - 6.5
    );
    doc.text(
      `Trang ${i}/${totalPages}`,
      pageWidth - marginX,
      pageHeight - 6.5,
      { align: 'right' }
    );
  }
}

function triggerBlobDownload(doc: jsPDF, fileName: string) {
  // Explicitly use Blob download so it works reliably inside sandboxed iframes
  const blob = doc.output('blob');
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  link.rel = 'noopener';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 4000);
}

export interface ExportPdfOptions {
  activeTab: ActiveTab;
  mode?: 'order' | 'compare';
  meta: QuoteMeta;
  orderTitle: string;
  orderItems: CartItem[];
  orderVoucher: number;
  plans: QuotePlans;
  finalPlanKey: PlanKey | null;
  policy: PolicyConfig;
  showInternalFlags: boolean;
}

export async function exportQuotePdf(options: ExportPdfOptions): Promise<string> {
  const {
    activeTab,
    mode,
    meta,
    orderTitle,
    orderItems,
    orderVoucher,
    plans,
    finalPlanKey,
    policy,
    showInternalFlags,
  } = options;

  const planKeys = (['A', 'B', 'C', 'D'] as PlanKey[]).filter((k) =>
    Boolean(plans[k])
  );
  const exportCompareMode =
    mode === 'compare'
      ? planKeys.length >= 2
      : mode === 'order'
      ? false
      : activeTab === 'compare' && planKeys.length >= 2;

  if (!exportCompareMode && orderItems.length === 0) {
    throw new Error(
      'Chưa có sản phẩm nào để xuất PDF. Hãy chọn sản phẩm vào giỏ hàng trước.'
    );
  }

  const doc = new jsPDF({
    orientation: exportCompareMode ? 'landscape' : 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  await ensureVietnameseFonts(doc);

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const marginX = 12;
  let y = drawLetterhead(doc, meta, pageWidth, marginX);

  if (exportCompareMode) {
    // ============ COMPARISON TABLE PDF (LANDSCAPE A4) ============
    const baseKey: PlanKey = plans.A ? 'A' : planKeys[0];
    const totalsMap = Object.fromEntries(
      planKeys.map((k) => [
        k,
        calcPlanTotals(plans[k]!.items, meta.vatRate, plans[k]!.voucher),
      ])
    ) as Record<PlanKey, ReturnType<typeof calcPlanTotals>>;
    const baseTotals = totalsMap[baseKey];

    doc.setFont(FONT_NAME, 'bold');
    doc.setFontSize(10.5);
    doc.setTextColor(...NAVY);
    doc.text(
      `BẢNG SO SÁNH PHƯƠNG ÁN BÁO GIÁ (${planKeys.length} PHƯƠNG ÁN)`,
      marginX,
      y
    );
    y += 3.5;

    const headRow = [
      'Hạng mục / Nhóm',
      ...planKeys.map((k) => {
        const flags: string[] = [];
        if (k === baseKey) flags.push('Gốc');
        if (finalPlanKey === k) flags.push('Đang chọn');
        else if (!finalPlanKey && k === 'B') flags.push('Khuyên dùng');
        return `Phương án ${k}${flags.length ? ` (${flags.join(' · ')})` : ''}`;
      }),
    ];

    const bodyRows: RowInput[] = [];

    GROUPS.forEach((group) => {
      const hasAny = planKeys.some((k) =>
        plans[k]!.items.some((it) => it.groupId === group.id)
      );
      if (!hasAny) return;

      const baseGroupSum = plans[baseKey]!.items
        .filter((it) => it.groupId === group.id)
        .reduce((s, it) => s + it.unitPrice * it.qty, 0);

      bodyRows.push([
        {
          content: group.title,
          styles: {
            fontStyle: 'bold',
            textColor: NAVY,
            fillColor: SURFACE,
          },
        },
        ...planKeys.map((k) => {
          const groupItems = plans[k]!.items.filter(
            (it) => it.groupId === group.id
          );
          if (groupItems.length === 0) {
            return {
              content: 'Không chọn hạng mục này',
              styles: { fontStyle: 'italic' as const, textColor: MUTED },
            };
          }
          const lines = groupItems.map((it) => {
            const flag =
              it.internalFlag && showInternalFlags
                ? ` [${it.internalFlag}]`
                : '';
            const bonus = it.bonusNote ? `\n• ${it.bonusNote}` : '';
            const desc = it.desc ? `\n${it.desc}` : '';
            const price = formatVND(it.unitPrice * it.qty);
            return `${it.name}${it.qty > 1 ? ` × ${it.qty}` : ''}${flag} — ${price}${bonus}${desc}`;
          });
          const colGroupSum = groupItems.reduce(
            (s, it) => s + it.unitPrice * it.qty,
            0
          );
          const diff = colGroupSum - baseGroupSum;
          if (k !== baseKey && diff !== 0) {
            lines.push(`Chênh lệch so với PA ${baseKey}: ${formatSignedVND(diff)}`);
          }
          return lines.join('\n\n');
        }),
      ]);
    });

    // Summary rows
    bodyRows.push([
      {
        content: 'Tổng giá niêm yết',
        styles: { fontStyle: 'bold', fillColor: SURFACE },
      },
      ...planKeys.map((k) => ({
        content: formatVND(totalsMap[k].listTotal),
        styles: { fontStyle: 'bold' as const, halign: 'right' as const },
      })),
    ]);

    bodyRows.push([
      {
        content: 'TỔNG ƯU ĐÃI GIẢM GIÁ / TIẾT KIỆM',
        styles: {
          fontStyle: 'bold',
          textColor: SALE_RED,
          fillColor: SALE_RED_BG,
        },
      },
      ...planKeys.map((k) => ({
        content:
          totalsMap[k].totalDiscount > 0
            ? `-${formatVND(totalsMap[k].totalDiscount)} (Giảm ${totalsMap[k].discountPercent}%)`
            : '0đ',
        styles: {
          fontStyle: 'bold' as const,
          textColor: SALE_RED,
          fillColor: SALE_RED_BG,
          halign: 'right' as const,
        },
      })),
    ]);

    if (meta.vatRate > 0) {
      bodyRows.push([
        {
          content: `Thuế GTGT (${meta.vatRate}%)`,
          styles: { fontStyle: 'bold', fillColor: SURFACE },
        },
        ...planKeys.map((k) => ({
          content: formatVND(totalsMap[k].vatAmount),
          styles: { halign: 'right' as const },
        })),
      ]);
    }

    bodyRows.push([
      {
        content: 'TỔNG CỘNG THANH TOÁN',
        styles: { fontStyle: 'bold', textColor: NAVY, fillColor: SURFACE },
      },
      ...planKeys.map((k) => ({
        content: formatVND(totalsMap[k].grandTotal),
        styles: {
          fontStyle: 'bold' as const,
          fontSize: 10,
          textColor: NAVY,
          fillColor: SURFACE,
          halign: 'right' as const,
        },
      })),
    ]);

    bodyRows.push([
      {
        content: `Chênh lệch so với PA ${baseKey}`,
        styles: { fontStyle: 'bold', textColor: NAVY, fillColor: SURFACE },
      },
      ...planKeys.map((k) => {
        if (k === baseKey) {
          return {
            content: 'Mốc đối chiếu (0đ)',
            styles: { textColor: MUTED, halign: 'right' as const },
          };
        }
        const diff = totalsMap[k].grandTotal - baseTotals.grandTotal;
        return {
          content: formatSignedVND(diff),
          styles: {
            fontStyle: 'bold' as const,
            textColor: diff > 0 ? SALE_RED : ([21, 128, 61] as [number, number, number]),
            halign: 'right' as const,
          },
        };
      }),
    ]);

    bodyRows.push([
      {
        content: 'Chi phí quy đổi bình quân',
        styles: { fontStyle: 'bold', fillColor: SURFACE },
      },
      ...planKeys.map((k) => ({
        content: `${formatVND(totalsMap[k].perYear)}/năm\n(~${formatVND(totalsMap[k].perMonth)}/tháng · ${totalsMap[k].maxYears} năm)`,
        styles: { halign: 'right' as const, fontSize: 7.8 },
      })),
    ]);

    autoTable(doc, {
      startY: y,
      head: [headRow],
      body: bodyRows,
      margin: { left: marginX, right: marginX, bottom: 14 },
      theme: 'grid',
      styles: {
        font: FONT_NAME,
        fontSize: 8.1,
        textColor: TEXT,
        lineColor: BORDER,
        lineWidth: 0.25,
        cellPadding: 2.8,
        valign: 'top',
      },
      headStyles: {
        fillColor: NAVY,
        textColor: [255, 255, 255],
        fontStyle: 'bold',
        fontSize: 8.5,
      },
      columnStyles: {
        0: { cellWidth: 46 },
      },
    });

    const afterY = getLastTableY(doc, y + 40) + 6;
    drawPolicyBlock(doc, policy, afterY, pageWidth, marginX);
    addPageNumbers(doc, marginX);

    const fileName = buildFileName(meta, 'So_sanh_PA');
    triggerBlobDownload(doc, fileName);
    return fileName;
  }

  // ============ ORDER SUMMARY PDF (PORTRAIT A4) ============
  const totals = calcPlanTotals(orderItems, meta.vatRate, orderVoucher);

  doc.setFont(FONT_NAME, 'bold');
  doc.setFontSize(10.5);
  doc.setTextColor(...NAVY);
  const titleW = doc.getTextWidth(orderTitle);
  doc.text(orderTitle, marginX, y);

  if (finalPlanKey) {
    const badgeText = `Đã chọn PA ${finalPlanKey}`;
    doc.setFontSize(8);
    const bw = doc.getTextWidth(badgeText) + 6;
    const bx = Math.min(pageWidth - marginX - bw, marginX + titleW + 4);
    doc.setFillColor(...ACCENT);
    doc.roundedRect(bx, y - 3.8, bw, 5, 1, 1, 'F');
    doc.setTextColor(...NAVY);
    doc.text(badgeText, bx + 3, y - 0.3);
  }
  y += 3.5;

  const bodyRows: RowInput[] = orderItems.map((item, idx) => {
    const baseUnit = Math.max(item.listPrice || 0, item.unitPrice);
    const lineList = baseUnit * item.qty;
    const lineSale = item.unitPrice * item.qty;
    const lineDiscount = Math.max(0, lineList - lineSale);

    const lines: string[] = [];
    const flag =
      item.internalFlag && showInternalFlags ? ` [${item.internalFlag}]` : '';
    lines.push(`${item.name}${flag}`);
    if (item.desc) lines.push(item.desc);
    if (item.bonusNote) lines.push(`• ${item.bonusNote}`);

    return [
      { content: String(idx + 1), styles: { halign: 'center' as const } },
      { content: lines.join('\n') },
      { content: `${item.qty} × ${item.unit}` },
      {
        content:
          lineDiscount > 0
            ? `${formatVND(baseUnit)}\n→ ${formatVND(item.unitPrice)}`
            : formatVND(baseUnit),
        styles: { halign: 'right' as const },
      },
      {
        content: lineDiscount > 0 ? `-${formatVND(lineDiscount)}` : '0đ',
        styles: {
          halign: 'right' as const,
          textColor: lineDiscount > 0 ? SALE_RED : MUTED,
          fontStyle: lineDiscount > 0 ? ('bold' as const) : ('normal' as const),
        },
      },
      {
        content: formatVND(lineSale),
        styles: {
          halign: 'right' as const,
          fontStyle: 'bold' as const,
          textColor: NAVY,
        },
      },
    ];
  });

  // Summary rows
  bodyRows.push([
    {
      content: 'Tổng giá trị niêm yết',
      colSpan: 5,
      styles: { halign: 'right' as const, fontStyle: 'bold' as const },
    },
    {
      content: formatVND(totals.listTotal),
      styles: { halign: 'right' as const, fontStyle: 'bold' as const },
    },
  ]);

  if (totals.totalDiscount > 0) {
    const breakdown =
      totals.voucherDiscount > 0 && totals.itemDiscount > 0
        ? ` (CK SP ${formatVND(totals.itemDiscount)} + Voucher ${formatVND(totals.voucherDiscount)})`
        : '';
    bodyRows.push([
      {
        content: `TỔNG ƯU ĐÃI GIẢM GIÁ / TIẾT KIỆM${breakdown}`,
        colSpan: 5,
        styles: {
          halign: 'right' as const,
          fontStyle: 'bold' as const,
          textColor: SALE_RED,
          fillColor: SALE_RED_BG,
        },
      },
      {
        content: `-${formatVND(totals.totalDiscount)}${
          totals.discountPercent > 0 ? `\n(Giảm ${totals.discountPercent}%)` : ''
        }`,
        styles: {
          halign: 'right' as const,
          fontStyle: 'bold' as const,
          fontSize: 9.2,
          textColor: SALE_RED,
          fillColor: SALE_RED_BG,
        },
      },
    ]);
  }

  if (meta.vatRate > 0) {
    bodyRows.push([
      {
        content: `Thuế GTGT (${meta.vatRate}%)`,
        colSpan: 5,
        styles: { halign: 'right' as const, fontStyle: 'bold' as const },
      },
      {
        content: formatVND(totals.vatAmount),
        styles: { halign: 'right' as const, fontStyle: 'bold' as const },
      },
    ]);
  }

  bodyRows.push([
    {
      content: 'TỔNG CỘNG THANH TOÁN',
      colSpan: 5,
      styles: {
        halign: 'right' as const,
        fontStyle: 'bold' as const,
        fontSize: 10,
        textColor: NAVY,
        fillColor: SURFACE,
      },
    },
    {
      content: formatVND(totals.grandTotal),
      styles: {
        halign: 'right' as const,
        fontStyle: 'bold' as const,
        fontSize: 10.5,
        textColor: NAVY,
        fillColor: SURFACE,
      },
    },
  ]);

  autoTable(doc, {
    startY: y,
    head: [
      [
        'STT',
        'Nội dung sản phẩm / dịch vụ',
        'SL / Thời hạn',
        'Đơn giá',
        'Giảm giá',
        'Thành tiền',
      ],
    ],
    body: bodyRows,
    margin: { left: marginX, right: marginX, bottom: 14 },
    theme: 'grid',
    styles: {
      font: FONT_NAME,
      fontSize: 8.3,
      textColor: TEXT,
      lineColor: BORDER,
      lineWidth: 0.25,
      cellPadding: 2.8,
      valign: 'top',
    },
    headStyles: {
      fillColor: NAVY,
      textColor: [255, 255, 255],
      fontStyle: 'bold',
      fontSize: 8.4,
    },
    columnStyles: {
      0: { cellWidth: 11 },
      2: { cellWidth: 27 },
      3: { cellWidth: 26 },
      4: { cellWidth: 25 },
      5: { cellWidth: 28 },
    },
  });

  let afterY = getLastTableY(doc, y + 40) + 6;
  if (afterY > pageHeight - 36) {
    doc.addPage();
    afterY = 14;
  }

  // Vietnamese words & Cost analysis
  doc.setFont(FONT_NAME, 'bold');
  doc.setFontSize(8.8);
  doc.setTextColor(...NAVY);
  doc.text('Số tiền bằng chữ:', marginX, afterY);

  doc.setFont(FONT_NAME, 'italic');
  doc.setTextColor(...TEXT);
  const wordsLines = doc.splitTextToSize(
    numberToVietnameseWords(totals.grandTotal),
    pageWidth - marginX * 2 - 30
  );
  doc.text(wordsLines, marginX + 29.5, afterY);
  afterY += wordsLines.length * 4.4 + 1.5;

  doc.setFont(FONT_NAME, 'bold');
  doc.setFontSize(8.6);
  doc.setTextColor(...NAVY);
  doc.text('Phân tích chi phí:', marginX, afterY);

  doc.setFont(FONT_NAME, 'bold');
  doc.setTextColor(...SALE_RED);
  const saveStr = `Tiết kiệm ${formatVND(totals.totalDiscount)}${
    totals.discountPercent > 0 ? ` (${totals.discountPercent}%)` : ''
  }`;
  doc.text(saveStr, marginX + 29.5, afterY);
  const saveW = doc.getTextWidth(saveStr);

  doc.setFont(FONT_NAME, 'normal');
  doc.setTextColor(...TEXT);
  doc.text(
    `  ·  Bình quân ${formatVND(totals.perYear)}/năm (~${formatVND(totals.perMonth)}/tháng · ${totals.maxYears} năm)`,
    marginX + 29.5 + saveW,
    afterY
  );
  afterY += 7;

  drawPolicyBlock(doc, policy, afterY, pageWidth, marginX);
  addPageNumbers(doc, marginX);

  const fileName = buildFileName(
    meta,
    finalPlanKey ? `PA_${finalPlanKey}` : undefined
  );
  triggerBlobDownload(doc, fileName);
  return fileName;
}
