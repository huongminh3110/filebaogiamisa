import { useState } from 'react';
import {
  Save,
  FolderOpen,
  Trash2,
  Printer,
  Download,
  Loader2,
  Copy,
  SlidersHorizontal,
  ChevronDown,
  ChevronUp,
  Flame,
} from 'lucide-react';
import { QuoteDraft, QuoteMeta } from '../types';
import { formatDateVN } from '../utils/formatters';

interface HeaderBlockProps {
  meta: QuoteMeta;
  onChangeMeta: (next: QuoteMeta) => void;
  drafts: QuoteDraft[];
  onSaveDraft: () => void;
  onLoadDraft: (draft: QuoteDraft) => void;
  onDeleteDraft: (id: string) => void;
  onCopyZalo: () => void;
  onPreviewPrint: () => void;
  onExportPdf: () => void;
  exportingPdf?: boolean;
}

export default function HeaderBlock({
  meta,
  onChangeMeta,
  drafts,
  onSaveDraft,
  onLoadDraft,
  onDeleteDraft,
  onCopyZalo,
  onPreviewPrint,
  onExportPdf,
  exportingPdf = false,
}: HeaderBlockProps) {
  const [editorOpen, setEditorOpen] = useState(true);
  const [draftsOpen, setDraftsOpen] = useState(false);

  const updateField = <K extends keyof QuoteMeta>(field: K, val: QuoteMeta[K]) => {
    onChangeMeta({ ...meta, [field]: val });
  };

  const trimmedCustomer = (meta.customerName || '').trim();
  const trimmedTaxCode = (meta.customerTaxCode || '').trim();
  const trimmedTitle = (meta.quoteTitle || '').trim() || 'BẢNG BÁO GIÁ PHẦN MỀM MISA';
  const trimmedDeadline = (meta.voucherDeadline || '').trim();
  const trimmedConsultant = (meta.consultant || '').trim();

  return (
    <header className="bg-white border border-[#CBD5E1] rounded-lg overflow-hidden mb-5 print:border-0 print:rounded-none print:mb-4">
      {/* Top accent stripe */}
      <div className="h-1.5 bg-[#0F294A] w-full print:h-1 print-exact" />

      {/* Official MISA Letterhead (strictly two-column, zero overlap) */}
      <div className="px-6 py-5 print:px-0 print:py-3">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pb-4 border-b border-[#CBD5E1] items-start">
          <div className="flex items-start gap-2.5 min-w-0">
            <span className="inline-flex items-center justify-center w-9 h-9 rounded bg-[#0F294A] text-white font-bold text-sm tracking-tight shrink-0 print-exact">
              M
            </span>
            <div className="min-w-0 space-y-0.5">
              <div className="text-[16px] font-bold tracking-tight text-[#0F294A] leading-snug">
                CÔNG TY CỔ PHẦN MISA
              </div>
              <div className="text-[12.5px] font-semibold text-[#111827] leading-snug tabular-nums">
                MST: 0101243150
              </div>
              <div className="text-[12px] text-[#6B7280] leading-snug">
                Tầng 9, tòa nhà Technosoft, phố Duy Tân, Cầu Giấy, Hà Nội
              </div>
            </div>
          </div>

          <div className="md:text-right min-w-0 space-y-1.5">
            <h1 className="text-[18px] md:text-[21px] font-bold text-[#0F294A] leading-tight text-balance">
              {trimmedTitle}
            </h1>
            {trimmedDeadline && (
              <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-red-50 border border-red-200 text-[#DC2626] max-w-full text-left print-exact-bg print-sale-red">
                <Flame className="w-3.5 h-3.5 text-[#DC2626] shrink-0 fill-[#DC2626]/20" />
                <span className="text-[12.5px] font-bold leading-snug break-words">
                  {trimmedDeadline}
                </span>
              </div>
            )}
          </div>
        </div>

        {/* Quote metadata strip (Customer name & MST hidden if blank) */}
        <div className="pt-3.5 grid grid-cols-1 md:grid-cols-2 gap-3 text-[13.5px] items-start">
          {trimmedCustomer !== '' || trimmedTaxCode !== '' ? (
            <div className="space-y-0.5 text-[#111827] min-w-0">
              {trimmedCustomer !== '' && (
                <div>
                  <span className="text-[#6B7280]">Kính gửi: </span>
                  <span className="font-semibold text-[#0F294A]">{trimmedCustomer}</span>
                </div>
              )}
              {trimmedTaxCode !== '' && (
                <div className="text-[13px]">
                  <span className="text-[#6B7280]">Mã số thuế: </span>
                  <span className="font-semibold text-[#111827] tabular-nums">{trimmedTaxCode}</span>
                </div>
              )}
            </div>
          ) : (
            <div className="hidden md:block" />
          )}

          <div className="flex flex-wrap md:justify-end items-center gap-x-3 gap-y-1 text-[12.5px] text-[#6B7280]">
            <span>
              Ngày lập:{' '}
              <strong className="font-semibold text-[#111827] tabular-nums">
                {formatDateVN(meta.quoteDate)}
              </strong>
            </span>
            <span aria-hidden="true">·</span>
            <span>
              VAT:{' '}
              <strong className="font-semibold text-[#111827] tabular-nums">
                {meta.vatRate}%
              </strong>
            </span>
            {trimmedConsultant && (
              <>
                <span aria-hidden="true">·</span>
                <span>
                  Người tư vấn:{' '}
                  <strong className="font-semibold text-[#111827]">
                    {trimmedConsultant}
                  </strong>
                </span>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Controls & Editor Drawer (Hidden on print) */}
      <div className="no-print border-t border-[#CBD5E1] bg-[#F8FAFC] px-6 py-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setEditorOpen((v) => !v)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-[13px] font-medium text-[#0F294A] bg-white border border-[#CBD5E1] rounded-md hover:bg-slate-50 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              <span>Thông tin báo giá</span>
              {editorOpen ? (
                <ChevronUp className="w-3.5 h-3.5 text-[#6B7280]" />
              ) : (
                <ChevronDown className="w-3.5 h-3.5 text-[#6B7280]" />
              )}
            </button>

            <button
              type="button"
              onClick={onSaveDraft}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-[13px] font-semibold text-white bg-[#0F294A] rounded-md hover:bg-[#173963] transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <Save className="w-3.5 h-3.5" />
              <span>Lưu nháp</span>
            </button>

            <button
              type="button"
              onClick={() => setDraftsOpen((v) => !v)}
              aria-expanded={draftsOpen}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-[13px] font-medium border rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                draftsOpen
                  ? 'bg-[#E2E8F0] border-[#0F294A] text-[#0F294A] font-semibold'
                  : 'text-[#111827] bg-white border-[#CBD5E1] hover:bg-slate-50'
              }`}
            >
              <FolderOpen className="w-3.5 h-3.5 text-[#0F294A]" />
              <span>Nháp đã lưu ({drafts.length})</span>
              {draftsOpen ? (
                <ChevronUp className="w-3.5 h-3.5 text-[#0F294A]" />
              ) : (
                <ChevronDown className="w-3.5 h-3.5 text-[#6B7280]" />
              )}
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onCopyZalo}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-[13px] font-semibold text-[#0F294A] bg-white border border-[#CBD5E1] rounded-md hover:bg-slate-50 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <Copy className="w-3.5 h-3.5" />
              <span>Copy gửi Zalo</span>
            </button>

            <button
              type="button"
              onClick={onPreviewPrint}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-[13px] font-semibold text-[#0F294A] bg-white border border-[#CBD5E1] rounded-md hover:bg-slate-50 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              title="Xem trước bố cục A4 và in báo giá"
            >
              <Printer className="w-3.5 h-3.5 text-[#0F294A]" />
              <span>Xem trước / In</span>
            </button>

            <button
              type="button"
              onClick={onExportPdf}
              disabled={exportingPdf}
              className="inline-flex items-center gap-1.5 px-4 py-1.5 text-[13px] font-semibold text-[#0F294A] bg-[#9BE931] border border-[#82cc1d] rounded-md hover:bg-[#8ede22] disabled:opacity-70 disabled:cursor-not-allowed transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              {exportingPdf ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Download className="w-3.5 h-3.5" />
              )}
              <span>{exportingPdf ? 'Đang xuất...' : 'Xuất PDF'}</span>
            </button>
          </div>
        </div>

        {/* Saved Drafts Panel — placed right below toolbar so it is always immediately visible */}
        {draftsOpen && (
          <div className="mt-3.5 pt-3.5 border-t border-[#CBD5E1] bg-white rounded-md border p-3.5 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
              <span className="text-[13px] font-bold text-[#0F294A]">
                Bản nháp đã lưu trên trình duyệt ({drafts.length})
              </span>
              <span className="text-[12px] text-[#6B7280]">
                Bấm vào từng bản nháp để mở lại · Để trống tên sẽ lưu thành &ldquo;Khách lẻ + ngày&rdquo;
              </span>
            </div>

            {drafts.length === 0 ? (
              <p className="text-[13px] text-[#6B7280] py-2">
                Chưa có bản nháp nào. Nhấn &ldquo;Lưu nháp&rdquo; ở trên để lưu lại báo giá hiện tại.
              </p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                {drafts.map((d) => {
                  const cartCount = Array.isArray(d.cart) ? d.cart.length : 0;
                  const planCount = d.plans ? Object.keys(d.plans).length : 0;
                  const draftTax = d.meta?.customerTaxCode?.trim();
                  return (
                    <div
                      key={d.id}
                      className="flex items-center justify-between gap-2 px-3 py-2.5 bg-[#F8FAFC] hover:bg-slate-100 border border-[#CBD5E1] rounded-md transition-colors"
                    >
                      <button
                        type="button"
                        onClick={() => {
                          onLoadDraft(d);
                          setDraftsOpen(false);
                        }}
                        className="text-left min-w-0 flex-1 cursor-pointer group"
                      >
                        <div className="flex items-center gap-1.5">
                          <span className="text-[13px] font-bold text-[#0F294A] group-hover:underline truncate">
                            {d.label || 'Bản nháp không tên'}
                          </span>
                        </div>
                        {draftTax && (
                          <div className="text-[11.5px] font-medium text-[#111827] tabular-nums truncate">
                            MST: {draftTax}
                          </div>
                        )}
                        <div className="text-[11.5px] text-[#6B7280] tabular-nums">
                          {cartCount} món · {planCount} PA · {d.savedAt || ''}
                        </div>
                      </button>

                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => {
                            onLoadDraft(d);
                            setDraftsOpen(false);
                          }}
                          className="px-2 py-1 text-[11.5px] font-semibold text-[#0F294A] bg-[#9BE931] rounded hover:bg-[#8ede22] transition-colors cursor-pointer"
                        >
                          Mở lại
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteDraft(d.id)}
                          title="Xóa bản nháp"
                          aria-label={`Xóa nháp ${d.label}`}
                          className="p-1.5 text-[#6B7280] hover:text-red-600 rounded transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* Editable fields grid */}
        {editorOpen && (
          <div className="mt-3.5 pt-3.5 border-t border-[#CBD5E1] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
            <div className="lg:col-span-2 space-y-2.5">
              <div>
                <label
                  htmlFor="quote-customer-name"
                  className="block text-[12px] font-semibold text-[#111827] mb-1"
                >
                  Tên khách hàng <span className="font-normal text-[#6B7280]">(bỏ trống sẽ ẩn)</span>
                </label>
                <input
                  id="quote-customer-name"
                  type="text"
                  value={meta.customerName}
                  onChange={(e) => updateField('customerName', e.target.value)}
                  placeholder="VD: Công ty TNHH Thương mại ABC..."
                  className="w-full px-3 py-1.5 text-[13px] text-[#111827] bg-white border border-[#CBD5E1] rounded-md focus:outline-none focus:ring-2 focus:ring-[#9BE931] focus:border-[#0F294A]"
                />
              </div>

              <div>
                <label
                  htmlFor="quote-customer-tax"
                  className="block text-[12px] font-semibold text-[#111827] mb-1"
                >
                  Mã số thuế khách hàng <span className="font-normal text-[#6B7280]">(tùy chọn)</span>
                </label>
                <input
                  id="quote-customer-tax"
                  type="text"
                  value={meta.customerTaxCode || ''}
                  onChange={(e) => updateField('customerTaxCode', e.target.value)}
                  placeholder="VD: 0101234567"
                  className="w-full px-3 py-1.5 text-[13px] text-[#111827] tabular-nums bg-white border border-[#CBD5E1] rounded-md focus:outline-none focus:ring-2 focus:ring-[#9BE931] focus:border-[#0F294A]"
                />
              </div>
            </div>

            <div className="lg:col-span-2">
              <label
                htmlFor="quote-title"
                className="block text-[12px] font-semibold text-[#111827] mb-1"
              >
                Tiêu đề báo giá
              </label>
              <input
                id="quote-title"
                type="text"
                value={meta.quoteTitle}
                onChange={(e) => updateField('quoteTitle', e.target.value)}
                className="w-full px-3 py-1.5 text-[13px] text-[#111827] bg-white border border-[#CBD5E1] rounded-md focus:outline-none focus:ring-2 focus:ring-[#9BE931] focus:border-[#0F294A]"
              />
            </div>

            <div>
              <label
                htmlFor="quote-date"
                className="block text-[12px] font-semibold text-[#111827] mb-1"
              >
                Ngày lập
              </label>
              <input
                id="quote-date"
                type="date"
                value={meta.quoteDate}
                onChange={(e) => updateField('quoteDate', e.target.value)}
                className="w-full px-3 py-1.5 text-[13px] text-[#111827] tabular-nums bg-white border border-[#CBD5E1] rounded-md focus:outline-none focus:ring-2 focus:ring-[#9BE931] focus:border-[#0F294A]"
              />
            </div>

            <div>
              <label
                htmlFor="quote-vat"
                className="block text-[12px] font-semibold text-[#111827] mb-1"
              >
                Thuế VAT (%)
              </label>
              <input
                id="quote-vat"
                type="number"
                min={0}
                max={20}
                step={1}
                value={meta.vatRate}
                onChange={(e) =>
                  updateField('vatRate', Math.max(0, Math.min(20, Number(e.target.value) || 0)))
                }
                className="w-full px-3 py-1.5 text-[13px] text-[#111827] tabular-nums bg-white border border-[#CBD5E1] rounded-md focus:outline-none focus:ring-2 focus:ring-[#9BE931] focus:border-[#0F294A]"
              />
            </div>

            <div className="lg:col-span-3">
              <label
                htmlFor="quote-voucher-deadline"
                className="block text-[12px] font-semibold text-[#111827] mb-1"
              >
                Hạn voucher / hiệu lực báo giá
              </label>
              <input
                id="quote-voucher-deadline"
                type="text"
                value={meta.voucherDeadline}
                onChange={(e) => updateField('voucherDeadline', e.target.value)}
                placeholder="VD: Áp dụng đến hết ngày 30/06/2026 (bỏ trống sẽ ẩn)"
                className="w-full px-3 py-1.5 text-[13px] text-[#111827] bg-white border border-[#CBD5E1] rounded-md focus:outline-none focus:ring-2 focus:ring-[#9BE931] focus:border-[#0F294A]"
              />
            </div>

            <div className="lg:col-span-3">
              <label
                htmlFor="quote-consultant"
                className="block text-[12px] font-semibold text-[#111827] mb-1"
              >
                Người tư vấn / SĐT liên hệ
              </label>
              <input
                id="quote-consultant"
                type="text"
                value={meta.consultant}
                onChange={(e) => updateField('consultant', e.target.value)}
                placeholder="VD: Nguyễn Minh Anh - 0912.345.678"
                className="w-full px-3 py-1.5 text-[13px] text-[#111827] bg-white border border-[#CBD5E1] rounded-md focus:outline-none focus:ring-2 focus:ring-[#9BE931] focus:border-[#0F294A]"
              />
            </div>
          </div>
        )}

      </div>
    </header>
  );
}
