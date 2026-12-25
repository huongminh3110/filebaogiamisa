import { ChangeEvent, Fragment, useMemo, useRef, useState } from 'react';
import {
  Plus,
  Search,
  ChevronDown,
  Edit2,
  Trash2,
  Download,
  Upload,
  RotateCcw,
  ChevronsUpDown,
  Check,
  Gift,
} from 'lucide-react';
import { GROUPS } from '../data/catalog';
import { CatalogItem, GroupId } from '../types';
import { formatVND } from '../utils/formatters';

interface CatalogSectionProps {
  catalog: CatalogItem[];
  cartItemIds: Set<string>;
  customCount: number;
  showInternalFlagsInPrint: boolean;
  onToggleInternalFlagsInPrint: (checked: boolean) => void;
  onAddToCart: (item: CatalogItem) => void;
  onOpenAddModal: (groupId: GroupId) => void;
  onEditCustom: (item: CatalogItem) => void;
  onDeleteCustom: (id: string) => void;
  onExportJson: () => void;
  onImportJson: (e: ChangeEvent<HTMLInputElement>) => void;
  onRequestResetCatalog: () => void;
}

export default function CatalogSection({
  catalog,
  cartItemIds,
  customCount,
  showInternalFlagsInPrint,
  onToggleInternalFlagsInPrint,
  onAddToCart,
  onOpenAddModal,
  onEditCustom,
  onDeleteCustom,
  onExportJson,
  onImportJson,
  onRequestResetCatalog,
}: CatalogSectionProps) {
  const [search, setSearch] = useState('');
  const [selectedGroup, setSelectedGroup] = useState<'ALL' | GroupId>('ALL');
  const [openGroups, setOpenGroups] = useState<Record<GroupId, boolean>>({
    group_1: true,
    group_2: true,
    group_3: true,
    group_4: false,
    group_5: false,
    group_6: false,
  });

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const normalizedQuery = search.trim().toLowerCase();

  const allExpanded = useMemo(
    () => GROUPS.every((g) => openGroups[g.id]),
    [openGroups]
  );

  const toggleAllGroups = (expand: boolean) => {
    setOpenGroups({
      group_1: expand,
      group_2: expand,
      group_3: expand,
      group_4: expand,
      group_5: expand,
      group_6: expand,
    });
  };

  const toggleGroup = (id: GroupId) => {
    setOpenGroups((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const visibleGroups = GROUPS.filter(
    (g) => selectedGroup === 'ALL' || g.id === selectedGroup
  );

  return (
    <section className="no-print bg-white border border-[#CBD5E1] rounded-lg p-5 mb-6">
      {/* Toolbar */}
      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3 pb-4 border-b border-[#CBD5E1]">
        <div className="flex flex-wrap items-center gap-2 flex-1">
          <div className="relative flex-1 min-w-[220px] max-w-md">
            <Search className="w-4 h-4 text-[#6B7280] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                if (e.target.value.trim()) {
                  toggleAllGroups(true);
                }
              }}
              placeholder="Tìm tên sản phẩm, số lượng HĐ, kỳ hạn, mã gói..."
              className="w-full pl-9 pr-3 py-1.5 text-[13px] text-[#111827] bg-white border border-[#CBD5E1] rounded-md focus:outline-none focus:ring-2 focus:ring-[#9BE931] focus:border-[#0F294A]"
            />
          </div>

          <select
            aria-label="Lọc theo nhóm"
            value={selectedGroup}
            onChange={(e) => setSelectedGroup(e.target.value as 'ALL' | GroupId)}
            className="px-3 py-1.5 text-[13px] text-[#111827] bg-white border border-[#CBD5E1] rounded-md focus:outline-none focus:ring-2 focus:ring-[#9BE931] focus:border-[#0F294A]"
          >
            <option value="ALL">Tất cả 6 nhóm ({catalog.length})</option>
            {GROUPS.map((g) => (
              <option key={g.id} value={g.id}>
                {g.title}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => toggleAllGroups(!allExpanded)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-[12.5px] font-medium text-[#0F294A] bg-white border border-[#CBD5E1] rounded-md hover:bg-slate-50 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <ChevronsUpDown className="w-3.5 h-3.5" />
            <span>{allExpanded ? 'Thu gọn tất cả' : 'Mở tất cả'}</span>
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => onOpenAddModal(selectedGroup === 'ALL' ? 'group_1' : selectedGroup)}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-[13px] font-semibold text-[#0F294A] bg-[#9BE931] border border-[#82cc1d] rounded-md hover:bg-[#8ede22] transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>Thêm mục</span>
          </button>

          <button
            type="button"
            onClick={onExportJson}
            title="Xuất danh mục tùy chỉnh ra file JSON"
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-[12.5px] font-medium text-[#111827] bg-white border border-[#CBD5E1] rounded-md hover:bg-slate-50 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Xuất JSON</span>
          </button>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            title="Nhập danh mục tùy chỉnh từ file JSON"
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-[12.5px] font-medium text-[#111827] bg-white border border-[#CBD5E1] rounded-md hover:bg-slate-50 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Upload className="w-3.5 h-3.5" />
            <span>Nhập JSON</span>
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept=".json,application/json"
            className="hidden"
            onChange={onImportJson}
          />

          <button
            type="button"
            onClick={onRequestResetCatalog}
            disabled={customCount === 0}
            title="Khôi phục danh mục gốc (xóa mục tùy chỉnh)"
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-[12.5px] font-medium text-[#111827] bg-white border border-[#CBD5E1] rounded-md hover:bg-slate-50 disabled:opacity-45 disabled:cursor-not-allowed transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Khôi phục gốc</span>
          </button>
        </div>
      </div>

      {/* Group filter quick bar + internal flag print option */}
      <div className="flex flex-wrap items-center justify-between gap-2 py-3 text-[12.5px]">
        <div className="flex flex-wrap items-center gap-1">
          <button
            type="button"
            onClick={() => setSelectedGroup('ALL')}
            className={`px-2.5 py-1 rounded-md font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
              selectedGroup === 'ALL'
                ? 'bg-[#0F294A] text-white'
                : 'text-[#6B7280] hover:bg-slate-100 hover:text-[#111827]'
            }`}
          >
            Tất cả
          </button>
          {GROUPS.map((g) => (
            <button
              key={g.id}
              type="button"
              onClick={() => {
                setSelectedGroup(g.id);
                setOpenGroups((prev) => ({ ...prev, [g.id]: true }));
              }}
              className={`px-2.5 py-1 rounded-md font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                selectedGroup === g.id
                  ? 'bg-[#0F294A] text-white'
                  : 'text-[#6B7280] hover:bg-slate-100 hover:text-[#111827]'
              }`}
            >
              {g.roman}. {g.shortTitle}
            </button>
          ))}
        </div>

        <label className="inline-flex items-center gap-2 text-[12px] text-[#6B7280] cursor-pointer select-none">
          <input
            type="checkbox"
            checked={showInternalFlagsInPrint}
            onChange={(e) => onToggleInternalFlagsInPrint(e.target.checked)}
            className="rounded border-[#CBD5E1] accent-[#0F294A]"
          />
          <span>Hiện cờ nội bộ (&ldquo;cần xác nhận MISA&rdquo;) khi in</span>
        </label>
      </div>

      {/* 6 Accordion Groups */}
      <div className="space-y-3 mt-1">
        {visibleGroups.map((group) => {
          const groupItems = catalog.filter((item) => {
            if (item.groupId !== group.id) return false;
            if (!normalizedQuery) return true;
            return (
              item.name.toLowerCase().includes(normalizedQuery) ||
              item.desc.toLowerCase().includes(normalizedQuery) ||
              item.unit.toLowerCase().includes(normalizedQuery) ||
              (item.subGroup || '').toLowerCase().includes(normalizedQuery)
            );
          });

          const isOpen = !!openGroups[group.id];

          // Group items by subGroup preserving insertion order
          const subGroupOrder: string[] = [];
          const subGroupMap = new Map<string, CatalogItem[]>();
          groupItems.forEach((item) => {
            const key = item.subGroup || '';
            if (!subGroupMap.has(key)) {
              subGroupOrder.push(key);
              subGroupMap.set(key, []);
            }
            subGroupMap.get(key)!.push(item);
          });

          return (
            <div
              key={group.id}
              className="border border-[#CBD5E1] rounded-lg overflow-hidden bg-white"
            >
              {/* Accordion Header */}
              <div className="flex items-center justify-between gap-2 bg-[#F8FAFC] px-4 py-2.5 border-b border-transparent data-[open=true]:border-[#CBD5E1]" data-open={isOpen}>
                <button
                  type="button"
                  onClick={() => toggleGroup(group.id)}
                  aria-expanded={isOpen}
                  className="flex items-center gap-2.5 flex-1 text-left cursor-pointer min-w-0"
                >
                  <ChevronDown
                    className={`w-4 h-4 text-[#0F294A] shrink-0 transition-transform duration-200 ${
                      isOpen ? 'rotate-0' : '-rotate-90'
                    }`}
                  />
                  <span className="font-bold text-[14px] text-[#0F294A] truncate">
                    {group.title}
                  </span>
                  <span className="text-[12px] text-[#6B7280] tabular-nums shrink-0">
                    ({groupItems.length} mục)
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => onOpenAddModal(group.id)}
                  title={`Thêm mục tùy chỉnh vào ${group.title}`}
                  aria-label={`Thêm mục vào ${group.title}`}
                  className="inline-flex items-center gap-1 px-2.5 py-1 text-[12px] font-semibold text-[#0F294A] bg-white border border-[#CBD5E1] rounded hover:bg-[#9BE931]/30 hover:border-[#0F294A] transition-colors cursor-pointer shrink-0"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Thêm</span>
                </button>
              </div>

              {/* Smooth CSS Grid Accordion Content */}
              <div className={`accordion-content ${isOpen ? 'open' : ''}`}>
                <div className="accordion-inner">
                  <div className="px-4 py-2 bg-white text-[12.5px] text-[#6B7280] border-b border-[#CBD5E1]">
                    <span className="font-semibold text-[#111827]">Ghi chú: </span>
                    {group.note}
                  </div>

                  {groupItems.length === 0 ? (
                    <div className="px-4 py-6 text-center text-[13px] text-[#6B7280]">
                      Không tìm thấy sản phẩm phù hợp với từ khóa &ldquo;{search}&rdquo;.
                    </div>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="misa-table">
                        <thead>
                          <tr>
                            <th>Sản phẩm / Dịch vụ</th>
                            <th className="w-36">Đơn vị / Kỳ hạn</th>
                            <th className="w-36 text-right">Giá niêm yết</th>
                            <th className="w-36 text-right">Giá bán</th>
                            <th className="w-40 text-center">Chọn vào giỏ</th>
                          </tr>
                        </thead>
                        <tbody>
                          {subGroupOrder.map((subKey) => {
                            const rows = subGroupMap.get(subKey) || [];
                            return (
                              <Fragment key={subKey || 'default'}>
                                {subKey && subGroupOrder.length > 1 && (
                                  <tr className="bg-[#F8FAFC]">
                                    <td
                                      colSpan={5}
                                      className="font-semibold text-[12.5px] text-[#0F294A] py-1.5 px-3"
                                    >
                                      {subKey}
                                    </td>
                                  </tr>
                                )}
                                {rows.map((item) => {
                                  const hasDiscount = item.listPrice > item.salePrice;
                                  const inCart = cartItemIds.has(item.id);

                                  return (
                                    <tr
                                      key={item.id}
                                      className="hover:bg-slate-50/80 transition-colors"
                                    >
                                      <td>
                                        <div className="flex flex-wrap items-center gap-2">
                                          <span className="font-semibold text-[#111827]">
                                            {item.name}
                                          </span>
                                          {item.isCustom && (
                                            <span className="inline-block px-1.5 py-0.5 text-[11px] font-semibold bg-[#9BE931] text-[#0F294A] rounded">
                                              Tùy chỉnh
                                            </span>
                                          )}
                                          {!item.isCustom && item.isEdited && (
                                            <span className="inline-block px-1.5 py-0.5 text-[11px] font-semibold bg-amber-100 text-amber-900 border border-amber-300 rounded">
                                              Đã sửa
                                            </span>
                                          )}
                                          {item.internalFlag && (
                                            <span className="inline-block px-1.5 py-0.5 text-[11px] font-semibold bg-amber-100 text-amber-900 border border-amber-300 rounded">
                                              Nội bộ: {item.internalFlag}
                                            </span>
                                          )}
                                        </div>
                                        <div className="text-[12px] text-[#6B7280] mt-0.5">
                                          {item.desc}
                                          {item.promoNote && (
                                            <span className="text-[#DC2626] font-semibold">
                                              {' '}
                                              · {item.promoNote}
                                            </span>
                                          )}
                                        </div>
                                        {item.bonusNote && (
                                          <div className="mt-1 flex items-start gap-1.5 text-[11.5px] font-semibold text-[#DC2626] leading-snug">
                                            <Gift className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                                            <span className="whitespace-pre-line">{item.bonusNote}</span>
                                          </div>
                                        )}
                                      </td>

                                      <td className="text-[#111827] whitespace-nowrap">
                                        {item.unit}
                                      </td>

                                      <td className="tabular-nums text-right whitespace-nowrap">
                                        {hasDiscount ? (
                                          <span className="line-through text-[#6B7280] text-[12.5px]">
                                            {formatVND(item.listPrice)}
                                          </span>
                                        ) : (
                                          <span className="text-[#111827]">
                                            {formatVND(item.listPrice)}
                                          </span>
                                        )}
                                      </td>

                                      <td className="tabular-nums text-right font-bold text-[#0F294A] whitespace-nowrap">
                                        {formatVND(item.salePrice)}
                                      </td>

                                      <td className="text-center whitespace-nowrap">
                                        <div className="inline-flex items-center gap-1.5">
                                          <button
                                            type="button"
                                            onClick={() => onAddToCart(item)}
                                            className={`inline-flex items-center gap-1 px-3 py-1 text-[12.5px] font-semibold rounded transition-colors cursor-pointer ${
                                              inCart
                                                ? 'bg-[#0F294A] text-white hover:bg-[#173963]'
                                                : 'bg-[#9BE931] text-[#0F294A] border border-[#82cc1d] hover:bg-[#8ede22]'
                                            }`}
                                          >
                                            {inCart ? (
                                              <>
                                                <Check className="w-3.5 h-3.5" />
                                                <span>Thêm nữa</span>
                                              </>
                                            ) : (
                                              <>
                                                <Plus className="w-3.5 h-3.5" />
                                                <span>Chọn</span>
                                              </>
                                            )}
                                          </button>

                                          <button
                                            type="button"
                                            onClick={() => onEditCustom(item)}
                                            title="Sửa trực tiếp sản phẩm / dịch vụ"
                                            aria-label={`Sửa ${item.name}`}
                                            className="p-1.5 text-[#0F294A] bg-white border border-[#CBD5E1] rounded hover:bg-slate-100 cursor-pointer"
                                          >
                                            <Edit2 className="w-3.5 h-3.5" />
                                          </button>

                                          {item.isCustom && (
                                            <button
                                              type="button"
                                              onClick={() => onDeleteCustom(item.id)}
                                              title="Xóa mục tùy chỉnh"
                                              aria-label={`Xóa ${item.name}`}
                                              className="p-1.5 text-red-600 bg-white border border-[#CBD5E1] rounded hover:bg-red-50 cursor-pointer"
                                            >
                                              <Trash2 className="w-3.5 h-3.5" />
                                            </button>
                                          )}
                                        </div>
                                      </td>
                                    </tr>
                                  );
                                })}
                              </Fragment>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
