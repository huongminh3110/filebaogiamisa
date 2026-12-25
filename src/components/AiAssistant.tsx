import { useState } from 'react';
import {
  Wand2,
  ShoppingCart,
  ArrowRight,
  AlertCircle,
  X,
} from 'lucide-react';
import { CatalogItem, PlanKey, ResolvedAiItem } from '../types';
import { fetchAiRecommendation } from '../services/aiService';
import { formatVND } from '../utils/formatters';

interface AiAssistantProps {
  catalog: CatalogItem[];
  onApplyToCart: (items: ResolvedAiItem[]) => void;
  onApplyToPlan: (planKey: PlanKey, items: ResolvedAiItem[]) => void;
}

const SAMPLE_SCENARIOS = [
  {
    label: 'DN mới 2026 thuê DV 3 năm',
    prompt:
      'Doanh nghiệp mới thành lập năm 2026 cần thuê dịch vụ kế toán trọn gói 3 năm, có sẵn hóa đơn đầu ra, chữ ký số và BHXH.',
  },
  {
    label: 'F&B 5.000 HĐ máy tính tiền',
    prompt:
      'Quán ăn F&B cần xuất khoảng 5.000 hóa đơn từ máy tính tiền, chưa dùng phần mềm kế toán MISA và cần thêm chữ ký số từ xa 3 năm.',
  },
  {
    label: 'DN thương mại tự làm kế toán 3 năm',
    prompt:
      'Doanh nghiệp thương mại mua ASP Kế toán DN Enterprise 3 năm, hóa đơn điện tử thường 2.000 số, INBOT 3 năm gói 1.000 số, USB Token 3 năm và BHXH 3 năm.',
  },
];

