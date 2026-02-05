
import { GoogleGenAI, Type } from "@google/genai";
import { DataRow } from "./types";

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

export const getAnalysis = async (
  question: string,
  history: { role: 'user' | 'assistant'; content: string }[],
  data: DataRow[]
) => {
  const model = 'gemini-3-flash-preview';
  
  const systemInstruction = `
Anda ialah Agent Analitik Dashboard Properti-AI Malaysia.
Tugas anda: Jawab soalan pengguna berdasarkan data perumahan yang dibekalkan (145 rekod).

PERATURAN OUTPUT (MESTI JSON):
Anda MESTI mengembalikan jawapan dalam format JSON yang mengandungi:
1. "summary": Analisis mendalam dalam Bahasa Malaysia yang padat dan bermaklumat.
2. "visual": Objek visualisasi yang mengandungi:
   - "title": Tajuk carta/jadual yang spesifik kepada soalan.
   - "chartType": Pilih 'bar', 'table', atau 'none'. Gunakan 'bar' untuk perbandingan nilai.
   - "dataPoints": Array objek { "label": string, "value": number } yang diambil tepat dari data.
   - "insight": Satu ulasan strategik tentang trend data tersebut.

Konteks Data: Data merangkumi harga median, pendapatan isi rumah, dan kemampuan milik rumah mengikut negeri dan jenis rumah di Malaysia.
`;

  try {
    const response = await ai.models.generateContent({
      model,
      contents: [
        ...history.map(h => ({ role: h.role === 'user' ? 'user' : 'model', parts: [{ text: h.content }] })),
        { role: 'user', parts: [{ text: `Data Preview (100 rekod pertama): ${JSON.stringify(data.slice(0, 100))} \n\nSoalan: ${question}` }] }
      ],
      config: {
        systemInstruction,
        temperature: 0.1,
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            summary: { type: Type.STRING },
            visual: {
              type: Type.OBJECT,
              properties: {
                title: { type: Type.STRING },
                chartType: { type: Type.STRING },
                dataPoints: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      label: { type: Type.STRING },
                      value: { type: Type.NUMBER }
                    }
                  }
                },
                insight: { type: Type.STRING }
              }
            }
          }
        }
      },
    });

    return JSON.parse(response.text);
  } catch (error) {
    console.error("Gemini Error:", error);
    return null;
  }
};
