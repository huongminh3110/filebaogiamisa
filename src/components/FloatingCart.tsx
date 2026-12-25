import { useState } from 'react';
import {
  ShoppingCart,
  Trash2,
  AlertTriangle,
  ChevronDown,
  ChevronUp,
  ArrowLeftRight,
  CheckCircle2,
  Plus,
} from 'lucide-react';
import { CartItem, PlanKey, QuotePlans } from '../types';
import { calcPlanTotals, formatVND } from '../utils/formatters';
import AnimatedNumber from './AnimatedNumber';

interface FloatingCartProps {
  cart: CartItem[];
  vatRate: number;
  voucher: number;
  onChangeVoucher: (val: number) => void;
  bounceKey: number;
  plans: QuotePlans;
  onUpdateItem: (id: string, field: 'qty' | 'unitPrice', value: number) => void;
  onRemoveItem: (id: string) => void;
  onClearCart: () => void;
  onAddMissingInvoiceFees: (kind: 'standard' | 'pos') => void;
  onSaveAsPlan: (key: PlanKey) => void;
  onSwapAB: () => void;
  onDeletePlan: (key: PlanKey) => void;
  onGoToOrder: () => void;
  onGoToCompare: () => void;
}

const ALL_PLAN_KEYS: PlanKey[] = ['A', 'B', 'C', 'D'];

