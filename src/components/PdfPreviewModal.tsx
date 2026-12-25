import { useEffect, useState } from 'react';
import { Download, Flame, Loader2, Printer, X } from 'lucide-react';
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
} from '../utils/formatters';

interface PdfPreviewModalProps {
  isOpen: boolean;
  onClose: () => void;
  activeTab: ActiveTab;
  meta: QuoteMeta;
  orderTitle: string;
  orderItems: CartItem[];
  orderVoucher: number;
  plans: QuotePlans;
  finalPlanKey: PlanKey | null;
  policy: PolicyConfig;
  showInternalFlags: boolean;
  exportingPdf: boolean;
  onDownloadPdf: (mode: 'order' | 'compare') => void;
  onSystemPrint: () => void;
}

export default function PdfPreviewModal({
  isOpen,
  onClose,
  activeTab,
  meta,
  orderTitle,
  orderItems,
  orderVoucher,
  plans,
  finalPlanKey,
  policy,
  showInternalFlags,
  exportingPdf,
  onDownloadPdf,
  onSystemPrint,
}: PdfPreviewModalProps) {
  const planKeys = (['A', 'B', 'C', 'D'] as PlanKey[]).filter((k) =>
    Boolean(plans[k])
  );
  const canCompare = planKeys.length >= 2;

  const [mode, setMode] = useState<'order' | 'compare'>(
    activeTab === 'compare' && canCompare ? 'compare' : 'order'
  );

  useEffect(() => {
    if (isOpen) {
      setMode(activeTab === 'compare' && canCompare ? 'compare' : 'order');
    }
  }, [isOpen, activeTab, canCompare]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const effectiveMode: 'order' | 'compare' =
    mode === 'compare' && canCompare ? 'compare' : 'order';

  const customer = (meta.customerName || '').trim();
  const taxCode = (meta.customerTaxCode || '').trim();
  const deadline = (meta.voucherDeadline || '').trim();
  const consultant = (meta.consultant || '').trim();
  const titleText = (meta.quoteTitle || '').trim() || 'BẢNG BÁO GIÁ PHẦN MỀM MISA';

  const totals = calcPlanTotals(orderItems, meta.vatRate, orderVoucher);
  const baseKey: PlanKey = plans.A ? 'A' : planKeys[0] || 'A';
  const compareTotalsMap = Object.fromEntries(
    planKeys.map((k) => [
      k,
      calcPlanTotals(plans[k]!.items, meta.vatRate, plans[k]!.voucher),
    ])
  ) as Record<PlanKey, ReturnType<typeof calcPlanTotals>>;

  return (
    <div
      className="pdf-preview-overlay fixed inset-0 z-50 flex flex-col bg-[#0F294A]/70 backdrop-blur-[2px] print:static print:bg-white print:p-0 print:block"
      role="dialog"
      aria-modal="true"
      aria-label="Xem trước bản in báo giá"
    >
      {/* Modal Action Toolbar (hidden when printing) */}
      <div className="no-print flex flex-wrap items-center justify-between gap-3 px-4 sm:px-6 py-3 bg-[#0F294A] text-white border-b border-white/15 shrink-0">
        <div className="flex flex-wrap items-center gap-3">
          <div>
            <h2 className="text-[14.5px] font-bold leading-snug">
              Xem trước bản in / PDF ({effectiveMode === 'compare' ? 'A4 Ngang' : 'A4 Dọc'})
            </h2>
            <p className="text-[11.5px] text-slate-300">
              Kiểm tra bố cục, MST và ưu đãi trước khi tải PDF hoặc in
            </p>
          </div>

          {canCompare && (
            <div className="inline-flex rounded-md bg-white/10 p-0.5 text-[12px] font-semibold">
              <button
                type="button"
                onClick={() => setMode('order')}
                className={`px-2.5 py-1 rounded cursor-pointer transition-colors ${
                  effectiveMode === 'order'
                    ? 'bg-[#9BE931] text-[#0F294A]'
                    : 'text-white hover:bg-white/10'
                }`}
              >
                Chốt đơn (Dọc)
              </button>
              <button
                type="button"
                onClick={() => setMode('compare')}
                className={`px-2.5 py-1 rounded cursor-pointer transition-colors ${
                  effectiveMode === 'compare'
                    ? 'bg-[#9BE931] text-[#0F294A]'
                    : 'text-white hover:bg-white/10'
                }`}
              >
                So sánh PA (Ngang)
              </button>
            </div>
          )}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onSystemPrint}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-[13px] font-medium text-white bg-white/10 border border-white/25 rounded-md hover:bg-white/20 transition-colors cursor-pointer whitespace-nowrap"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>In ngay</span>
          </button>

          <button
            type="button"
            onClick={() => onDownloadPdf(effectiveMode)}
            disabled={exportingPdf}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-[13px] font-semibold text-[#0F294A] bg-[#9BE931] border border-[#82cc1d] rounded-md hover:bg-[#8ede22] disabled:opacity-70 disabled:cursor-not-allowed transition-colors cursor-pointer whitespace-nowrap"
          >
            {exportingPdf ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Download className="w-3.5 h-3.5" />
            )}
            <span>{exportingPdf ? 'Đang xuất...' : 'Tải file PDF'}</span>
          </button>

          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng xem trước"
            className="inline-flex items-center justify-center p-1.5 text-slate-200 hover:text-white hover:bg-white/10 rounded-md transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Scrollable A4 Preview Canvas */}
      <div className="flex-1 overflow-auto p-4 sm:p-6 print:p-0 print:overflow-visible">
        <div
          className={`pdf-preview-sheet mx-auto bg-white shadow-2xl border border-[#CBD5E1] print:shadow-none print:border-0 print:mx-0 ${
            effectiveMode === 'compare'
              ? 'max-w-[1120px]'
              : 'max-w-[820px]'
          }`}
        >
          {/* Top Navy Stripe */}
          <div className="h-1.5 bg-[#0F294A] w-full print-exact" />

          <div className="p-6 sm:p-8 print:p-0 space-y-5">
            {/* Strictly Two-Column Non-Overlapping Letterhead */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 pb-4 border-b border-[#CBD5E1] items-start">
              <div className="flex items-start gap-3 min-w-0">
                <span className="inline-flex items-center justify-center w-9 h-9 rounded bg-[#0F294A] text-white font-bold text-sm shrink-0 print-exact">
                  M
                </span>
                <div className="min-w-0 space-y-0.5">
                  <div className="text-[15px] font-bold text-[#0F294A] leading-snug">
                    CÔNG TY CỔ PHẦN MISA
                  </div>
                  <div className="text-[12.5px] font-semibold text-[#111827] tabular-nums leading-snug">
                    MST: 0101243150
                  </div>
                  <div className="text-[11.5px] text-[#6B7280] leading-snug">
                    Tầng 9, tòa nhà Technosoft, phố Duy Tân, Cầu Giấy, Hà Nội
                  </div>
                </div>
              </div>

              <div className="sm:text-right min-w-0 space-y-1.5">
                <h1 className="text-[17px] sm:text-[19px] font-bold text-[#0F294A] leading-tight">
                  {titleText}
                </h1>
                {deadline && (
                  <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-red-50 border border-red-200 text-[#DC2626] max-w-full text-left print-exact-bg print-sale-red">
                    <Flame className="w-3.5 h-3.5 text-[#DC2626] shrink-0 fill-[#DC2626]/20" />
                    <span className="text-[12px] font-bold leading-snug break-words">
                      {deadline}
                    </span>
                  </div>
                )}
              </div>
            </div>

            {/* Customer & Quote Meta Strip */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-[13px] items-start">
              <div className="space-y-0.5 min-w-0">
                {customer && (
                  <div>
                    <span className="text-[#6B7280]">Kính gửi: </span>
                    <strong className="font-semibold text-[#0F294A]">
                      {customer}
                    </strong>
                  </div>
                )}
                {taxCode && (
                  <div>
                    <span className="text-[#6B7280]">Mã số thuế: </span>
                    <strong className="font-semibold text-[#111827] tabular-nums">
                      {taxCode}
                    </strong>
                  </div>
                )}
              </div>

              <div className="sm:text-right space-y-0.5 text-[12.5px] text-[#6B7280]">
                <div>
                  Ngày lập:{' '}
                  <strong className="font-semibold text-[#111827] tabular-nums">
                    {formatDateVN(meta.quoteDate)}
                  </strong>{' '}
                  · VAT:{' '}
                  <strong className="font-semibold text-[#111827] tabular-nums">
                    {meta.vatRate}%
                  </strong>
                </div>
                {consultant && (
                  <div>
                    Người tư vấn:{' '}
                    <strong className="font-semibold text-[#111827]">
                      {consultant}
                    </strong>
                  </div>
                )}
              </div>
            </div>

            {/* BODY CONTENT */}
            {effectiveMode === 'compare' ? (
              <div className="space-y-3">
                <h3 className="text-[14px] font-bold text-[#0F294A]">
                  BẢNG SO SÁNH PHƯƠNG ÁN BÁO GIÁ ({planKeys.length} PHƯƠNG ÁN)
                </h3>
                <div className="overflow-x-auto">
                  <table className="misa-table text-[12.5px]">
                    <thead>
                      <tr>
                        <th className="w-[180px]">Hạng mục / Nhóm</th>
                        {planKeys.map((k) => {
                          const flags: string[] = [];
                          if (k === baseKey) flags.push('Gốc');
                          if (finalPlanKey === k) flags.push('Đang chọn');
                          else if (!finalPlanKey && k === 'B') flags.push('Khuyên dùng');
                          return (
                            <th key={k}>
                              Phương án {k}
                              {flags.length > 0 ? ` (${flags.join(' · ')})` : ''}
                            </th>
                          );
                        })}
                      </tr>
                    </thead>
                    <tbody>
                      {GROUPS.map((group) => {
                        const hasAny = planKeys.some((k) =>
                          plans[k]!.items.some((it) => it.groupId === group.id)
                        );
                        if (!hasAny) return null;
                        const baseGroupSum = plans[baseKey]!.items
                          .filter((it) => it.groupId === group.id)
                          .reduce((s, it) => s + it.unitPrice * it.qty, 0);

                        return (
                          <tr key={group.id}>
                            <td className="font-bold text-[#0F294A] bg-[#F8FAFC]">
                              {group.title}
                            </td>
                            {planKeys.map((k) => {
                              const groupItems = plans[k]!.items.filter(
                                (it) => it.groupId === group.id
                              );
                              if (groupItems.length === 0) {
                                return (
                                  <td
                                    key={k}
                                    className="italic text-[#6B7280]"
                                  >
                                    Không chọn hạng mục này
                                  </td>
                                );
                              }
                              const colSum = groupItems.reduce(
                                (s, it) => s + it.unitPrice * it.qty,
                                0
                              );
                              const diff = colSum - baseGroupSum;
                              return (
                                <td key={k} className="space-y-2">
                                  {groupItems.map((it) => (
                                    <div key={it.id} className="leading-snug">
                                      <div className="font-semibold text-[#111827]">
                                        {it.name}
                                        {it.qty > 1 ? ` × ${it.qty}` : ''}
                                        {it.internalFlag && showInternalFlags && (
                                          <span className="ml-1 text-[11px] font-medium text-amber-700">
                                            [{it.internalFlag}]
                                          </span>
                                        )}
                                      </div>
                                      <div className="text-[12px] font-bold text-[#0F294A] tabular-nums">
                                        {formatVND(it.unitPrice * it.qty)}
                                      </div>
                                      {it.bonusNote && (
                                        <div className="text-[11.5px] font-medium text-[#15803D]">
                                          • {it.bonusNote}
                                        </div>
                                      )}
                                      {it.desc && (
                                        <div className="text-[11px] text-[#6B7280]">
                                          {it.desc}
                                        </div>
                                      )}
                                    </div>
                                  ))}
                                  {k !== baseKey && diff !== 0 && (
                                    <div className="pt-1 border-t border-dashed border-[#CBD5E1] text-[11.5px] font-semibold tabular-nums text-[#6B7280]">
                                      Chênh lệch: {formatSignedVND(diff)}
                                    </div>
                                  )}
                                </td>
                              );
                            })}
                          </tr>
                        );
                      })}

                      <tr className="bg-[#F8FAFC]">
                        <td className="font-bold">Tổng giá niêm yết</td>
                        {planKeys.map((k) => (
                          <td
                            key={k}
                            className="text-right font-semibold tabular-nums"
                          >
                            {formatVND(compareTotalsMap[k].listTotal)}
                          </td>
                        ))}
                      </tr>

                      <tr className="bg-red-50 print-exact-bg">
                        <td className="font-bold text-[#DC2626] print-sale-red">
                          TỔNG ƯU ĐÃI GIẢM GIÁ / TIẾT KIỆM
                        </td>
                        {planKeys.map((k) => (
                          <td
                            key={k}
                            className="text-right font-bold text-[#DC2626] tabular-nums print-sale-red"
                          >
                            {compareTotalsMap[k].totalDiscount > 0
                              ? `-${formatVND(compareTotalsMap[k].totalDiscount)} (${compareTotalsMap[k].discountPercent}%)`
                              : '0đ'}
                          </td>
                        ))}
                      </tr>

                      {meta.vatRate > 0 && (
                        <tr className="bg-[#F8FAFC]">
                          <td className="font-bold">
                            Thuế GTGT ({meta.vatRate}%)
                          </td>
                          {planKeys.map((k) => (
                            <td key={k} className="text-right tabular-nums">
                              {formatVND(compareTotalsMap[k].vatAmount)}
                            </td>
                          ))}
                        </tr>
                      )}

                      <tr className="bg-[#F8FAFC]">
                        <td className="font-bold text-[#0F294A]">
                          TỔNG CỘNG THANH TOÁN
                        </td>
                        {planKeys.map((k) => (
                          <td
                            key={k}
                            className="text-right text-[14.5px] font-bold text-[#0F294A] tabular-nums"
                          >
                            {formatVND(compareTotalsMap[k].grandTotal)}
                          </td>
                        ))}
                      </tr>

                      <tr>
                        <td className="font-bold text-[#0F294A]">
                          Chi phí quy đổi bình quân
                        </td>
                        {planKeys.map((k) => (
                          <td
                            key={k}
                            className="text-right text-[11.5px] tabular-nums"
                          >
                            <div className="font-semibold text-[#111827]">
                              {formatVND(compareTotalsMap[k].perYear)}/năm
                            </div>
                            <div className="text-[#6B7280]">
                              ~{formatVND(compareTotalsMap[k].perMonth)}/tháng ·{' '}
                              {compareTotalsMap[k].maxYears} năm
                            </div>
                          </td>
                        ))}
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>
            ) : orderItems.length === 0 ? (
              <div className="py-12 text-center border border-dashed border-[#CBD5E1] rounded-lg bg-[#F8FAFC]">
                <p className="text-[14px] font-semibold text-[#0F294A]">
                  Chưa có sản phẩm nào trong báo giá
                </p>
                <p className="text-[13px] text-[#6B7280] mt-1">
                  Hãy chọn sản phẩm từ danh mục hoặc nạp lại một bản nháp đã lưu.
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="text-[14px] font-bold text-[#0F294A]">
                    {orderTitle}
                  </h3>
                  {finalPlanKey && (
                    <span className="px-2 py-0.5 text-[11.5px] font-bold rounded bg-[#9BE931] text-[#0F294A] print-exact-accent">
                      Đã chọn PA {finalPlanKey}
                    </span>
                  )}
                </div>

                <div className="overflow-x-auto">
                  <table className="misa-table text-[12.5px]">
                    <thead>
                      <tr>
                        <th className="w-[42px] text-center">STT</th>
                        <th>Nội dung sản phẩm / dịch vụ</th>
                        <th className="w-[105px]">SL / Thời hạn</th>
                        <th className="w-[115px] text-right">Đơn giá</th>
                        <th className="w-[105px] text-right">Giảm giá</th>
                        <th className="w-[120px] text-right">Thành tiền</th>
                      </tr>
                    </thead>
                    <tbody>
                      {orderItems.map((item, idx) => {
                        const baseUnit = Math.max(
                          item.listPrice || 0,
                          item.unitPrice
                        );
                        const lineList = baseUnit * item.qty;
                        const lineSale = item.unitPrice * item.qty;
                        const lineDiscount = Math.max(0, lineList - lineSale);
                        return (
                          <tr key={item.id}>
                            <td className="text-center tabular-nums">
                              {idx + 1}
                            </td>
                            <td className="space-y-0.5">
                              <div className="font-semibold text-[#111827]">
                                {item.name}
                                {item.internalFlag && showInternalFlags && (
                                  <span className="ml-1.5 text-[11px] font-medium text-amber-700">
                                    [{item.internalFlag}]
                                  </span>
                                )}
                              </div>
                              {item.desc && (
                                <div className="text-[11.5px] text-[#6B7280]">
                                  {item.desc}
                                </div>
                              )}
                              {item.bonusNote && (
                                <div className="text-[11.5px] font-semibold text-[#15803D]">
                                  • {item.bonusNote}
                                </div>
                              )}
                            </td>
                            <td className="tabular-nums">
                              {item.qty} × {item.unit}
                            </td>
                            <td className="text-right tabular-nums">
                              {lineDiscount > 0 ? (
                                <>
                                  <div className="text-[11.5px] text-[#6B7280] line-through">
                                    {formatVND(baseUnit)}
                                  </div>
                                  <div className="font-medium">
                                    {formatVND(item.unitPrice)}
                                  </div>
                                </>
                              ) : (
                                formatVND(baseUnit)
                              )}
                            </td>
                            <td
                              className={`text-right tabular-nums ${
                                lineDiscount > 0
                                  ? 'font-bold text-[#DC2626] print-sale-red'
                                  : 'text-[#6B7280]'
                              }`}
                            >
                              {lineDiscount > 0
                                ? `-${formatVND(lineDiscount)}`
                                : '0đ'}
                            </td>
                            <td className="text-right font-bold text-[#0F294A] tabular-nums">
                              {formatVND(lineSale)}
                            </td>
                          </tr>
                        );
                      })}

                      <tr className="bg-[#F8FAFC]">
                        <td colSpan={5} className="text-right font-bold">
                          Tổng giá trị niêm yết
                        </td>
                        <td className="text-right font-bold tabular-nums">
                          {formatVND(totals.listTotal)}
                        </td>
                      </tr>

                      {totals.totalDiscount > 0 && (
                        <tr className="bg-red-50 print-exact-bg">
                          <td
                            colSpan={5}
                            className="text-right font-bold text-[#DC2626] print-sale-red"
                          >
                            TỔNG ƯU ĐÃI GIẢM GIÁ / TIẾT KIỆM
                          </td>
                          <td className="text-right font-bold text-[#DC2626] tabular-nums print-sale-red">
                            -{formatVND(totals.totalDiscount)}
                            {totals.discountPercent > 0 && (
                              <div className="text-[11px]">
                                (Giảm {totals.discountPercent}%)
                              </div>
                            )}
                          </td>
                        </tr>
                      )}

                      {meta.vatRate > 0 && (
                        <tr className="bg-[#F8FAFC]">
                          <td colSpan={5} className="text-right font-bold">
                            Thuế GTGT ({meta.vatRate}%)
                          </td>
                          <td className="text-right font-bold tabular-nums">
                            {formatVND(totals.vatAmount)}
                          </td>
                        </tr>
                      )}

                      <tr className="bg-[#F8FAFC]">
                        <td
                          colSpan={5}
                          className="text-right text-[13.5px] font-bold text-[#0F294A]"
                        >
                          TỔNG CỘNG THANH TOÁN
                        </td>
                        <td className="text-right text-[14.5px] font-bold text-[#0F294A] tabular-nums">
                          {formatVND(totals.grandTotal)}
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>

                <div className="text-[12.5px] space-y-1">
                  <div>
                    <strong className="text-[#0F294A]">Số tiền bằng chữ: </strong>
                    <span className="italic">
                      {numberToVietnameseWords(totals.grandTotal)}
                    </span>
                  </div>
                  <div>
                    <strong className="text-[#0F294A]">Phân tích chi phí: </strong>
                    <strong className="text-[#DC2626] tabular-nums print-sale-red">
                      Tiết kiệm {formatVND(totals.totalDiscount)}
                      {totals.discountPercent > 0
                        ? ` (${totals.discountPercent}%)`
                        : ''}
                    </strong>{' '}
                    · Bình quân{' '}
                    <span className="tabular-nums">
                      {formatVND(totals.perYear)}/năm (~
                      {formatVND(totals.perMonth)}/tháng · {totals.maxYears} năm)
                    </span>
                  </div>
                </div>
              </div>
            )}

            {/* Policy Block */}
            {policy.showPolicy && (
              <div className="pt-4 border-t border-[#CBD5E1] grid grid-cols-1 sm:grid-cols-2 gap-6 text-[11.5px] leading-relaxed">
                <div className="space-y-1">
                  <div className="font-bold text-[#0F294A]">
                    1. THÔNG TIN THANH TOÁN CHUYỂN KHOẢN
                  </div>
                  <div>Đơn vị thụ hưởng: {policy.bankOwner}</div>
                  <div>
                    Số tài khoản:{' '}
                    <strong className="tabular-nums">{policy.bankAccount}</strong>
                  </div>
                  <div>Ngân hàng: {policy.bankName}</div>
                  <div>Nội dung CK: {policy.transferContent}</div>
                </div>

                <div className="space-y-1">
                  <div className="font-bold text-[#0F294A]">
                    2. QUY ĐỊNH CHUNG &amp; HOÀN HỦY
                  </div>
                  <div className="whitespace-pre-line">{policy.refundNote}</div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
