import { FileText, Gift } from 'lucide-react';
import { CartItem, PlanKey, QuotePlans } from '../types';
import {
  calcPlanTotals,
  formatVND,
  numberToVietnameseWords,
} from '../utils/formatters';
import AnimatedNumber from './AnimatedNumber';

interface OrderSummaryProps {
  title: string;
  items: CartItem[];
  vatRate: number;
  voucher: number;
  showInternalFlagsInPrint: boolean;
  plans: QuotePlans;
  finalPlanKey: PlanKey | null;
  onSwitchSource: (key: PlanKey | null) => void;
  onGoToCatalog: () => void;
}

const ORDERED_KEYS: PlanKey[] = ['A', 'B', 'C', 'D'];

export default function OrderSummary({
  title,
  items,
  vatRate,
  voucher,
  showInternalFlagsInPrint,
  plans,
  finalPlanKey,
  onSwitchSource,
  onGoToCatalog,
}: OrderSummaryProps) {
  const totals = calcPlanTotals(items, vatRate, voucher);
  const savedKeys = ORDERED_KEYS.filter((k) => Boolean(plans[k]));

  return (
    <section className="bg-white border border-[#CBD5E1] rounded-lg p-5 mb-6 print:border-0 print:p-0 print:mb-4">
      {/* Header & Source Selector */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <div className="flex flex-wrap items-center gap-2.5">
          <h2 className="text-[16px] font-bold text-[#0F294A]">{title}</h2>
          {finalPlanKey && (
            <span className="inline-flex items-center px-2 py-0.5 text-[11.5px] font-bold bg-[#9BE931] text-[#0F294A] rounded print-exact-accent">
              Đã chọn PA {finalPlanKey}
            </span>
          )}
        </div>

        {savedKeys.length > 0 && (
          <div className="no-print flex flex-wrap items-center gap-1 p-1 bg-[#F8FAFC] border border-[#CBD5E1] rounded-md text-[12px]">
            <button
              type="button"
              onClick={() => onSwitchSource(null)}
              className={`px-2.5 py-1 rounded font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                finalPlanKey === null
                  ? 'bg-[#0F294A] text-white'
                  : 'text-[#6B7280] hover:text-[#111827]'
              }`}
            >
              Giỏ hàng
            </button>
            {savedKeys.map((k) => (
              <button
                key={k}
                type="button"
                onClick={() => onSwitchSource(k)}
                className={`px-2.5 py-1 rounded font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  finalPlanKey === k
                    ? 'bg-[#0F294A] text-white'
                    : 'text-[#6B7280] hover:text-[#111827]'
                }`}
              >
                PA {k}
              </button>
            ))}
          </div>
        )}
      </div>

      {items.length === 0 ? (
        <div className="py-10 text-center">
          <FileText className="w-8 h-8 text-[#0F294A] mx-auto mb-3 opacity-80" />
          <p className="text-[14px] font-semibold text-[#0F294A] mb-1">
            Chưa có sản phẩm trong báo giá chốt đơn
          </p>
          <p className="text-[13px] text-[#6B7280] mb-4">
            Hãy chọn sản phẩm từ Danh mục 6 nhóm hoặc chốt từ Bảng so sánh.
          </p>
          <button
            type="button"
            onClick={onGoToCatalog}
            className="no-print inline-flex items-center gap-1.5 px-4 py-2 text-[13px] font-semibold text-[#0F294A] bg-[#9BE931] border border-[#82cc1d] rounded-md hover:bg-[#8ede22] cursor-pointer"
          >
            Chọn sản phẩm ngay
          </button>
        </div>
      ) : (
        <>
          <div className="overflow-x-auto">
            <table className="misa-table">
              <thead>
                <tr>
                  <th className="w-12 text-center">STT</th>
                  <th>Nội dung sản phẩm / dịch vụ</th>
                  <th className="w-36">SL / Thời hạn</th>
                  <th className="w-32 text-right">Đơn giá</th>
                  <th className="w-32 text-right">Giảm giá</th>
                  <th className="w-36 text-right">Thành tiền</th>
                </tr>
              </thead>
              <tbody>
                {items.map((item, idx) => {
                  const baseUnit = Math.max(item.listPrice || 0, item.unitPrice);
                  const lineList = baseUnit * item.qty;
                  const lineSale = item.unitPrice * item.qty;
                  const lineDiscount = Math.max(0, lineList - lineSale);

                  return (
                    <tr key={item.id}>
                      <td className="text-center tabular-nums font-medium text-[#111827]">
                        {idx + 1}
                      </td>
                      <td>
                        <div className="font-semibold text-[#111827]">
                          {item.name}
                          {item.internalFlag && (
                            <span
                              className={`ml-2 inline-block px-1.5 py-0.5 text-[11px] font-semibold bg-amber-100 text-amber-900 border border-amber-300 rounded ${
                                showInternalFlagsInPrint ? '' : 'no-print'
                              }`}
                            >
                              {item.internalFlag}
                            </span>
                          )}
                        </div>
                        {item.desc && (
                          <div className="text-[12px] text-[#6B7280] mt-0.5">
                            {item.desc}
                          </div>
                        )}
                        {item.bonusNote && (
                          <div className="mt-1 inline-flex items-center gap-1.5 text-[12px] font-semibold text-[#DC2626] print-sale-red">
                            <Gift className="w-3.5 h-3.5 shrink-0" />
                            <span>{item.bonusNote}</span>
                          </div>
                        )}
                      </td>
                      <td className="tabular-nums text-[#111827] whitespace-nowrap">
                        {item.qty} × {item.unit}
                      </td>
                      <td className="tabular-nums text-right whitespace-nowrap">
                        {lineDiscount > 0 ? (
                          <div>
                            <div className="line-through text-[#6B7280] text-[12px]">
                              {formatVND(baseUnit)}
                            </div>
                            <div className="text-[#111827] font-medium">
                              {formatVND(item.unitPrice)}
                            </div>
                          </div>
                        ) : (
                          <span className="text-[#111827]">{formatVND(baseUnit)}</span>
                        )}
                      </td>
                      <td className="tabular-nums text-right font-semibold text-[#DC2626] whitespace-nowrap print-sale-red">
                        {lineDiscount > 0 ? `-${formatVND(lineDiscount)}` : '0đ'}
                      </td>
                      <td className="tabular-nums text-right font-bold text-[#0F294A] whitespace-nowrap">
                        {formatVND(lineSale)}
                      </td>
                    </tr>
                  );
                })}

                <tr>
                  <td colSpan={5} className="text-right font-semibold text-[#111827]">
                    Tổng giá trị niêm yết
                  </td>
                  <td className="tabular-nums text-right font-semibold text-[#111827]">
                    {formatVND(totals.listTotal)}
                  </td>
                </tr>

                {totals.totalDiscount > 0 && (
                  <tr className="bg-red-50/75 print-exact-bg">
                    <td colSpan={5} className="text-right">
                      <span className="font-bold text-[#DC2626] uppercase tracking-wide text-[13px] print-sale-red">
                        Tổng ưu đãi giảm giá / Tiết kiệm
                      </span>
                      {totals.voucherDiscount > 0 && totals.itemDiscount > 0 && (
                        <span className="ml-2 text-[11.5px] font-medium text-[#6B7280] tabular-nums">
                          (chiết khấu SP {formatVND(totals.itemDiscount)} + voucher{' '}
                          {formatVND(totals.voucherDiscount)})
                        </span>
                      )}
                    </td>
                    <td className="tabular-nums text-right font-bold text-[15px] text-[#DC2626] print-sale-red whitespace-nowrap">
                      -{formatVND(totals.totalDiscount)}
                      {totals.discountPercent > 0 && (
                        <span className="block text-[11.5px] font-bold text-[#B91C1C]">
                          (Giảm {totals.discountPercent}%)
                        </span>
                      )}
                    </td>
                  </tr>
                )}

                {vatRate > 0 && (
                  <tr>
                    <td colSpan={5} className="text-right font-semibold text-[#111827]">
                      Thuế GTGT ({vatRate}%)
                    </td>
                    <td className="tabular-nums text-right font-semibold text-[#111827]">
                      {formatVND(totals.vatAmount)}
                    </td>
                  </tr>
                )}

                <tr className="bg-[#F8FAFC]">
                  <td
                    colSpan={5}
                    className="text-right font-bold text-[15px] text-[#0F294A]"
                  >
                    TỔNG CỘNG THANH TOÁN
                  </td>
                  <td className="text-right">
                    <AnimatedNumber
                      value={totals.grandTotal}
                      className="text-[17px] font-bold text-[#0F294A]"
                    />
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          {/* Vietnamese currency words & Automatic Cost Analysis */}
          <div className="mt-4 pt-3.5 border-t border-[#CBD5E1] grid grid-cols-1 lg:grid-cols-2 gap-4 text-[13px]">
            <div>
              <span className="font-semibold text-[#0F294A]">Số tiền bằng chữ: </span>
              <span className="italic text-[#111827]">
                {numberToVietnameseWords(totals.grandTotal)}
              </span>
            </div>

            <div className="lg:text-right text-[#111827] tabular-nums">
              <span className="font-semibold text-[#0F294A]">Phân tích chi phí: </span>
              <span>
                Tiết kiệm{' '}
                <strong className="font-bold text-[#DC2626] print-sale-red">
                  {formatVND(totals.totalDiscount)}
                </strong>
                {totals.discountPercent > 0 ? (
                  <strong className="text-[#DC2626] print-sale-red">
                    {' '}
                    ({totals.discountPercent}%)
                  </strong>
                ) : (
                  ''
                )}
              </span>
              <span className="mx-1.5 text-[#6B7280]" aria-hidden="true">
                ·
              </span>
              <span>
                Bình quân{' '}
                <strong className="text-[#0F294A]">
                  {formatVND(totals.perYear)}/năm
                </strong>{' '}
                (~{formatVND(totals.perMonth)}/tháng · {totals.maxYears} năm)
              </span>
            </div>
          </div>
        </>
      )}
    </section>
  );
}
