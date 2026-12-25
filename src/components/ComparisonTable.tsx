import {
  ArrowLeftRight,
  Trash2,
  CheckCircle2,
  RotateCcw,
  Layers,
  Gift,
} from 'lucide-react';
import { GROUPS } from '../data/catalog';
import { PlanKey, QuotePlans } from '../types';
import {
  calcPlanTotals,
  formatSignedVND,
  formatVND,
} from '../utils/formatters';

interface ComparisonTableProps {
  plans: QuotePlans;
  vatRate: number;
  finalPlanKey: PlanKey | null;
  showInternalFlagsInPrint: boolean;
  onSwapAB: () => void;
  onDeletePlan: (key: PlanKey) => void;
  onLoadPlanToCart: (key: PlanKey) => void;
  onSelectFinalPlan: (key: PlanKey) => void;
  onGoToCatalog: () => void;
}

const ORDERED_KEYS: PlanKey[] = ['A', 'B', 'C', 'D'];

export default function ComparisonTable({
  plans,
  vatRate,
  finalPlanKey,
  showInternalFlagsInPrint,
  onSwapAB,
  onDeletePlan,
  onLoadPlanToCart,
  onSelectFinalPlan,
  onGoToCatalog,
}: ComparisonTableProps) {
  const keys = ORDERED_KEYS.filter((k) => Boolean(plans[k]));

  if (keys.length < 2) {
    return (
      <section className="bg-white border border-[#CBD5E1] rounded-lg p-8 mb-6 text-center">
        <Layers className="w-8 h-8 text-[#0F294A] mx-auto mb-3 opacity-80" />
        <h3 className="text-[16px] font-bold text-[#0F294A] mb-1">
          Chưa đủ phương án để so sánh
        </h3>
        <p className="text-[13.5px] text-[#6B7280] max-w-md mx-auto mb-4">
          Hãy chọn sản phẩm vào giỏ hàng rồi nhấn &ldquo;Lưu PA A&rdquo; và &ldquo;Lưu PA B&rdquo; (tối đa 4 phương án A, B, C, D) để mở bảng so sánh chi tiết.
        </p>
        <button
          type="button"
          onClick={onGoToCatalog}
          className="no-print inline-flex items-center gap-1.5 px-4 py-2 text-[13px] font-semibold text-[#0F294A] bg-[#9BE931] border border-[#82cc1d] rounded-md hover:bg-[#8ede22] cursor-pointer"
        >
          Về Danh mục 6 nhóm
        </button>
      </section>
    );
  }

  const baseKey: PlanKey = plans.A ? 'A' : keys[0];
  const totalsMap = Object.fromEntries(
    keys.map((k) => [
      k,
      calcPlanTotals(plans[k]!.items, vatRate, plans[k]!.voucher),
    ])
  ) as Record<PlanKey, ReturnType<typeof calcPlanTotals>>;

  const baseTotals = totalsMap[baseKey];

  return (
    <section className="bg-white border border-[#CBD5E1] rounded-lg p-5 mb-6 print:border-0 print:p-0 print:mb-4">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <div>
          <h2 className="text-[16px] font-bold text-[#0F294A]">
            BẢNG SO SÁNH PHƯƠNG ÁN BÁO GIÁ ({keys.length} PHƯƠNG ÁN)
          </h2>
          <p className="text-[12.5px] text-[#6B7280] mt-0.5">
            Đơn vị tính: VNĐ · Chênh lệch được đối chiếu trực tiếp so với Phương án {baseKey}.
          </p>
        </div>

        <div className="no-print flex flex-wrap items-center gap-2">
          {plans.A && plans.B && (
            <button
              type="button"
              onClick={onSwapAB}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-[12.5px] font-semibold text-[#0F294A] bg-white border border-[#CBD5E1] rounded-md hover:bg-slate-50 cursor-pointer whitespace-nowrap"
            >
              <ArrowLeftRight className="w-3.5 h-3.5" />
              <span>Hoán đổi PA A ↔ B</span>
            </button>
          )}
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="misa-table">
          <thead>
            <tr>
              <th className="min-w-[180px] w-[200px]">Hạng mục / Nhóm</th>
              {keys.map((k) => (
                <th key={k} className="min-w-[220px]">
                  <div className="flex items-center justify-between gap-2">
                    <span className="flex items-center gap-1.5 flex-wrap">
                      <span>
                        Phương án {k}
                        {k === baseKey ? ' (Gốc)' : ''}
                      </span>
                      {(finalPlanKey === k || (!finalPlanKey && k === 'B')) && (
                        <span className="inline-block px-1.5 py-0.5 text-[10.5px] font-bold bg-[#9BE931] text-[#0F294A] rounded print-exact-accent">
                          {finalPlanKey === k ? 'Đang chọn' : 'Khuyên dùng'}
                        </span>
                      )}
                    </span>
                    <div className="no-print inline-flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => onLoadPlanToCart(k)}
                        title={`Nạp PA ${k} vào giỏ để sửa`}
                        aria-label={`Nạp PA ${k} vào giỏ`}
                        className="p-1 text-slate-200 hover:text-[#9BE931] rounded cursor-pointer"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeletePlan(k)}
                        title={`Xóa PA ${k}`}
                        aria-label={`Xóa PA ${k}`}
                        className="p-1 text-slate-200 hover:text-red-300 rounded cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </th>
              ))}
            </tr>
          </thead>

          <tbody>
            {GROUPS.map((group) => {
              const hasAny = keys.some((k) =>
                plans[k]!.items.some((it) => it.groupId === group.id)
              );
              if (!hasAny) return null;

              const baseGroupSum = plans[baseKey]!.items
                .filter((it) => it.groupId === group.id)
                .reduce((s, it) => s + it.unitPrice * it.qty, 0);

              return (
                <tr key={group.id}>
                  <td className="font-semibold text-[#0F294A] bg-[#F8FAFC]">
                    <div>{group.title}</div>
                  </td>

                  {keys.map((k) => {
                    const groupItems = plans[k]!.items.filter(
                      (it) => it.groupId === group.id
                    );
                    const colGroupSum = groupItems.reduce(
                      (s, it) => s + it.unitPrice * it.qty,
                      0
                    );
                    const diff = colGroupSum - baseGroupSum;

                    return (
                      <td key={k}>
                        {groupItems.length === 0 ? (
                          <div className="text-[12.5px] text-[#6B7280] italic">
                            Không chọn hạng mục này
                          </div>
                        ) : (
                          <div className="space-y-2.5">
                            {groupItems.map((item) => {
                              const lineList =
                                Math.max(item.listPrice || 0, item.unitPrice) *
                                item.qty;
                              const lineSale = item.unitPrice * item.qty;
                              return (
                                <div
                                  key={item.id}
                                  className="pb-2 last:pb-0 border-b last:border-b-0 border-slate-100"
                                >
                                  <div className="font-semibold text-[#111827] leading-snug">
                                    {item.name}
                                    {item.qty > 1 && (
                                      <span className="tabular-nums text-[#0F294A]">
                                        {' '}
                                        × {item.qty}
                                      </span>
                                    )}
                                    {item.internalFlag && (
                                      <span
                                        className={`ml-1.5 inline-block px-1.5 py-0.5 text-[10.5px] font-semibold bg-amber-100 text-amber-900 border border-amber-300 rounded ${
                                          showInternalFlagsInPrint ? '' : 'no-print'
                                        }`}
                                      >
                                        {item.internalFlag}
                                      </span>
                                    )}
                                  </div>
                                  <div className="text-[12px] text-[#6B7280] mt-0.5 leading-snug">
                                    {item.unit}
                                    {item.desc ? ` · ${item.desc}` : ''}
                                  </div>
                                  {item.bonusNote && (
                                    <div className="mt-1 flex items-start gap-1.5 text-[11.5px] font-semibold text-[#DC2626] print-sale-red leading-snug">
                                      <Gift className="w-3 h-3 shrink-0 mt-0.5" />
                                      <span className="whitespace-pre-line">{item.bonusNote}</span>
                                    </div>
                                  )}
                                  <div className="mt-1 flex items-baseline gap-2 tabular-nums">
                                    <span className="font-bold text-[#0F294A]">
                                      {formatVND(lineSale)}
                                    </span>
                                    {lineList > lineSale && (
                                      <span className="line-through text-[#6B7280] text-[12px]">
                                        {formatVND(lineList)}
                                      </span>
                                    )}
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        )}

                        {k !== baseKey && diff !== 0 && (
                          <div
                            className={`mt-2 pt-1.5 border-t border-dashed border-[#CBD5E1] text-[11.5px] font-semibold tabular-nums ${
                              diff > 0 ? 'text-red-700' : 'text-emerald-700'
                            }`}
                          >
                            So với PA {baseKey}: {formatSignedVND(diff)}
                          </div>
                        )}
                      </td>
                    );
                  })}
                </tr>
              );
            })}

            {/* Summary rows */}
            <tr>
              <td className="font-semibold text-[#111827] bg-[#F8FAFC]">
                Tổng giá niêm yết
              </td>
              {keys.map((k) => (
                <td key={k} className="tabular-nums font-semibold text-[#111827]">
                  {formatVND(totalsMap[k].listTotal)}
                </td>
              ))}
            </tr>

            <tr className="bg-red-50/75 print-exact-bg">
              <td className="font-bold text-[#DC2626] print-sale-red">
                Tổng ưu đãi giảm giá / Tiết kiệm
              </td>
              {keys.map((k) => (
                <td key={k} className="tabular-nums font-bold text-[#DC2626] print-sale-red">
                  {totalsMap[k].totalDiscount > 0
                    ? `-${formatVND(totalsMap[k].totalDiscount)}`
                    : '0đ'}
                </td>
              ))}
            </tr>

            {vatRate > 0 && (
              <tr>
                <td className="font-semibold text-[#111827] bg-[#F8FAFC]">
                  Thuế GTGT ({vatRate}%)
                </td>
                {keys.map((k) => (
                  <td key={k} className="tabular-nums text-[#111827]">
                    {formatVND(totalsMap[k].vatAmount)}
                  </td>
                ))}
              </tr>
            )}

            <tr className="bg-[#F8FAFC]">
              <td className="font-bold text-[#0F294A]">TỔNG CỘNG THANH TOÁN</td>
              {keys.map((k) => (
                <td key={k} className="tabular-nums">
                  <div className="text-[16px] font-bold text-[#0F294A]">
                    {formatVND(totalsMap[k].grandTotal)}
                  </div>
                </td>
              ))}
            </tr>

            <tr>
              <td className="font-semibold text-[#0F294A] bg-[#F8FAFC]">
                Chênh lệch so với PA {baseKey}
              </td>
              {keys.map((k) => {
                if (k === baseKey) {
                  return (
                    <td key={k} className="text-[12.5px] text-[#6B7280] font-medium">
                      Mốc đối chiếu (0đ)
                    </td>
                  );
                }
                const diff = totalsMap[k].grandTotal - baseTotals.grandTotal;
                return (
                  <td
                    key={k}
                    className={`tabular-nums font-bold ${
                      diff > 0
                        ? 'text-red-700'
                        : diff < 0
                          ? 'text-emerald-700'
                          : 'text-[#6B7280]'
                    }`}
                  >
                    {formatSignedVND(diff)}
                  </td>
                );
              })}
            </tr>

            <tr>
              <td className="font-semibold text-[#111827] bg-[#F8FAFC]">
                Chi phí quy đổi bình quân
              </td>
              {keys.map((k) => (
                <td key={k} className="tabular-nums text-[12.5px] text-[#111827]">
                  <div className="font-semibold text-[#0F294A]">
                    {formatVND(totalsMap[k].perYear)}/năm
                  </div>
                  <div className="text-[#6B7280]">
                    ~{formatVND(totalsMap[k].perMonth)}/tháng (kỳ hạn {totalsMap[k].maxYears} năm)
                  </div>
                </td>
              ))}
            </tr>

            <tr className="no-print">
              <td className="font-semibold text-[#0F294A] bg-[#F8FAFC]">
                Chọn phương án chốt
              </td>
              {keys.map((k) => {
                const isSelected = finalPlanKey === k;
                return (
                  <td key={k}>
                    <button
                      type="button"
                      onClick={() => onSelectFinalPlan(k)}
                      className={`w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 text-[13px] font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                        isSelected
                          ? 'bg-[#0F294A] text-white border border-[#0F294A]'
                          : 'text-[#0F294A] bg-[#9BE931] border border-[#82cc1d] hover:bg-[#8ede22]'
                      }`}
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      <span>
                        {isSelected ? `Đã chọn PA ${k}` : `Chốt PA ${k}`}
                      </span>
                    </button>
                  </td>
                );
              })}
            </tr>
          </tbody>
        </table>
      </div>
    </section>
  );
}
