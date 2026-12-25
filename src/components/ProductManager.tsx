import { ChangeEvent, useMemo, useRef, useState } from 'react';
import {
  Plus,
  Search,
  Edit2,
  Trash2,
  Copy,
  Download,
  Upload,
  RotateCcw,
  Gift,
  ShoppingCart,
} from 'lucide-react';
import { GROUPS } from '../data/catalog';
import { CatalogItem, GroupId } from '../types';
import { formatVND } from '../utils/formatters';

interface ProductManagerProps {
  catalog: CatalogItem[];
  customCount: number;
  onOpenAddModal: (groupId: GroupId) => void;
  onEditCustom: (item: CatalogItem) => void;
  onCloneToCustom: (item: CatalogItem) => void;
  onDeleteCustom: (id: string) => void;
  onAddToCart: (item: CatalogItem) => void;
  onExportJson: () => void;
  onImportJson: (e: ChangeEvent<HTMLInputElement>) => void;
  onRequestResetCatalog: () => void;
}

export default function ProductManager({
  catalog,
  customCount,
  onOpenAddModal,
  onEditCustom,
  onCloneToCustom,
  onDeleteCustom,
  onAddToCart,
  onExportJson,
  onImportJson,
  onRequestResetCatalog,
}: ProductManagerProps) {
  const [search, setSearch] = useState('');
  const [groupFilter, setGroupFilter] = useState<'ALL' | GroupId>('ALL');
  const [onlyCustom, setOnlyCustom] = useState(false);
  const fileRef = useRef<HTMLInputElement | null>(null);

  const normalized = search.trim().toLowerCase();

  const filteredItems = useMemo(() => {
    return catalog.filter((item) => {
      if (onlyCustom && !item.isCustom) return false;
      if (groupFilter !== 'ALL' && item.groupId !== groupFilter) return false;
      if (!normalized) return true;
      return (
        item.name.toLowerCase().includes(normalized) ||
        item.desc.toLowerCase().includes(normalized) ||
        (item.bonusNote || '').toLowerCase().includes(normalized) ||
        item.unit.toLowerCase().includes(normalized) ||
        (item.subGroup || '').toLowerCase().includes(normalized)
      );
    });
  }, [catalog, groupFilter, normalized, onlyCustom]);

  const groupTitleMap = useMemo(
    () => Object.fromEntries(GROUPS.map((g) => [g.id, `${g.roman}. ${g.shortTitle}`])),
    []
  );

  return (
    <section className="no-print bg-white border border-[#CBD5E1] rounded-lg p-5 mb-6">
      {/* Header & Big Add Button */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pb-4 border-b border-[#CBD5E1]">
        <div>
          <h2 className="text-[16px] font-bold text-[#0F294A]">
            Kho quản lý mục sản phẩm
          </h2>
          <p className="text-[12.5px] text-[#6B7280] mt-0.5 tabular-nums">
            Tổng {catalog.length} mục ({catalog.length - customCount} gốc MISA ·{' '}
            <strong className="text-[#0F294A]">{customCount} mục tùy chỉnh</strong>). Dữ liệu tùy chỉnh lưu vĩnh viễn trên trình duyệt.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => onOpenAddModal(groupFilter === 'ALL' ? 'group_1' : groupFilter)}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-[13.5px] font-bold text-[#0F294A] bg-[#9BE931] border border-[#82cc1d] rounded-md hover:bg-[#8ede22] transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4 stroke-[2.5]" />
            <span>Thêm sản phẩm mới</span>
          </button>

          <button
            type="button"
            onClick={onExportJson}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-[12.5px] font-medium text-[#111827] bg-white border border-[#CBD5E1] rounded-md hover:bg-slate-50 cursor-pointer whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Xuất JSON</span>
          </button>

          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-[12.5px] font-medium text-[#111827] bg-white border border-[#CBD5E1] rounded-md hover:bg-slate-50 cursor-pointer whitespace-nowrap"
          >
            <Upload className="w-3.5 h-3.5" />
            <span>Nhập JSON</span>
          </button>
          <input
            ref={fileRef}
            type="file"
            accept=".json,application/json"
            className="hidden"
            onChange={onImportJson}
          />

          <button
            type="button"
            onClick={onRequestResetCatalog}
            disabled={customCount === 0}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-[12.5px] font-medium text-[#111827] bg-white border border-[#CBD5E1] rounded-md hover:bg-slate-50 disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer whitespace-nowrap"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Khôi phục gốc</span>
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="py-3.5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2 flex-1">
          <div className="relative flex-1 min-w-[220px] max-w-md">
            <Search className="w-4 h-4 text-[#6B7280] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Tìm sản phẩm, quà tặng, kỳ hạn..."
              className="w-full pl-9 pr-3 py-1.5 text-[13px] text-[#111827] bg-white border border-[#CBD5E1] rounded-md focus:outline-none focus:ring-2 focus:ring-[#9BE931] focus:border-[#0F294A]"
            />
          </div>

          <select
            aria-label="Lọc theo nhóm"
            value={groupFilter}
            onChange={(e) => setGroupFilter(e.target.value as 'ALL' | GroupId)}
            className="px-3 py-1.5 text-[13px] text-[#111827] bg-white border border-[#CBD5E1] rounded-md focus:outline-none focus:ring-2 focus:ring-[#9BE931] focus:border-[#0F294A]"
          >
            <option value="ALL">Tất cả 6 nhóm</option>
            {GROUPS.map((g) => (
              <option key={g.id} value={g.id}>
                {g.title}
              </option>
            ))}
          </select>

          <label className="inline-flex items-center gap-2 px-3 py-1.5 text-[12.5px] font-medium text-[#111827] bg-[#F8FAFC] border border-[#CBD5E1] rounded-md cursor-pointer select-none whitespace-nowrap">
            <input
              type="checkbox"
              checked={onlyCustom}
              onChange={(e) => setOnlyCustom(e.target.checked)}
              className="rounded border-[#CBD5E1] accent-[#0F294A]"
            />
            <span>Chỉ hiện mục tùy chỉnh ({customCount})</span>
          </label>
        </div>

        <span className="text-[12.5px] text-[#6B7280] tabular-nums">
          Đang hiển thị {filteredItems.length} mục
        </span>
      </div>

      {/* Quick + Add per group strip */}
      <div className="mb-3.5 flex flex-wrap items-center gap-1.5">
        <span className="text-[12px] font-semibold text-[#6B7280] mr-1">
          Thêm nhanh vào nhóm:
        </span>
        {GROUPS.map((g) => (
          <button
            key={g.id}
            type="button"
            onClick={() => onOpenAddModal(g.id)}
            className="inline-flex items-center gap-1 px-2.5 py-1 text-[12px] font-semibold text-[#0F294A] bg-[#F8FAFC] border border-[#CBD5E1] rounded hover:bg-[#9BE931]/40 hover:border-[#0F294A] transition-colors cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-3 h-3" />
            <span>
              {g.roman}. {g.shortTitle}
            </span>
          </button>
        ))}
      </div>

      {/* Management Table */}
      <div className="overflow-x-auto">
        <table className="misa-table">
          <thead>
            <tr>
              <th className="w-36">Nhóm</th>
              <th>Tên sản phẩm / Dịch vụ &amp; Tặng kèm</th>
              <th className="w-28">Đơn vị</th>
              <th className="w-32 text-right">Giá niêm yết</th>
              <th className="w-32 text-right">Giá bán</th>
              <th className="w-44 text-center">Quản lý</th>
            </tr>
          </thead>
          <tbody>
            {filteredItems.length === 0 ? (
              <tr>
                <td colSpan={6} className="text-center py-8 text-[13px] text-[#6B7280]">
                  <p className="mb-3">
                    {onlyCustom
                      ? 'Bạn chưa thêm sản phẩm tùy chỉnh nào.'
                      : 'Không tìm thấy sản phẩm phù hợp.'}
                  </p>
                  <button
                    type="button"
                    onClick={() => onOpenAddModal(groupFilter === 'ALL' ? 'group_1' : groupFilter)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-[13px] font-semibold text-[#0F294A] bg-[#9BE931] border border-[#82cc1d] rounded-md hover:bg-[#8ede22] cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Thêm sản phẩm đầu tiên</span>
                  </button>
                </td>
              </tr>
            ) : (
              filteredItems.map((item) => (
                <tr key={item.id} className="hover:bg-slate-50/80 transition-colors">
                  <td className="text-[12.5px] font-medium text-[#0F294A] whitespace-nowrap">
                    {groupTitleMap[item.groupId]}
                  </td>
                  <td>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold text-[#111827]">
                        {item.name}
                      </span>
                      {item.isCustom ? (
                        <span className="inline-block px-1.5 py-0.5 text-[11px] font-semibold bg-[#9BE931] text-[#0F294A] rounded">
                          Tùy chỉnh
                        </span>
                      ) : item.isEdited ? (
                        <span className="inline-block px-1.5 py-0.5 text-[11px] font-semibold bg-amber-100 text-amber-900 border border-amber-300 rounded">
                          Đã sửa
                        </span>
                      ) : (
                        <span className="text-[11px] text-[#6B7280]">Gốc MISA</span>
                      )}
                    </div>
                    {item.desc && (
                      <div className="text-[12px] text-[#6B7280] mt-0.5">
                        {item.desc}
                      </div>
                    )}
                    {item.bonusNote && (
                      <div className="mt-1 flex items-start gap-1.5 text-[11.5px] font-semibold text-[#DC2626] leading-snug">
                        <Gift className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                        <span className="whitespace-pre-line">{item.bonusNote}</span>
                      </div>
                    )}
                  </td>
                  <td className="text-[12.5px] text-[#111827] whitespace-nowrap">
                    {item.unit}
                  </td>
                  <td className="tabular-nums text-right whitespace-nowrap text-[12.5px]">
                    {item.listPrice > item.salePrice ? (
                      <span className="line-through text-[#6B7280]">
                        {formatVND(item.listPrice)}
                      </span>
                    ) : (
                      <span>{formatVND(item.listPrice)}</span>
                    )}
                  </td>
                  <td className="tabular-nums text-right font-bold text-[#0F294A] whitespace-nowrap">
                    {formatVND(item.salePrice)}
                  </td>
                  <td className="text-center whitespace-nowrap">
                    <div className="inline-flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => onAddToCart(item)}
                        title="Thêm vào giỏ hàng"
                        aria-label={`Thêm ${item.name} vào giỏ`}
                        className="p-1.5 text-[#0F294A] bg-[#9BE931]/50 border border-[#82cc1d] rounded hover:bg-[#9BE931] cursor-pointer"
                      >
                        <ShoppingCart className="w-3.5 h-3.5" />
                      </button>

                      <button
                        type="button"
                        onClick={() => onEditCustom(item)}
                        title="Sửa trực tiếp sản phẩm / dịch vụ"
                        aria-label={`Sửa ${item.name}`}
                        className="inline-flex items-center gap-1 px-2 py-1 text-[11.5px] font-semibold text-[#0F294A] bg-white border border-[#CBD5E1] rounded hover:bg-slate-100 cursor-pointer"
                      >
                        <Edit2 className="w-3 h-3" />
                        <span>Sửa</span>
                      </button>

                      {item.isCustom ? (
                        <button
                          type="button"
                          onClick={() => onDeleteCustom(item.id)}
                          title="Xóa sản phẩm"
                          aria-label={`Xóa ${item.name}`}
                          className="p-1.5 text-red-600 bg-white border border-[#CBD5E1] rounded hover:bg-red-50 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => onCloneToCustom(item)}
                          title="Nhân bản thành một dòng sản phẩm riêng"
                          aria-label={`Nhân bản ${item.name}`}
                          className="p-1.5 text-[#0F294A] bg-white border border-[#CBD5E1] rounded hover:bg-slate-100 cursor-pointer"
                        >
                          <Copy className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}
