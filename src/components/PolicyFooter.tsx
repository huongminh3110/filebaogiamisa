import { useState } from 'react';
import { Pencil, Check } from 'lucide-react';
import { PolicyConfig } from '../types';

interface PolicyFooterProps {
  policy: PolicyConfig;
  onChangePolicy: (next: PolicyConfig) => void;
}

export default function PolicyFooter({
  policy,
  onChangePolicy,
}: PolicyFooterProps) {
  const [editing, setEditing] = useState(false);

  const update = <K extends keyof PolicyConfig>(field: K, value: PolicyConfig[K]) => {
    onChangePolicy({ ...policy, [field]: value });
  };

  return (
    <section
      className={`bg-white border border-[#CBD5E1] rounded-lg p-5 mb-6 print:border-0 print:p-0 print:mb-0 ${
        policy.showPolicy ? '' : 'no-print'
      }`}
    >
      <div className="no-print flex flex-wrap items-center justify-between gap-2">
        <label className="inline-flex items-center gap-2 text-[13.5px] font-semibold text-[#0F294A] cursor-pointer select-none">
          <input
            type="checkbox"
            checked={policy.showPolicy}
            onChange={(e) => update('showPolicy', e.target.checked)}
            className="rounded border-[#CBD5E1] accent-[#0F294A]"
          />
          <span>Hiển thị khối STK thanh toán, ngân hàng &amp; quy định hoàn/hủy</span>
        </label>

        {policy.showPolicy && (
          <button
            type="button"
            onClick={() => setEditing((v) => !v)}
            className="inline-flex items-center gap-1.5 px-2.5 py-1 text-[12px] font-medium text-[#0F294A] bg-[#F8FAFC] border border-[#CBD5E1] rounded hover:bg-slate-100 cursor-pointer"
          >
            {editing ? (
              <>
                <Check className="w-3.5 h-3.5" />
                <span>Xong</span>
              </>
            ) : (
              <>
                <Pencil className="w-3.5 h-3.5" />
                <span>Sửa thông tin STK</span>
              </>
            )}
          </button>
        )}
      </div>

      {policy.showPolicy && (
        <div className="mt-3.5 pt-3.5 border-t border-[#CBD5E1] print:mt-2 print:pt-3">
          {editing ? (
            <div className="no-print grid grid-cols-1 md:grid-cols-2 gap-3 text-[13px]">
              <div>
                <label className="block text-[12px] font-semibold text-[#111827] mb-1">
                  Đơn vị thụ hưởng
                </label>
                <input
                  type="text"
                  value={policy.bankOwner}
                  onChange={(e) => update('bankOwner', e.target.value)}
                  className="w-full px-3 py-1.5 bg-white border border-[#CBD5E1] rounded-md focus:outline-none focus:ring-2 focus:ring-[#9BE931]"
                />
              </div>
              <div>
                <label className="block text-[12px] font-semibold text-[#111827] mb-1">
                  Số tài khoản
                </label>
                <input
                  type="text"
                  value={policy.bankAccount}
                  onChange={(e) => update('bankAccount', e.target.value)}
                  className="w-full px-3 py-1.5 tabular-nums bg-white border border-[#CBD5E1] rounded-md focus:outline-none focus:ring-2 focus:ring-[#9BE931]"
                />
              </div>
              <div>
                <label className="block text-[12px] font-semibold text-[#111827] mb-1">
                  Ngân hàng
                </label>
                <input
                  type="text"
                  value={policy.bankName}
                  onChange={(e) => update('bankName', e.target.value)}
                  className="w-full px-3 py-1.5 bg-white border border-[#CBD5E1] rounded-md focus:outline-none focus:ring-2 focus:ring-[#9BE931]"
                />
              </div>
              <div>
                <label className="block text-[12px] font-semibold text-[#111827] mb-1">
                  Cú pháp chuyển khoản
                </label>
                <input
                  type="text"
                  value={policy.transferContent}
                  onChange={(e) => update('transferContent', e.target.value)}
                  className="w-full px-3 py-1.5 bg-white border border-[#CBD5E1] rounded-md focus:outline-none focus:ring-2 focus:ring-[#9BE931]"
                />
              </div>
              <div className="md:col-span-2">
                <label className="block text-[12px] font-semibold text-[#111827] mb-1">
                  Quy định hoàn/hủy &amp; triển khai
                </label>
                <textarea
                  rows={3}
                  value={policy.refundNote}
                  onChange={(e) => update('refundNote', e.target.value)}
                  className="w-full px-3 py-1.5 bg-white border border-[#CBD5E1] rounded-md focus:outline-none focus:ring-2 focus:ring-[#9BE931]"
                />
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-[12.5px] leading-relaxed text-[#111827]">
              <div>
                <h3 className="font-bold text-[#0F294A] mb-1.5">
                  1. THÔNG TIN THANH TOÁN CHUYỂN KHOẢN
                </h3>
                <div className="space-y-0.5">
                  <div>
                    <span className="text-[#6B7280]">Đơn vị thụ hưởng: </span>
                    <strong className="font-semibold">{policy.bankOwner}</strong>
                  </div>
                  <div>
                    <span className="text-[#6B7280]">Số tài khoản: </span>
                    <strong className="font-semibold tabular-nums text-[#0F294A]">
                      {policy.bankAccount}
                    </strong>
                  </div>
                  <div>
                    <span className="text-[#6B7280]">Ngân hàng: </span>
                    <span>{policy.bankName}</span>
                  </div>
                  <div>
                    <span className="text-[#6B7280]">Nội dung CK: </span>
                    <em className="text-[#111827]">{policy.transferContent}</em>
                  </div>
                </div>
              </div>

              <div>
                <h3 className="font-bold text-[#0F294A] mb-1.5">
                  2. QUY ĐỊNH CHUNG &amp; HOÀN HỦY
                </h3>
                <div className="whitespace-pre-line text-[#111827]">
                  {policy.refundNote}
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