export default function AiAssistant({
  catalog,
  onApplyToCart,
  onApplyToPlan,
}: AiAssistantProps) {
  const [scenario, setScenario] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState<{
    summary: string;
    items: ResolvedAiItem[];
  } | null>(null);

  const handleAnalyze = async (customPrompt?: string) => {
    const query = (customPrompt ?? scenario).trim();
    if (!query || loading) return;

    setLoading(true);
    setError('');
    try {
      const data = await fetchAiRecommendation(query, catalog);
      const resolved: ResolvedAiItem[] = data.items
        .map((rec) => {
          const found = catalog.find((c) => c.id === rec.id);
          if (!found) return null;
          return {
            ...found,
            qty: Math.max(1, Math.round(Number(rec.qty) || 1)),
            term: rec.term || found.unit,
            reason: rec.reason || found.desc,
          };
        })
        .filter((item): item is ResolvedAiItem => item !== null);

      if (resolved.length === 0) {
        setError('Không tìm thấy mã sản phẩm phù hợp trong danh mục. Vui lòng mô tả cụ thể hơn.');
        setResult(null);
      } else {
        setResult({
          summary: data.summary || 'Đề xuất cấu hình sản phẩm MISA phù hợp:',
          items: resolved,
        });
      }
    } catch (err: unknown) {
      const msg =
        err instanceof Error ? err.message : 'Không thể kết nối Trợ lý AI.';
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  const estimatedTotal = result
    ? result.items.reduce((sum, it) => sum + it.salePrice * it.qty, 0)
    : 0;

  return (
    <section className="no-print bg-white border border-[#CBD5E1] rounded-lg p-5 mb-5">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-2.5 mb-3">
        <div>
          <h2 className="text-[15px] font-bold text-[#0F294A] flex items-center gap-2">
            <Wand2 className="w-4 h-4 text-[#0F294A]" />
            <span>Trợ lý AI gợi ý cấu hình báo giá</span>
          </h2>
          <p className="text-[12.5px] text-[#6B7280] mt-0.5">
            Mô tả nhanh nhu cầu khách hàng để nhận danh sách sản phẩm, số lượng và kỳ hạn chuẩn danh mục bán lẻ MISA.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {SAMPLE_SCENARIOS.map((sample) => (
            <button
              key={sample.label}
              type="button"
              onClick={() => setScenario(sample.prompt)}
              className="px-2.5 py-1 text-[12px] font-medium text-[#0F294A] bg-[#F8FAFC] border border-[#CBD5E1] rounded-md hover:bg-slate-100 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              {sample.label}
            </button>
          ))}
        </div>
      </div>

      <div className="flex flex-col sm:flex-row gap-2">
        <input
          type="text"
          value={scenario}
          onChange={(e) => setScenario(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') handleAnalyze();
          }}
          placeholder="Nhập tình huống khách hàng (VD: công ty mới thành lập, xuất ~1.000 HĐ/năm, cần CKS từ xa 3 năm)..."
          className="flex-1 px-3.5 py-2 text-[13.5px] text-[#111827] bg-white border border-[#CBD5E1] rounded-md focus:outline-none focus:ring-2 focus:ring-[#9BE931] focus:border-[#0F294A]"
        />
        <button
          type="button"
          onClick={() => handleAnalyze()}
          disabled={loading || !scenario.trim()}
          className="inline-flex items-center justify-center gap-2 px-5 py-2 text-[13.5px] font-semibold text-white bg-[#0F294A] rounded-md hover:bg-[#173963] disabled:opacity-50 disabled:cursor-not-allowed transition-colors cursor-pointer whitespace-nowrap shrink-0 min-w-[148px]"
        >
          {loading ? (
            <>
              <span>Đang phân tích</span>
              <span className="ai-dots" aria-label="Đang xử lý">
                <span />
                <span />
                <span />
              </span>
            </>
          ) : (
            <span>Gợi ý cấu hình</span>
          )}
        </button>
      </div>

      {error && (
        <div
          role="alert"
          className="mt-3 flex items-start gap-2 px-3.5 py-2.5 text-[13px] text-red-800 bg-red-50 border border-red-200 rounded-md"
        >
          <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {result && (
        <div className="mt-4 pt-4 border-t border-[#CBD5E1]">
          <div className="flex items-start justify-between gap-3 mb-3">
            <p className="text-[13.5px] text-[#111827]">
              <strong className="text-[#0F294A]">Tư vấn đề xuất: </strong>
              {result.summary}
            </p>
            <button
              type="button"
              onClick={() => setResult(null)}
              aria-label="Đóng gợi ý AI"
              className="p-1 text-[#6B7280] hover:text-[#111827] rounded cursor-pointer shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="overflow-x-auto mb-3">
            <table className="misa-table">
              <thead>
                <tr>
                  <th>Sản phẩm đề xuất</th>
                  <th className="w-28">SL / Kỳ hạn</th>
                  <th className="w-32 text-right">Thành tiền</th>
                  <th>Lý do chọn</th>
                </tr>
              </thead>
              <tbody>
                {result.items.map((item) => (
                  <tr key={item.id}>
                    <td className="font-semibold text-[#111827]">{item.name}</td>
                    <td className="tabular-nums text-[#111827]">
                      {item.qty} × {item.term}
                    </td>
                    <td className="tabular-nums text-right font-semibold text-[#0F294A]">
                      {formatVND(item.salePrice * item.qty)}
                    </td>
                    <td className="text-[12.5px] text-[#6B7280]">{item.reason}</td>
                  </tr>
                ))}
                <tr className="bg-[#F8FAFC]">
                  <td colSpan={2} className="font-semibold text-right text-[#0F294A]">
                    Tạm tính dự kiến (chưa gồm VAT)
                  </td>
                  <td className="tabular-nums text-right font-bold text-[#0F294A]">
                    {formatVND(estimatedTotal)}
                  </td>
                  <td />
                </tr>
              </tbody>
            </table>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => onApplyToCart(result.items)}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-[13px] font-semibold text-[#0F294A] bg-[#9BE931] border border-[#82cc1d] rounded-md hover:bg-[#8ede22] transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <ShoppingCart className="w-3.5 h-3.5" />
              <span>Đổ vào Giỏ hàng</span>
            </button>

            <button
              type="button"
              onClick={() => onApplyToPlan('A', result.items)}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-[13px] font-semibold text-[#0F294A] bg-white border border-[#CBD5E1] rounded-md hover:bg-slate-50 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <ArrowRight className="w-3.5 h-3.5" />
              <span>Đổ vào PA A</span>
            </button>

            <button
              type="button"
              onClick={() => onApplyToPlan('B', result.items)}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-[13px] font-semibold text-[#0F294A] bg-white border border-[#CBD5E1] rounded-md hover:bg-slate-50 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <ArrowRight className="w-3.5 h-3.5" />
              <span>Đổ vào PA B</span>
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