export default function FloatingCart({
  cart,
  vatRate,
  voucher,
  onChangeVoucher,
  bounceKey,
  plans,
  onUpdateItem,
  onRemoveItem,
  onClearCart,
  onAddMissingInvoiceFees,
  onSaveAsPlan,
  onSwapAB,
  onDeletePlan,
  onGoToOrder,
  onGoToCompare,
}: FloatingCartProps) {
  const [expanded, setExpanded] = useState(true);

  const invoiceItems = cart.filter((it) => it.isInvoice);
  const hasInvoice = invoiceItems.length > 0;
  const hasAccounting = cart.some((it) => it.groupId === 'group_1');
  const hasInitFee = cart.some((it) => it.isInitFee);
  const hasMaintFee = cart.some((it) => it.isMaintFee);

  const needsInvoiceFeesWarning =
    hasInvoice && !hasAccounting && (!hasInitFee || !hasMaintFee);

  const preferredInvoiceKind: 'standard' | 'pos' = invoiceItems.some(
    (it) => it.invoiceKind === 'pos'
  )
    ? 'pos'
    : 'standard';

  const totals = calcPlanTotals(cart, vatRate, voucher);
  const totalQty = cart.reduce((sum, it) => sum + it.qty, 0);

  const savedKeys = ALL_PLAN_KEYS.filter((k) => Boolean(plans[k]));
  const nextExtraKey: PlanKey | null = !plans.C
    ? 'C'
    : !plans.D
      ? 'D'
      : null;

  return (
    <aside
      key={`cart-shell-${bounceKey}`}
      className={`no-print fixed right-4 bottom-4 z-40 bg-white border-2 border-[#0F294A] rounded-lg shadow-xl overflow-hidden transition-[width] duration-200 ${
        expanded ? 'w-[410px]' : 'w-[270px]'
      } max-w-[calc(100vw-2rem)] ${bounceKey > 0 ? 'cart-bounce' : ''}`}
      aria-label="Giỏ hàng báo giá"
    >
      {/* Header bar */}
      <button
        type="button"
        onClick={() => setExpanded((v) => !v)}
        className="w-full flex items-center justify-between gap-2 px-4 py-2.5 bg-[#0F294A] text-white cursor-pointer"
      >
        <div className="flex items-center gap-2 min-w-0">
          <ShoppingCart className="w-4 h-4 shrink-0" />
          <span className="font-bold text-[13.5px] whitespace-nowrap">
            Giỏ hàng
          </span>
          <span
            key={`badge-${bounceKey}`}
            className={`inline-flex items-center justify-center min-w-[22px] h-[22px] px-1.5 text-[11.5px] font-bold text-[#0F294A] bg-[#9BE931] rounded-full tabular-nums ${
              bounceKey > 0 ? 'badge-pulse' : ''
            }`}
          >
            {totalQty}
          </span>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {!expanded && (
            <span className="text-[12.5px] font-semibold text-[#9BE931] tabular-nums">
              {formatVND(totals.grandTotal)}
            </span>
          )}
          {expanded ? (
            <ChevronDown className="w-4 h-4 text-slate-300" />
          ) : (
            <ChevronUp className="w-4 h-4 text-slate-300" />
          )}
        </div>
      </button>

      {expanded && (
        <div className="p-3.5 max-h-[68vh] overflow-y-auto space-y-3">
          {/* Smart 1-click warning for meInvoice without Group I */}
          {needsInvoiceFeesWarning && (
            <div className="p-3 bg-amber-50 border border-amber-300 rounded-md text-[12px] text-amber-950 space-y-2">
              <div className="flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                <span>
                  Đang mua Hóa đơn điện tử nhưng chưa có phần mềm Kế toán (Mục I). Cần bổ sung{' '}
                  {!hasInitFee && (
                    <strong>
                      Phí khởi tạo {preferredInvoiceKind === 'pos' ? 'máy tính tiền (500.000đ)' : 'thường (1.000.000đ)'}
                    </strong>
                  )}
                  {!hasInitFee && !hasMaintFee ? ' và ' : ''}
                  {!hasMaintFee && <strong>Phí duy trì hằng năm (500.000đ)</strong>}.
                </span>
              </div>
              <button
                type="button"
                onClick={() => onAddMissingInvoiceFees(preferredInvoiceKind)}
                className="inline-flex items-center gap-1 px-2.5 py-1 text-[12px] font-semibold text-[#0F294A] bg-[#9BE931] border border-[#82cc1d] rounded hover:bg-[#8ede22] cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Thêm 1 chạm phí khởi tạo + duy trì</span>
              </button>
            </div>
          )}

          {/* Cart items list */}
          {cart.length === 0 ? (
            <div className="py-5 text-center text-[13px] text-[#6B7280]">
              Chưa có sản phẩm nào. Chọn từ Danh mục 6 nhóm hoặc dùng Trợ lý AI.
            </div>
          ) : (
            <div className="divide-y divide-[#CBD5E1]/70">
              {cart.map((item) => (
                <div key={item.id} className="py-2 first:pt-0 last:pb-0">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="text-[12.5px] font-semibold text-[#111827] leading-snug">
                        {item.name}
                      </div>
                      <div className="text-[11px] text-[#6B7280] leading-snug">
                        {item.unit}
                      </div>
                      {item.bonusNote && (
                        <div className="text-[11px] font-semibold text-[#DC2626] mt-0.5 leading-snug whitespace-pre-line">
                          {item.bonusNote}
                        </div>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => onRemoveItem(item.id)}
                      title="Xóa khỏi giỏ"
                      aria-label={`Xóa ${item.name}`}
                      className="p-0.5 text-[#6B7280] hover:text-red-600 cursor-pointer shrink-0"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <div className="mt-1.5 flex items-center gap-1.5">
                    <input
                      type="number"
                      min={1}
                      aria-label={`Số lượng ${item.name}`}
                      value={item.qty}
                      onChange={(e) =>
                        onUpdateItem(
                          item.id,
                          'qty',
                          Math.max(1, Math.round(Number(e.target.value) || 1))
                        )
                      }
                      className="w-14 px-2 py-1 text-[12px] tabular-nums text-[#111827] bg-white border border-[#CBD5E1] rounded focus:outline-none focus:ring-1 focus:ring-[#9BE931] focus:border-[#0F294A]"
                    />
                    <span className="text-[12px] text-[#6B7280]">×</span>
                    <input
                      type="number"
                      min={0}
                      step={1000}
                      aria-label={`Đơn giá ${item.name}`}
                      value={item.unitPrice}
                      onChange={(e) =>
                        onUpdateItem(
                          item.id,
                          'unitPrice',
                          Math.max(0, Math.round(Number(e.target.value) || 0))
                        )
                      }
                      className="flex-1 min-w-0 px-2 py-1 text-[12px] tabular-nums text-[#111827] bg-white border border-[#CBD5E1] rounded focus:outline-none focus:ring-1 focus:ring-[#9BE931] focus:border-[#0F294A]"
                    />
                    <span className="text-[12.5px] font-bold text-[#0F294A] tabular-nums min-w-[84px] text-right">
                      {formatVND(item.unitPrice * item.qty)}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Voucher & Total */}
          {cart.length > 0 && (
            <div className="pt-2.5 border-t border-[#CBD5E1] space-y-2">
              <div className="flex items-center justify-between gap-2 text-[12.5px]">
                <label htmlFor="cart-voucher-input" className="text-[#6B7280] font-medium">
                  Voucher giảm thêm (VNĐ):
                </label>
                <input
                  id="cart-voucher-input"
                  type="number"
                  min={0}
                  step={10000}
                  value={voucher}
                  onChange={(e) =>
                    onChangeVoucher(Math.max(0, Math.round(Number(e.target.value) || 0)))
                  }
                  className="w-32 px-2 py-1 text-[12.5px] text-right tabular-nums text-[#111827] bg-white border border-[#CBD5E1] rounded focus:outline-none focus:ring-1 focus:ring-[#9BE931] focus:border-[#0F294A]"
                />
              </div>

              <div className="flex items-baseline justify-between pt-1">
                <div>
                  <div className="text-[13px] font-bold text-[#0F294A]">
                    Tổng thanh toán
                  </div>
                  <div className="text-[11.5px] text-[#6B7280] tabular-nums">
                    {vatRate > 0 ? `Đã gồm VAT ${vatRate}%` : 'Chưa gồm VAT'} · Tiết kiệm{' '}
                    {formatVND(totals.totalDiscount)}
                  </div>
                </div>
                <AnimatedNumber
                  value={totals.grandTotal}
                  className="text-[17px] font-bold text-[#0F294A]"
                />
              </div>

              {/* Save to Plans A, B, +C, +D */}
              <div className="pt-2 border-t border-[#CBD5E1] space-y-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => onSaveAsPlan('A')}
                    className="px-2.5 py-1 text-[12px] font-semibold text-[#0F294A] bg-[#F8FAFC] border border-[#CBD5E1] rounded hover:bg-slate-100 cursor-pointer whitespace-nowrap"
                  >
                    {plans.A ? 'Cập nhật PA A' : 'Lưu PA A'}
                  </button>
                  <button
                    type="button"
                    onClick={() => onSaveAsPlan('B')}
                    className="px-2.5 py-1 text-[12px] font-semibold text-[#0F294A] bg-[#F8FAFC] border border-[#CBD5E1] rounded hover:bg-slate-100 cursor-pointer whitespace-nowrap"
                  >
                    {plans.B ? 'Cập nhật PA B' : 'Lưu PA B'}
                  </button>
                  {savedKeys.length >= 2 && nextExtraKey && (
                    <button
                      type="button"
                      onClick={() => onSaveAsPlan(nextExtraKey)}
                      className="px-2.5 py-1 text-[12px] font-semibold text-[#0F294A] bg-[#F8FAFC] border border-[#CBD5E1] rounded hover:bg-slate-100 cursor-pointer whitespace-nowrap"
                    >
                      + Lưu PA {nextExtraKey}
                    </button>
                  )}
                </div>

                <div className="flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={onGoToOrder}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-1.5 text-[12.5px] font-semibold text-[#0F294A] bg-[#9BE931] border border-[#82cc1d] rounded hover:bg-[#8ede22] cursor-pointer whitespace-nowrap"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>Chốt đơn ngay</span>
                  </button>
                  <button
                    type="button"
                    onClick={onClearCart}
                    className="px-2.5 py-1.5 text-[12px] font-medium text-red-600 bg-white border border-[#CBD5E1] rounded hover:bg-red-50 cursor-pointer whitespace-nowrap"
                  >
                    Xóa giỏ
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Saved Plans quick strip */}
          {savedKeys.length > 0 && (
            <div className="pt-2.5 border-t border-[#CBD5E1] space-y-1.5">
              <div className="flex items-center justify-between text-[12px]">
                <span className="font-semibold text-[#0F294A]">
                  Phương án đã lưu ({savedKeys.length}/4)
                </span>
                <div className="flex items-center gap-2">
                  {plans.A && plans.B && (
                    <button
                      type="button"
                      onClick={onSwapAB}
                      className="inline-flex items-center gap-1 text-[11.5px] font-semibold text-[#0F294A] hover:underline cursor-pointer"
                    >
                      <ArrowLeftRight className="w-3 h-3" />
                      <span>Đổi A↔B</span>
                    </button>
                  )}
                  {savedKeys.length >= 2 && (
                    <button
                      type="button"
                      onClick={onGoToCompare}
                      className="text-[11.5px] font-semibold text-[#0F294A] underline cursor-pointer"
                    >
                      So sánh
                    </button>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-1.5">
                {savedKeys.map((k) => {
                  const p = plans[k]!;
                  const pt = calcPlanTotals(p.items, vatRate, p.voucher);
                  return (
                    <div
                      key={k}
                      className="flex items-center justify-between gap-1 px-2 py-1 bg-[#F8FAFC] border border-[#CBD5E1] rounded text-[11.5px]"
                    >
                      <div className="min-w-0">
                        <span className="font-bold text-[#0F294A]">PA {k}: </span>
                        <span className="tabular-nums text-[#111827]">
                          {formatVND(pt.grandTotal)}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => onDeletePlan(k)}
                        title={`Xóa PA ${k}`}
                        aria-label={`Xóa PA ${k}`}
                        className="text-[#6B7280] hover:text-red-600 cursor-pointer shrink-0"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}
    </aside>
  );
}
