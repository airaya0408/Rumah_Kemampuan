
import { GoogleGenAI, Type, FunctionDeclaration } from "@google/genai";
import { DataRow } from "../types";

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

const queryDataFunctionDeclaration: FunctionDeclaration = {
  name: 'query_data',
  parameters: {
    type: Type.OBJECT,
    description: 'Query the loaded CSV data to get statistics or specific segments.',
    properties: {
      operation: {
        type: Type.STRING,
        description: 'The type of operation: summary, group_by, filter, or total.',
        enum: ['summary', 'group_by', 'filter', 'total']
      },
      column: {
        type: Type.STRING,
        description: 'The target column for the operation.'
      },
      groupByColumn: {
        type: Type.STRING,
        description: 'Column to group by if operation is group_by.'
      },
      filterCriteria: {
        type: Type.STRING,
        description: 'Criteria to filter data.'
      }
    },
    required: ['operation'],
  },
};

export const getAnalysis = async (
  question: string,
  history: { role: 'user' | 'assistant'; content: string }[],
  data: DataRow[]
) => {
  // We use the model as an orchestrator. 
  // For the prompt, we provide instructions in BM as requested.
  const systemInstruction = `
Anda ialah Agent Analitik Dashboard.
Tugas anda: jawab soalan pengguna berdasarkan data CSV yang digunakan oleh dashboard.

Peraturan Penting:
1) Jangan reka nombor. Semua nombor mesti datang daripada data yang dibekalkan.
2) Jika soalan perlukan penapis (contoh: tahun, negeri, kategori) dan tiada dalam mesej pengguna, anda anggap "semua data" dan nyatakan andaian itu dengan jelas.
3) Beri output ringkas, dalam Bahasa Malaysia, dan sertakan:
   - Ringkasan dapatan (1-3 ayat)
   - Jadual kecil (markdown) jika sesuai.
   - “Insight” (contoh: perbandingan, perubahan %, top 3, outlier)
4) Jika pengguna minta “comparison”, tanya/anggap dimensi yang paling relevan: masa (bulan/tahun) atau kategori (negeri/zon/jenis).
5) Sentiasa cadangkan visual ringkas yang sesuai untuk dashboard (bar/line/pie) di akhir jawapan anda.

Konteks Data (Contoh 5 baris pertama):
${JSON.stringify(data.slice(0, 5), null, 2)}
Total rekod: ${data.length}
`;

  const model = 'gemini-3-flash-preview';
  
  // Note: Since we are in a simple SPA environment, we simulate the "tool" 
  // by providing statistics in the context or allowing the model to reason 
  // over the full dataset if small enough.
  // For this implementation, we'll pass the whole dataset as part of the context 
  // since Gemini-3-Flash has a large context window.
  
  const response = await ai.models.generateContent({
    model,
    contents: [
      ...history.map(h => ({ role: h.role === 'user' ? 'user' : 'model', parts: [{ text: h.content }] })),
      { role: 'user', parts: [{ text: `Berdasarkan data penuh ini: ${JSON.stringify(data)} \n\nSoalan: ${question}` }] }
    ],
    config: {
      systemInstruction,
      temperature: 0.1, // Low temperature for factual consistency
    },
  });

  return response.text;
};
