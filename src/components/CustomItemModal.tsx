import { FormEvent, useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { GROUPS } from '../data/catalog';
import { CatalogItem, GroupId } from '../types';

export interface CustomItemFormData {
  groupId: GroupId;
  subGroup: string;
  name: string;
  unit: string;
  listPrice: number;
  salePrice: number;
  years: number;
  bonusNote: string;
  desc: string;
}

interface CustomItemModalProps {
  isOpen: boolean;
  initialGroupId: GroupId;
  editingItem: CatalogItem | null;
  onClose: () => void;
  onSave: (data: CustomItemFormData) => void;
  onRevert?: (id: string) => void;
}

export default function CustomItemModal({
  isOpen,
  initialGroupId,
  editingItem,
  onClose,
  onSave,
  onRevert,
}: CustomItemModalProps) {
  const [form, setForm] = useState<CustomItemFormData>({
    groupId: initialGroupId,
    subGroup: 'Mục tùy chỉnh',
    name: '',
    unit: '1 năm',
    listPrice: 0,
    salePrice: 0,
    years: 1,
    bonusNote: '',
    desc: '',
  });

  useEffect(() => {
    if (!isOpen) return;
    if (editingItem) {
      setForm({
        groupId: editingItem.groupId,
        subGroup: editingItem.subGroup || 'Mục tùy chỉnh',
        name: editingItem.name,
        unit: editingItem.unit,
        listPrice: editingItem.listPrice,
        salePrice: editingItem.salePrice,
        years: editingItem.years,
        bonusNote: editingItem.bonusNote || '',
        desc: editingItem.desc || '',
      });
    } else {
      setForm({
        groupId: initialGroupId,
        subGroup: 'Mục tùy chỉnh',
        name: '',
        unit: '1 năm',
        listPrice: 0,
        salePrice: 0,
        years: 1,
        bonusNote: '',
        desc: '',
      });
    }
  }, [isOpen, initialGroupId, editingItem]);

  if (!isOpen) return null;

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) return;
    const listPrice = Math.max(0, Number(form.listPrice) || 0);
    const salePrice =
      form.salePrice > 0 ? Math.max(0, Number(form.salePrice)) : listPrice;

    onSave({
      ...form,
      name: form.name.trim(),
      unit: form.unit.trim() || '1 gói',
      subGroup: form.subGroup.trim() || 'Mục tùy chỉnh',
      listPrice,
      salePrice,
      years: Math.max(0, Number(form.years) || 0),
      bonusNote: form.bonusNote.trim(),
      desc: form.desc.trim(),
    });
  };

  return (
    <div
      className="no-print fixed inset-0 z-50 flex items-center justify-center bg-[#0F294A]/45 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="custom-item-modal-title"
    >
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-lg bg-white border border-[#CBD5E1] rounded-lg overflow-hidden shadow-xl"
      >
        <div className="flex items-center justify-between px-5 py-3.5 bg-[#0F294A] text-white">
          <h3 id="custom-item-modal-title" className="text-[15px] font-bold">
            {editingItem
              ? editingItem.isCustom
                ? 'Sửa mục tùy chỉnh'
                : 'Sửa sản phẩm / dịch vụ mẫu'
              : 'Thêm mục tùy chỉnh vào danh mục'}
          </h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng"
            className="p-1 text-slate-200 hover:text-white rounded cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-3.5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[12px] font-semibold text-[#111827] mb-1">
                Thuộc nhóm sản phẩm
              </label>
              <select
                value={form.groupId}
                onChange={(e) => setForm({ ...form, groupId: e.target.value as GroupId })}
                className="w-full px-3 py-2 text-[13px] text-[#111827] bg-white border border-[#CBD5E1] rounded-md focus:outline-none focus:ring-2 focus:ring-[#9BE931] focus:border-[#0F294A]"
              >
                {GROUPS.map((g) => (
                  <option key={g.id} value={g.id}>
                    {g.title}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[12px] font-semibold text-[#111827] mb-1">
                Nhóm con <span className="font-normal text-[#6B7280]">(tùy chọn)</span>
              </label>
              <input
                type="text"
                value={form.subGroup}
                onChange={(e) => setForm({ ...form, subGroup: e.target.value })}
                placeholder="VD: COMBO ASP CƠ BẢN"
                className="w-full px-3 py-2 text-[13px] text-[#111827] bg-white border border-[#CBD5E1] rounded-md focus:outline-none focus:ring-2 focus:ring-[#9BE931] focus:border-[#0F294A]"
              />
            </div>
          </div>

          <div>
            <label className="block text-[12px] font-semibold text-[#111827] mb-1">
              Tên sản phẩm / dịch vụ *
            </label>
            <input
              type="text"
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="VD: Phí đào tạo trực tiếp 1 buổi / Tích hợp API..."
              className="w-full px-3 py-2 text-[13px] text-[#111827] bg-white border border-[#CBD5E1] rounded-md focus:outline-none focus:ring-2 focus:ring-[#9BE931] focus:border-[#0F294A]"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[12px] font-semibold text-[#111827] mb-1">
                Đơn vị / Kỳ hạn
              </label>
              <input
                type="text"
                value={form.unit}
                onChange={(e) => setForm({ ...form, unit: e.target.value })}
                placeholder="VD: 1 năm, 1 lần, 500 số"
                className="w-full px-3 py-2 text-[13px] text-[#111827] bg-white border border-[#CBD5E1] rounded-md focus:outline-none focus:ring-2 focus:ring-[#9BE931] focus:border-[#0F294A]"
              />
            </div>

            <div>
              <label className="block text-[12px] font-semibold text-[#111827] mb-1">
                Số năm quy đổi (tính /năm)
              </label>
              <input
                type="number"
                min={0}
                max={20}
                value={form.years}
                onChange={(e) => setForm({ ...form, years: Number(e.target.value) || 0 })}
                className="w-full px-3 py-2 text-[13px] text-[#111827] tabular-nums bg-white border border-[#CBD5E1] rounded-md focus:outline-none focus:ring-2 focus:ring-[#9BE931] focus:border-[#0F294A]"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[12px] font-semibold text-[#111827] mb-1">
                Đơn giá niêm yết (VNĐ)
              </label>
              <input
                type="number"
                min={0}
                step={1000}
                value={form.listPrice}
                onChange={(e) => {
                  const val = Math.max(0, Number(e.target.value) || 0);
                  setForm((prev) => ({
                    ...prev,
                    listPrice: val,
                    salePrice: prev.salePrice === prev.listPrice ? val : prev.salePrice,
                  }));
                }}
                className="w-full px-3 py-2 text-[13px] text-[#111827] tabular-nums bg-white border border-[#CBD5E1] rounded-md focus:outline-none focus:ring-2 focus:ring-[#9BE931] focus:border-[#0F294A]"
              />
            </div>

            <div>
              <label className="block text-[12px] font-semibold text-[#111827] mb-1">
                Giá sau giảm (VNĐ)
              </label>
              <input
                type="number"
                min={0}
                step={1000}
                value={form.salePrice}
                onChange={(e) =>
                  setForm({ ...form, salePrice: Math.max(0, Number(e.target.value) || 0) })
                }
                className="w-full px-3 py-2 text-[13px] text-[#111827] tabular-nums bg-white border border-[#CBD5E1] rounded-md focus:outline-none focus:ring-2 focus:ring-[#9BE931] focus:border-[#0F294A]"
              />
            </div>
          </div>

          <div>
            <label className="block text-[12px] font-semibold text-[#111827] mb-1">
              Tặng số hóa đơn / Quà tặng kèm <span className="font-normal text-[#6B7280]">(Enter để xuống hàng từng mục)</span>
            </label>
            <textarea
              rows={3}
              value={form.bonusNote}
              onChange={(e) => setForm({ ...form, bonusNote: e.target.value })}
              placeholder={'Tặng kèm:\n+ 900 số HĐ đầu ra\n+ 900 INBOT đầu vào'}
              className="w-full px-3 py-2 text-[13px] text-[#111827] bg-white border border-[#CBD5E1] rounded-md focus:outline-none focus:ring-2 focus:ring-[#9BE931] focus:border-[#0F294A]"
            />
          </div>

          <div>
            <label className="block text-[12px] font-semibold text-[#111827] mb-1">
              Mô tả chi tiết (hiển thị dưới ô báo giá)
            </label>
            <input
              type="text"
              value={form.desc}
              onChange={(e) => setForm({ ...form, desc: e.target.value })}
              placeholder="Ghi chú phạm vi triển khai, quyền lợi đi kèm..."
              className="w-full px-3 py-2 text-[13px] text-[#111827] bg-white border border-[#CBD5E1] rounded-md focus:outline-none focus:ring-2 focus:ring-[#9BE931] focus:border-[#0F294A]"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 px-5 py-3.5 bg-[#F8FAFC] border-t border-[#CBD5E1]">
          <div>
            {editingItem && !editingItem.isCustom && editingItem.isEdited && onRevert && (
              <button
                type="button"
                onClick={() => onRevert(editingItem.id)}
                className="px-3 py-1.5 text-[12.5px] font-medium text-amber-800 bg-amber-50 border border-amber-300 rounded-md hover:bg-amber-100 cursor-pointer"
              >
                Khôi phục bản gốc
              </button>
            )}
          </div>
          <div className="flex items-center gap-2 ml-auto">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-1.5 text-[13px] font-medium text-[#111827] bg-white border border-[#CBD5E1] rounded-md hover:bg-slate-50 cursor-pointer"
            >
              Hủy
            </button>
            <button
              type="submit"
              className="px-4 py-1.5 text-[13px] font-semibold text-[#0F294A] bg-[#9BE931] border border-[#82cc1d] rounded-md hover:bg-[#8ede22] cursor-pointer"
            >
              {editingItem ? 'Lưu thay đổi' : 'Lưu vào danh mục'}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
