import { AiRecommendationResponse, CatalogItem } from '../types';

export async function fetchAiRecommendation(
  scenario: string,
  catalog: CatalogItem[]
): Promise<AiRecommendationResponse> {
  const response = await fetch('/api/ai/recommend', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      scenario,
      catalog: catalog.map((item) => ({
        id: item.id,
        groupId: item.groupId,
        name: item.name,
        unit: item.unit,
        listPrice: item.listPrice,
        salePrice: item.salePrice,
        years: item.years,
        desc: item.desc,
      })),
    }),
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(
      typeof data?.error === 'string' && data.error
        ? data.error
        : `Không thể gọi Trợ lý AI (mã lỗi ${response.status}).`
    );
  }

  return {
    summary: typeof data?.summary === 'string' ? data.summary : '',
    items: Array.isArray(data?.items) ? data.items : [],
  };
}
