import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;

interface CatalogSummaryItem {
  id: string;
  groupId: string;
  name: string;
  unit: string;
  listPrice: number;
  salePrice: number;
  years: number;
  desc?: string;
}

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('Chưa cấu hình GEMINI_API_KEY trong biến môi trường máy chủ.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

async function createApp() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.post('/api/ai/recommend', async (req, res) => {
    try {
      const scenario = typeof req.body?.scenario === 'string' ? req.body.scenario.trim() : '';
      const catalog: CatalogSummaryItem[] = Array.isArray(req.body?.catalog) ? req.body.catalog : [];

      if (!scenario) {
        return res.status(400).json({ error: 'Vui lòng nhập tình huống hoặc nhu cầu khách hàng.' });
      }
      if (catalog.length === 0) {
        return res.status(400).json({ error: 'Danh mục sản phẩm trống.' });
      }

      const ai = getGeminiClient();

      const sanitizedCatalog = catalog.slice(0, 200).map((item) => ({
        id: String(item.id || ''),
        groupId: String(item.groupId || ''),
        name: String(item.name || ''),
        unit: String(item.unit || ''),
        salePrice: Number(item.salePrice) || 0,
        years: Number(item.years) || 0,
        desc: item.desc ? String(item.desc).slice(0, 140) : '',
      }));

      const systemInstruction = `Bạn là chuyên viên tư vấn giải pháp phần mềm MISA.
Nhiệm vụ: Dựa vào tình huống khách hàng và danh mục bán lẻ & thuê dịch vụ được cung cấp, hãy đề xuất cấu hình sản phẩm tối ưu nhất.
Quy tắc bắt buộc:
1. CHỈ sử dụng các ID sản phẩm tồn tại chính xác trong danh mục cung cấp. Không tự bịa gói Combo hoặc ID mới.
2. Nếu khách hàng mua hóa đơn điện tử (group_2, ví dụ HĐ thường hoặc HĐ máy tính tiền) mà KHÔNG có gói Kế toán mục I (group_1), bắt buộc gợi ý kèm:
   - Phí khởi tạo tương ứng: "inv_init_std" (nếu HĐ thường) hoặc "inv_init_pos" (nếu HĐ máy tính tiền)
   - Và Phí duy trì hằng năm: "inv_maint_1y".
3. Nếu doanh nghiệp mới thành lập năm 2026 thuê dịch vụ kế toán trọn gói, ưu tiên gợi ý "asp_2026_3y" hoặc "asp_2026_5y" (đã gồm kế toán, HĐ đầu ra, INBOT, CKS, BHXH).
4. Ghi rõ số lượng (qty >= 1), kỳ hạn/đơn vị (term) và lý do chọn ngắn gọn, thiết thực bằng tiếng Việt.`;

      const userInput = `Tình huống khách hàng:\n"${scenario}"\n\nDanh mục sản phẩm khả dụng (JSON):\n${JSON.stringify(sanitizedCatalog)}`;

      const interaction = await ai.interactions.create({
        model: 'gemini-2.5-flash',
        system_instruction: systemInstruction,
        input: userInput,
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              summary: {
                type: 'string',
                description: 'Nhận định ngắn gọn 1-2 câu về giải pháp đề xuất cho khách hàng.',
              },
              items: {
                type: 'array',
                description: 'Danh sách sản phẩm MISA đề xuất',
                items: {
                  type: 'object',
                  properties: {
                    id: { type: 'string', description: 'ID chính xác trong danh mục cung cấp' },
                    qty: { type: 'integer', description: 'Số lượng cần mua (>= 1)' },
                    term: { type: 'string', description: 'Kỳ hạn hoặc quy mô gói (VD: 3 năm, 5.000 số)' },
                    reason: { type: 'string', description: 'Lý do chọn sản phẩm này' },
                  },
                  required: ['id', 'qty', 'term', 'reason'],
                },
              },
            },
            required: ['summary', 'items'],
          },
        },
      });

      const rawText = interaction.output_text?.trim();
      if (!rawText) {
        return res.status(502).json({ error: 'Trợ lý AI không trả về dữ liệu hợp lệ. Vui lòng thử lại.' });
      }

      const parsed = JSON.parse(rawText);
      return res.json(parsed);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Lỗi kết nối Gemini API.';
      const status =
        typeof err === 'object' && err !== null && 'status' in err && typeof (err as { status: unknown }).status === 'number'
          ? (err as { status: number }).status
          : 500;
      console.error('AI recommendation error:', message);
      return res.status(status >= 400 && status < 600 ? status : 500).json({
        error: message,
      });
    }
  });

  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`MISA Quote Server running on http://0.0.0.0:${PORT}`);
  });
}

createApp();
