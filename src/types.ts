export type GroupId =
  | 'group_1'
  | 'group_2'
  | 'group_3'
  | 'group_4'
  | 'group_5'
  | 'group_6';

export type PlanKey = 'A' | 'B' | 'C' | 'D';

export type ActiveTab = 'catalog' | 'compare' | 'order' | 'warehouse';

export interface CatalogGroup {
  id: GroupId;
  roman: string;
  title: string;
  shortTitle: string;
  note: string;
}

export interface CatalogItem {
  id: string;
  groupId: GroupId;
  subGroup?: string;
  name: string;
  unit: string;
  listPrice: number;
  salePrice: number;
  years: number;
  promoNote?: string;
  bonusNote?: string;
  desc: string;
  isInvoice?: boolean;
  invoiceKind?: 'standard' | 'pos';
  isInitFee?: boolean;
  isMaintFee?: boolean;
  internalFlag?: string;
  isCustom?: boolean;
  isEdited?: boolean;
}

export interface CartItem extends CatalogItem {
  qty: number;
  unitPrice: number;
}

export interface QuotePlan {
  items: CartItem[];
  voucher: number;
  label?: string;
}

export type QuotePlans = Partial<Record<PlanKey, QuotePlan>>;

export interface QuoteMeta {
  customerName: string;
  customerTaxCode: string;
  quoteTitle: string;
  quoteDate: string;
  voucherDeadline: string;
  vatRate: number;
  consultant: string;
}

export interface PolicyConfig {
  showPolicy: boolean;
  bankOwner: string;
  bankAccount: string;
  bankName: string;
  transferContent: string;
  refundNote: string;
}

export interface QuoteDraft {
  id: string;
  label: string;
  savedAt: string;
  meta: QuoteMeta;
  cart: CartItem[];
  voucher: number;
  plans: QuotePlans;
  finalPlanKey: PlanKey | null;
  policy: PolicyConfig;
}

export interface AiRecommendationItem {
  id: string;
  qty: number;
  term: string;
  reason: string;
}

export interface AiRecommendationResponse {
  summary: string;
  items: AiRecommendationItem[];
}

export interface ResolvedAiItem extends CatalogItem {
  qty: number;
  term: string;
  reason: string;
}

export interface PlanTotals {
  listTotal: number;
  subTotal: number;
  itemDiscount: number;
  voucherDiscount: number;
  totalDiscount: number;
  discountPercent: number;
  afterVoucher: number;
  vatAmount: number;
  grandTotal: number;
  maxYears: number;
  perYear: number;
  perMonth: number;
}
