import { ChangeEvent, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { CheckCircle2, AlertCircle } from 'lucide-react';
import { DEFAULT_CATALOG } from './data/catalog';
import {
  ActiveTab,
  CartItem,
  CatalogItem,
  GroupId,
  PlanKey,
  PolicyConfig,
  QuoteDraft,
  QuoteMeta,
  QuotePlans,
  ResolvedAiItem,
} from './types';
import { buildZaloMessage, formatDateVN } from './utils/formatters';
import { exportQuotePdf } from './utils/pdfExport';
import HeaderBlock from './components/HeaderBlock';
import AiAssistant from './components/AiAssistant';
import CatalogSection from './components/CatalogSection';
import CustomItemModal, { CustomItemFormData } from './components/CustomItemModal';
import FloatingCart from './components/FloatingCart';
import ComparisonTable from './components/ComparisonTable';
import OrderSummary from './components/OrderSummary';
import PolicyFooter from './components/PolicyFooter';
import ProductManager from './components/ProductManager';
import PdfPreviewModal from './components/PdfPreviewModal';

const LS_CUSTOM_CATALOG = 'misa_custom_catalog_v2';
const LS_CATALOG_OVERRIDES = 'misa_catalog_overrides_v1';
const OLD_DEFAULT_DEADLINE = 'Ưu đãi giảm sâu · Áp dụng trong 15 ngày kể từ ngày lập';
const LS_DRAFTS = 'misa_quote_drafts_v2';
const LS_POLICY = 'misa_policy_config_v2';
const LS_ACTIVE_WORKSPACE = 'misa_active_workspace_v1';

const DEFAULT_POLICY: PolicyConfig = {
  showPolicy: true,
  bankOwner: 'Công ty Cổ phần MISA',
  bankAccount: '112000001888',
  bankName: 'Ngân hàng TMCP Công Thương Việt Nam (VietinBank) - CN Hà Nội',
  transferContent: '[MST / Tên doanh nghiệp] thanh toán phần mềm MISA',
  refundNote: '',
};

function getTodayIso(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function readStorage<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

interface ToastState {
  id: number;
  type: 'success' | 'error';
  message: string;
}

export default function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('catalog');
  const [underline, setUnderline] = useState({ left: 0, width: 0 });
  const navRef = useRef<HTMLElement | null>(null);
  const tabRefs = useRef<Record<ActiveTab, HTMLButtonElement | null>>({
    catalog: null,
    compare: null,
    order: null,
    warehouse: null,
  });

  const savedWorkspace = useMemo(() => {
    return readStorage<{
      meta?: Partial<QuoteMeta>;
      cart?: CartItem[];
      voucher?: number;
      plans?: QuotePlans;
      finalPlanKey?: PlanKey | null;
    }>(LS_ACTIVE_WORKSPACE, {});
  }, []);

  const [meta, setMeta] = useState<QuoteMeta>(() => {
    const rawDeadline = savedWorkspace.meta?.voucherDeadline || '';
    return {
      customerName: savedWorkspace.meta?.customerName || '',
      customerTaxCode: savedWorkspace.meta?.customerTaxCode || '',
      quoteTitle: savedWorkspace.meta?.quoteTitle || 'BẢNG BÁO GIÁ PHẦN MỀM MISA',
      quoteDate: savedWorkspace.meta?.quoteDate || getTodayIso(),
      voucherDeadline: rawDeadline === OLD_DEFAULT_DEADLINE ? '' : rawDeadline,
      vatRate: 0,
      consultant: savedWorkspace.meta?.consultant || '',
    };
  });

  const [customItems, setCustomItems] = useState<CatalogItem[]>(() =>
    readStorage<CatalogItem[]>(LS_CUSTOM_CATALOG, [])
  );
  const [catalogOverrides, setCatalogOverrides] = useState<
    Record<string, Partial<CatalogItem>>
  >(() =>
    readStorage<Record<string, Partial<CatalogItem>>>(LS_CATALOG_OVERRIDES, {})
  );
  const [drafts, setDrafts] = useState<QuoteDraft[]>(() =>
    readStorage<QuoteDraft[]>(LS_DRAFTS, [])
  );
  const [policy, setPolicy] = useState<PolicyConfig>(() =>
    readStorage<PolicyConfig>(LS_POLICY, DEFAULT_POLICY)
  );

  const [cart, setCart] = useState<CartItem[]>(() => savedWorkspace.cart || []);
  const [voucher, setVoucher] = useState<number>(() => savedWorkspace.voucher || 0);
  const [bounceKey, setBounceKey] = useState<number>(0);
  const [plans, setPlans] = useState<QuotePlans>(() => savedWorkspace.plans || {});
  const [finalPlanKey, setFinalPlanKey] = useState<PlanKey | null>(() => {
    if (savedWorkspace.finalPlanKey !== undefined) {
      return savedWorkspace.finalPlanKey;
    }
    return savedWorkspace.plans?.B ? 'B' : null;
  });
  const [showInternalFlagsInPrint, setShowInternalFlagsInPrint] =
    useState<boolean>(false);

  const [customModal, setCustomModal] = useState<{
    open: boolean;
    groupId: GroupId;
    editing: CatalogItem | null;
  }>({ open: false, groupId: 'group_1', editing: null });

  const [resetConfirmOpen, setResetConfirmOpen] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [exportingPdf, setExportingPdf] = useState(false);
  const [toast, setToast] = useState<ToastState | null>(null);

  const showToast = useCallback(
    (message: string, type: 'success' | 'error' = 'success') => {
      const id = Date.now();
      setToast({ id, type, message });
      window.setTimeout(() => {
        setToast((curr) => (curr && curr.id === id ? null : curr));
      }, 3000);
    },
    []
  );

  const fullCatalog = useMemo(() => {
    const mergedDefaults = DEFAULT_CATALOG.map((item) => {
      const override = catalogOverrides[item.id];
      if (!override) return item;
      return {
        ...item,
        ...override,
        id: item.id,
        isCustom: false,
        isEdited: true,
      };
    });
    return [...mergedDefaults, ...customItems];
  }, [catalogOverrides, customItems]);

  const modifiedCatalogCount =
    customItems.length + Object.keys(catalogOverrides).length;

  const cartItemIds = useMemo(() => new Set(cart.map((c) => c.id)), [cart]);

  const savedPlansCount = useMemo(
    () => (['A', 'B', 'C', 'D'] as PlanKey[]).filter((k) => Boolean(plans[k])).length,
    [plans]
  );

  // Persist to LocalStorage
  useEffect(() => {
    try {
      localStorage.setItem(LS_CUSTOM_CATALOG, JSON.stringify(customItems));
    } catch {
      // ignore quota errors
    }
  }, [customItems]);

  useEffect(() => {
    try {
      localStorage.setItem(
        LS_CATALOG_OVERRIDES,
        JSON.stringify(catalogOverrides)
      );
    } catch {
      // ignore quota errors
    }
  }, [catalogOverrides]);

  useEffect(() => {
    try {
      localStorage.setItem(LS_DRAFTS, JSON.stringify(drafts));
    } catch {
      // ignore quota errors
    }
  }, [drafts]);

  useEffect(() => {
    try {
      localStorage.setItem(LS_POLICY, JSON.stringify(policy));
    } catch {
      // ignore quota errors
    }
  }, [policy]);

  useEffect(() => {
    try {
      localStorage.setItem(
        LS_ACTIVE_WORKSPACE,
        JSON.stringify({ meta, cart, voucher, plans, finalPlanKey })
      );
    } catch {
      // ignore quota errors
    }
  }, [meta, cart, voucher, plans, finalPlanKey]);

  // Measure sliding underline for active tab
  const syncUnderline = useCallback(() => {
    const btn = tabRefs.current[activeTab];
    if (btn) {
      setUnderline({ left: btn.offsetLeft, width: btn.offsetWidth });
    }
  }, [activeTab]);

  useEffect(() => {
    syncUnderline();
  }, [syncUnderline, savedPlansCount]);

  useEffect(() => {
    const navEl = navRef.current;
    if (!navEl || typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(() => syncUnderline());
    observer.observe(navEl);
    return () => observer.disconnect();
  }, [syncUnderline]);

  useEffect(() => {
    document.body.classList.toggle('preview-modal-open', previewOpen);
    return () => {
      document.body.classList.remove('preview-modal-open');
    };
  }, [previewOpen]);

  // Cart actions
  const handleAddToCart = (item: CatalogItem, qty = 1) => {
    setCart((prev) => {
      const existing = prev.find((p) => p.id === item.id);
      if (existing) {
        return prev.map((p) =>
          p.id === item.id ? { ...p, qty: p.qty + qty } : p
        );
      }
      return [...prev, { ...item, unitPrice: item.salePrice, qty }];
    });
    setBounceKey((k) => k + 1);
  };

  const handleUpdateCartItem = (
    id: string,
    field: 'qty' | 'unitPrice',
    value: number
  ) => {
    setCart((prev) =>
      prev.map((it) => (it.id === id ? { ...it, [field]: value } : it))
    );
  };

  const handleRemoveCartItem = (id: string) => {
    setCart((prev) => prev.filter((it) => it.id !== id));
  };

  const handleAddMissingInvoiceFees = (kind: 'standard' | 'pos') => {
    const initId = kind === 'pos' ? 'inv_init_pos' : 'inv_init_std';
    const initItem = fullCatalog.find((c) => c.id === initId);
    const maintItem = fullCatalog.find((c) => c.id === 'inv_maint_1y');

    let added = 0;
    setCart((prev) => {
      const next = [...prev];
      if (initItem && !next.some((c) => c.isInitFee)) {
        next.push({ ...initItem, unitPrice: initItem.salePrice, qty: 1 });
        added += 1;
      }
      if (maintItem && !next.some((c) => c.isMaintFee)) {
        next.push({ ...maintItem, unitPrice: maintItem.salePrice, qty: 1 });
        added += 1;
      }
      return next;
    });

    if (added > 0) {
      setBounceKey((k) => k + 1);
      showToast('Đã bổ sung phí khởi tạo và phí duy trì meInvoice vào giỏ.');
    }
  };

  // AI one-click apply
  const handleApplyAiToCart = (items: ResolvedAiItem[]) => {
    const mapped: CartItem[] = items.map((it) => ({
      ...it,
      unitPrice: it.salePrice,
      qty: Math.max(1, it.qty || 1),
    }));
    setCart(mapped);
    setVoucher(0);
    setBounceKey((k) => k + 1);
    showToast(`Đã đổ ${mapped.length} sản phẩm gợi ý vào Giỏ hàng.`);
  };

  const handleApplyAiToPlan = (key: PlanKey, items: ResolvedAiItem[]) => {
    const mapped: CartItem[] = items.map((it) => ({
      ...it,
      unitPrice: it.salePrice,
      qty: Math.max(1, it.qty || 1),
    }));
    setPlans((prev) => ({
      ...prev,
      [key]: { items: mapped, voucher: 0 },
    }));
    setActiveTab('compare');
    showToast(`Đã đổ ${mapped.length} sản phẩm gợi ý vào Phương án ${key}.`);
  };

  // Plans management
  const handleSaveAsPlan = (key: PlanKey) => {
    if (cart.length === 0) return;
    setPlans((prev) => ({
      ...prev,
      [key]: {
        items: cart.map((c) => ({ ...c })),
        voucher,
      },
    }));
    showToast(`Đã lưu giỏ hàng vào Phương án ${key}.`);
  };

  const handleSwapAB = () => {
    setPlans((prev) => {
      if (!prev.A || !prev.B) return prev;
      return {
        ...prev,
        A: prev.B,
        B: prev.A,
      };
    });
    if (finalPlanKey === 'A') setFinalPlanKey('B');
    else if (finalPlanKey === 'B') setFinalPlanKey('A');
    showToast('Đã hoán đổi Phương án A ↔ Phương án B.');
  };

  const handleDeletePlan = (key: PlanKey) => {
    setPlans((prev) => {
      const next = { ...prev };
      delete next[key];
      return next;
    });
    if (finalPlanKey === key) setFinalPlanKey(null);
    showToast(`Đã xóa Phương án ${key}.`);
  };

  const handleLoadPlanToCart = (key: PlanKey) => {
    const plan = plans[key];
    if (!plan) return;
    setCart(plan.items.map((it) => ({ ...it })));
    setVoucher(plan.voucher || 0);
    setBounceKey((k) => k + 1);
    showToast(`Đã nạp Phương án ${key} vào Giỏ hàng để chỉnh sửa.`);
  };

  const syncItemAcrossQuotes = useCallback(
    (targetId: string, updated: CatalogItem) => {
      const applyPatch = (it: CartItem): CartItem => {
        if (it.id !== targetId) return it;
        return {
          ...it,
          groupId: updated.groupId,
          subGroup: updated.subGroup,
          name: updated.name,
          unit: updated.unit,
          listPrice: updated.listPrice,
          salePrice: updated.salePrice,
          unitPrice: updated.salePrice,
          years: updated.years,
          bonusNote: updated.bonusNote,
          desc: updated.desc,
          isEdited: updated.isEdited,
        };
      };

      setCart((prev) => prev.map(applyPatch));
      setPlans((prev) => {
        let changed = false;
        const next: QuotePlans = { ...prev };
        (['A', 'B', 'C', 'D'] as PlanKey[]).forEach((k) => {
          const plan = next[k];
          if (plan && plan.items.some((it) => it.id === targetId)) {
            changed = true;
            next[k] = { ...plan, items: plan.items.map(applyPatch) };
          }
        });
        return changed ? next : prev;
      });
    },
    []
  );

  // Custom & template catalog CRUD & JSON backup
  const handleSaveCustomItem = (data: CustomItemFormData) => {
    if (customModal.editing) {
      const editing = customModal.editing;
      const targetId = editing.id;

      if (editing.isCustom) {
        const updatedItem: CatalogItem = { ...editing, ...data, isCustom: true };
        setCustomItems((prev) =>
          prev.map((it) => (it.id === targetId ? updatedItem : it))
        );
        syncItemAcrossQuotes(targetId, updatedItem);
      } else {
        const updatedItem: CatalogItem = {
          ...editing,
          ...data,
          id: targetId,
          isCustom: false,
          isEdited: true,
        };
        setCatalogOverrides((prev) => ({
          ...prev,
          [targetId]: { ...data },
        }));
        syncItemAcrossQuotes(targetId, updatedItem);
      }

      showToast(`Đã cập nhật "${data.name}" trực tiếp trên danh mục và báo giá.`);
    } else {
      const created: CatalogItem = {
        ...data,
        id: `custom_${Date.now()}`,
        isCustom: true,
      };
      setCustomItems((prev) => [...prev, created]);
      showToast(`Đã thêm mục tùy chỉnh "${data.name}".`);
    }
    setCustomModal({ open: false, groupId: 'group_1', editing: null });
  };

  const handleRevertDefaultItem = (id: string) => {
    const original = DEFAULT_CATALOG.find((it) => it.id === id);
    setCatalogOverrides((prev) => {
      if (!(id in prev)) return prev;
      const next = { ...prev };
      delete next[id];
      return next;
    });
    if (original) {
      syncItemAcrossQuotes(id, { ...original, isEdited: false });
      showToast(`Đã khôi phục "${original.name}" về bản gốc.`);
    } else {
      showToast('Đã khôi phục mục về bản gốc.');
    }
    setCustomModal({ open: false, groupId: 'group_1', editing: null });
  };

  const handleDeleteCustomItem = (id: string) => {
    setCustomItems((prev) => prev.filter((it) => it.id !== id));
    showToast('Đã xóa mục tùy chỉnh khỏi danh mục.');
  };

  const handleCloneToCustom = (item: CatalogItem) => {
    const cloned: CatalogItem = {
      ...item,
      id: `custom_clone_${Date.now()}`,
      name: `${item.name} (bản sửa)`,
      isCustom: true,
      isEdited: false,
    };
    setCustomItems((prev) => [cloned, ...prev]);
    setCustomModal({ open: true, groupId: cloned.groupId, editing: cloned });
    showToast(`Đã nhân bản "${item.name}" thành mục tùy chỉnh.`);
  };

  const handleExportJson = () => {
    const payload = {
      customItems,
      catalogOverrides,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `misa-danh-muc-tuy-chinh-${getTodayIso()}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast(
      `Đã xuất ${customItems.length} mục tùy chỉnh và ${Object.keys(catalogOverrides).length} bản mẫu đã sửa ra file JSON.`
    );
  };

  const handleImportJson = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result || '[]'));
        const isLegacyArray = Array.isArray(parsed);
        const rawCustomList = isLegacyArray
          ? parsed
          : Array.isArray(parsed?.customItems)
          ? parsed.customItems
          : null;

        if (!rawCustomList) {
          throw new Error('Invalid format');
        }

        const validGroups = new Set<GroupId>([
          'group_1',
          'group_2',
          'group_3',
          'group_4',
          'group_5',
          'group_6',
        ]);
        const normalized: CatalogItem[] = rawCustomList
          .filter((row: Record<string, unknown>) => row && typeof row.name === 'string' && row.name.trim())
          .map((row: Record<string, unknown>, idx: number) => {
            const listPrice = Math.max(0, Number(row.listPrice) || 0);
            const salePrice =
              row.salePrice !== undefined
                ? Math.max(0, Number(row.salePrice) || 0)
                : listPrice;
            const groupId = validGroups.has(row.groupId as GroupId)
              ? (row.groupId as GroupId)
              : 'group_1';
            return {
              id:
                typeof row.id === 'string' && row.id.startsWith('custom_')
                  ? row.id
                  : `custom_imp_${Date.now()}_${idx}`,
              groupId,
              subGroup:
                typeof row.subGroup === 'string' ? row.subGroup : 'Mục tùy chỉnh',
              name: String(row.name).trim(),
              unit:
                typeof row.unit === 'string' && row.unit.trim()
                  ? row.unit.trim()
                  : '1 gói',
              listPrice,
              salePrice,
              years: Math.max(0, Number(row.years) || 1),
              bonusNote: typeof row.bonusNote === 'string' ? row.bonusNote : '',
              desc: typeof row.desc === 'string' ? row.desc : '',
              isCustom: true,
            };
          });

        setCustomItems(normalized);

        let overrideCount = 0;
        if (
          !isLegacyArray &&
          parsed?.catalogOverrides &&
          typeof parsed.catalogOverrides === 'object' &&
          !Array.isArray(parsed.catalogOverrides)
        ) {
          const defaultIds = new Set(DEFAULT_CATALOG.map((it) => it.id));
          const nextOverrides: Record<string, Partial<CatalogItem>> = {};
          Object.entries(
            parsed.catalogOverrides as Record<string, Partial<CatalogItem>>
          ).forEach(([id, val]) => {
            if (defaultIds.has(id) && val && typeof val === 'object') {
              nextOverrides[id] = val;
              overrideCount += 1;
            }
          });
          setCatalogOverrides(nextOverrides);
        }

        showToast(
          overrideCount > 0
            ? `Đã nhập ${normalized.length} mục tùy chỉnh và ${overrideCount} bản mẫu đã sửa.`
            : `Đã nhập thành công ${normalized.length} mục tùy chỉnh.`
        );
      } catch {
        showToast('File JSON không đúng định dạng danh mục.', 'error');
      }
    };
    reader.readAsText(file);
  };

  // Drafts management
  const handleSaveDraft = () => {
    const customer = meta.customerName.trim();
    const label = customer || `Khách lẻ ${formatDateVN(meta.quoteDate || getTodayIso())}`;
    const nowTime = new Date().toLocaleTimeString('vi-VN', {
      hour: '2-digit',
      minute: '2-digit',
    });

    const newDraft: QuoteDraft = {
      id: `draft_${Date.now()}`,
      label,
      savedAt: `${nowTime} ${formatDateVN(getTodayIso())}`,
      meta: { ...meta },
      cart: cart.map((c) => ({ ...c })),
      voucher,
      plans,
      finalPlanKey,
      policy: { ...policy },
    };

    setDrafts((prev) => [newDraft, ...prev.filter((d) => d.label !== label)]);
    showToast(`Đã lưu nháp "${label}".`);
  };

  const handleLoadDraft = (draft: QuoteDraft) => {
    const safeMeta = draft.meta || ({} as Partial<QuoteMeta>);
    const loadedDeadline = safeMeta.voucherDeadline || '';
    const loadedCart = Array.isArray(draft.cart) ? draft.cart : [];
    const loadedPlans: QuotePlans =
      draft.plans && typeof draft.plans === 'object' ? draft.plans : {};
    const loadedFinalKey =
      draft.finalPlanKey && loadedPlans[draft.finalPlanKey]
        ? draft.finalPlanKey
        : null;

    setMeta({
      customerName: safeMeta.customerName || '',
      customerTaxCode: safeMeta.customerTaxCode || '',
      quoteTitle: safeMeta.quoteTitle || 'BẢNG BÁO GIÁ PHẦN MỀM MISA',
      quoteDate: safeMeta.quoteDate || getTodayIso(),
      voucherDeadline:
        loadedDeadline === OLD_DEFAULT_DEADLINE ? '' : loadedDeadline,
      vatRate: 0,
      consultant: safeMeta.consultant || '',
    });
    setCart(loadedCart);
    setVoucher(Number(draft.voucher) || 0);
    setPlans(loadedPlans);
    setFinalPlanKey(loadedFinalKey);
    if (draft.policy) setPolicy(draft.policy);
    setBounceKey((k) => k + 1);

    const planCount = (['A', 'B', 'C', 'D'] as PlanKey[]).filter((k) =>
      Boolean(loadedPlans[k])
    ).length;
    if (loadedFinalKey || loadedCart.length > 0) {
      setActiveTab('order');
    } else if (planCount >= 2) {
      setActiveTab('compare');
    }

    showToast(`Đã mở lại nháp "${draft.label}".`);
  };

  const handleDeleteDraft = (id: string) => {
    setDrafts((prev) => prev.filter((d) => d.id !== id));
    showToast('Đã xóa bản nháp.');
  };

  // Active order source for Order view, Copy Zalo, and Print fallback
  const activeOrder = useMemo(() => {
    if (finalPlanKey && plans[finalPlanKey]) {
      return {
        items: plans[finalPlanKey]!.items,
        voucher: plans[finalPlanKey]!.voucher,
        title: '',
        shortLabel: `Phương án ${finalPlanKey}`,
      };
    }
    return {
      items: cart,
      voucher,
      title: '',
      shortLabel: undefined,
    };
  }, [finalPlanKey, plans, cart, voucher]);

  const handleCopyZalo = async () => {
    if (activeOrder.items.length === 0) {
      showToast('Chưa có sản phẩm nào để tạo nội dung gửi Zalo.', 'error');
      return;
    }

    const message = buildZaloMessage(
      meta,
      activeOrder.items,
      activeOrder.voucher,
      activeOrder.shortLabel
    );

    try {
      await navigator.clipboard.writeText(message);
      showToast('Đã copy nội dung báo giá chuẩn Zalo vào clipboard.');
    } catch {
      // Fallback textarea copy
      const ta = document.createElement('textarea');
      ta.value = message;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
      showToast('Đã copy nội dung báo giá chuẩn Zalo.');
    }
  };

  const handlePrint = () => {
    const prevTitle = document.title;
    const customer = meta.customerName.trim();
    const safeTitle = customer
      ? `Bao_gia_MISA_${customer.replace(/[\\/:*?"<>|]+/g, '_')}`
      : 'Bao_gia_phan_mem_MISA';

    document.title = safeTitle;

    const restore = () => {
      document.title = prevTitle;
      window.removeEventListener('afterprint', restore);
    };
    window.addEventListener('afterprint', restore);
    window.print();
    window.setTimeout(restore, 1000);
  };

  const handleExportPdf = async (modeOverride?: 'order' | 'compare') => {
    if (exportingPdf) return;
    setExportingPdf(true);
    try {
      const fileName = await exportQuotePdf({
        activeTab,
        mode: modeOverride,
        meta,
        orderTitle: activeOrder.title,
        orderItems: activeOrder.items,
        orderVoucher: activeOrder.voucher,
        plans,
        finalPlanKey,
        policy,
        showInternalFlags: showInternalFlagsInPrint,
      });
      showToast(`Đã xuất file PDF: ${fileName}`);
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : 'Không thể xuất file PDF. Vui lòng thử lại.';
      showToast(msg, 'error');
    } finally {
      setExportingPdf(false);
    }
  };

  const tabs: Array<{ id: ActiveTab; label: string }> = [
    { id: 'catalog', label: '1. Danh mục 6 nhóm' },
    { id: 'compare', label: `2. So sánh phương án (${savedPlansCount})` },
    { id: 'order', label: '3. Báo giá chốt đơn' },
    { id: 'warehouse', label: `4. Kho sản phẩm (+)` },
  ];

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#111827] print:bg-white">
      <div className="main-workspace-shell max-w-[1260px] mx-auto px-4 sm:px-6 pt-5 pb-32 print:p-0 print:max-w-none">
        <HeaderBlock
          meta={meta}
          onChangeMeta={setMeta}
          drafts={drafts}
          onSaveDraft={handleSaveDraft}
          onLoadDraft={handleLoadDraft}
          onDeleteDraft={handleDeleteDraft}
          onCopyZalo={handleCopyZalo}
          onPreviewPrint={() => setPreviewOpen(true)}
          onExportPdf={() => handleExportPdf()}
          exportingPdf={exportingPdf}
        />

        <AiAssistant
          catalog={fullCatalog}
          onApplyToCart={handleApplyAiToCart}
          onApplyToPlan={handleApplyAiToPlan}
        />

        {/* Navigation Tabs with Sliding Accent Underline */}
        <nav
          ref={navRef}
          aria-label="Mục lục báo giá"
          className="no-print relative flex items-center gap-1 bg-white border border-[#CBD5E1] rounded-lg px-2 mb-5 overflow-x-auto"
        >
          {tabs.map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                ref={(el) => {
                  tabRefs.current[tab.id] = el;
                }}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`relative px-4 py-3 text-[13.5px] font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  isActive
                    ? 'text-[#0F294A]'
                    : 'text-[#6B7280] hover:text-[#111827]'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
          <div
            aria-hidden="true"
            className="nav-sliding-underline absolute bottom-0 left-0 h-[3px] bg-[#9BE931] rounded-t"
            style={{
              width: `${underline.width}px`,
              transform: `translateX(${underline.left}px)`,
            }}
          />
        </nav>

        {/* Active View */}
        {activeTab === 'catalog' && (
          <>
            <CatalogSection
              catalog={fullCatalog}
              cartItemIds={cartItemIds}
              customCount={modifiedCatalogCount}
              showInternalFlagsInPrint={showInternalFlagsInPrint}
              onToggleInternalFlagsInPrint={setShowInternalFlagsInPrint}
              onAddToCart={(it) => handleAddToCart(it, 1)}
              onOpenAddModal={(groupId) =>
                setCustomModal({ open: true, groupId, editing: null })
              }
              onEditCustom={(it) =>
                setCustomModal({ open: true, groupId: it.groupId, editing: it })
              }
              onDeleteCustom={handleDeleteCustomItem}
              onExportJson={handleExportJson}
              onImportJson={handleImportJson}
              onRequestResetCatalog={() => setResetConfirmOpen(true)}
            />

            {/* Print fallback when user prints directly from Catalog tab */}
            <div className="hidden print-only">
              <OrderSummary
                title={activeOrder.title}
                items={activeOrder.items}
                vatRate={meta.vatRate}
                voucher={activeOrder.voucher}
                showInternalFlagsInPrint={showInternalFlagsInPrint}
                plans={plans}
                finalPlanKey={finalPlanKey}
                onSwitchSource={setFinalPlanKey}
                onEditItem={(it) =>
                  setCustomModal({
                    open: true,
                    groupId: it.groupId,
                    editing: fullCatalog.find((c) => c.id === it.id) || it,
                  })
                }
                onGoToCatalog={() => setActiveTab('catalog')}
              />
            </div>
          </>
        )}

        {activeTab === 'compare' && (
          <ComparisonTable
            plans={plans}
            vatRate={meta.vatRate}
            finalPlanKey={finalPlanKey}
            showInternalFlagsInPrint={showInternalFlagsInPrint}
            onSwapAB={handleSwapAB}
            onDeletePlan={handleDeletePlan}
            onLoadPlanToCart={handleLoadPlanToCart}
            onSelectFinalPlan={(key) => {
              setFinalPlanKey(key);
              setActiveTab('order');
              showToast(`Đã chốt Phương án ${key} để xuất báo giá.`);
            }}
            onGoToCatalog={() => setActiveTab('catalog')}
          />
        )}

        {activeTab === 'warehouse' && (
          <>
            <ProductManager
              catalog={fullCatalog}
              customCount={modifiedCatalogCount}
              onOpenAddModal={(groupId) =>
                setCustomModal({ open: true, groupId, editing: null })
              }
              onEditCustom={(it) =>
                setCustomModal({ open: true, groupId: it.groupId, editing: it })
              }
              onCloneToCustom={handleCloneToCustom}
              onDeleteCustom={handleDeleteCustomItem}
              onAddToCart={(it) => {
                handleAddToCart(it, 1);
                showToast(`Đã thêm "${it.name}" vào giỏ.`);
              }}
              onExportJson={handleExportJson}
              onImportJson={handleImportJson}
              onRequestResetCatalog={() => setResetConfirmOpen(true)}
            />
          </>
        )}

        {activeTab === 'order' && (
          <OrderSummary
            title={activeOrder.title}
            items={activeOrder.items}
            vatRate={meta.vatRate}
            voucher={activeOrder.voucher}
            showInternalFlagsInPrint={showInternalFlagsInPrint}
            plans={plans}
            finalPlanKey={finalPlanKey}
            onSwitchSource={setFinalPlanKey}
            onEditItem={(it) =>
              setCustomModal({
                open: true,
                groupId: it.groupId,
                editing: fullCatalog.find((c) => c.id === it.id) || it,
              })
            }
            onGoToCatalog={() => setActiveTab('catalog')}
          />
        )}

        <PolicyFooter policy={policy} onChangePolicy={setPolicy} />
      </div>

      {/* Floating Cart */}
      <FloatingCart
        cart={cart}
        vatRate={meta.vatRate}
        voucher={voucher}
        onChangeVoucher={setVoucher}
        bounceKey={bounceKey}
        plans={plans}
        onUpdateItem={handleUpdateCartItem}
        onRemoveItem={handleRemoveCartItem}
        onClearCart={() => {
          setCart([]);
          setVoucher(0);
          showToast('Đã xóa toàn bộ giỏ hàng.');
        }}
        onAddMissingInvoiceFees={handleAddMissingInvoiceFees}
        onSaveAsPlan={handleSaveAsPlan}
        onSwapAB={handleSwapAB}
        onDeletePlan={handleDeletePlan}
        onGoToOrder={() => {
          setFinalPlanKey(null);
          setActiveTab('order');
        }}
        onGoToCompare={() => setActiveTab('compare')}
      />

      {/* Custom Catalog Item Modal */}
      <CustomItemModal
        isOpen={customModal.open}
        initialGroupId={customModal.groupId}
        editingItem={customModal.editing}
        onClose={() =>
          setCustomModal({ open: false, groupId: 'group_1', editing: null })
        }
        onSave={handleSaveCustomItem}
        onRevert={handleRevertDefaultItem}
      />

      {/* Restore Defaults Confirmation Modal (No window.confirm) */}
      {resetConfirmOpen && (
        <div
          className="no-print fixed inset-0 z-50 flex items-center justify-center bg-[#0F294A]/45 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md bg-white border border-[#CBD5E1] rounded-lg p-5 shadow-xl">
            <h3 className="text-[15px] font-bold text-[#0F294A] mb-2">
              Khôi phục danh mục gốc?
            </h3>
            <p className="text-[13px] text-[#6B7280] mb-4">
              Thao tác này sẽ xóa toàn bộ {customItems.length} mục tùy chỉnh và hoàn tác {Object.keys(catalogOverrides).length} bản mẫu đã sửa trong trình duyệt về danh mục MISA mặc định.
            </p>
            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setResetConfirmOpen(false)}
                className="px-3.5 py-1.5 text-[13px] font-medium text-[#111827] bg-white border border-[#CBD5E1] rounded-md hover:bg-slate-50 cursor-pointer"
              >
                Hủy
              </button>
              <button
                type="button"
                onClick={() => {
                  setCustomItems([]);
                  setCatalogOverrides({});
                  setResetConfirmOpen(false);
                  showToast('Đã khôi phục toàn bộ danh mục gốc.');
                }}
                className="px-3.5 py-1.5 text-[13px] font-semibold text-white bg-red-600 rounded-md hover:bg-red-700 cursor-pointer"
              >
                Khôi phục gốc
              </button>
            </div>
          </div>
        </div>
      )}

      {/* A4 Print Preview Modal */}
      <PdfPreviewModal
        isOpen={previewOpen}
        onClose={() => setPreviewOpen(false)}
        activeTab={activeTab}
        meta={meta}
        orderTitle={activeOrder.title}
        orderItems={activeOrder.items}
        orderVoucher={activeOrder.voucher}
        plans={plans}
        finalPlanKey={finalPlanKey}
        policy={policy}
        showInternalFlags={showInternalFlagsInPrint}
        exportingPdf={exportingPdf}
        onDownloadPdf={(mode) => handleExportPdf(mode)}
        onSystemPrint={handlePrint}
      />

      {/* Non-blocking Toast Feedback */}
      {toast && (
        <div
          role="status"
          className={`no-print fixed left-4 bottom-4 z-50 flex items-center gap-2 px-4 py-2.5 rounded-lg border shadow-lg text-[13px] font-medium ${
            toast.type === 'error'
              ? 'bg-red-50 border-red-300 text-red-900'
              : 'bg-[#0F294A] border-[#0F294A] text-white'
          }`}
        >
          {toast.type === 'error' ? (
            <AlertCircle className="w-4 h-4 text-red-600 shrink-0" />
          ) : (
            <CheckCircle2 className="w-4 h-4 text-[#9BE931] shrink-0" />
          )}
          <span>{toast.message}</span>
        </div>
      )}
    </div>
  );
}
