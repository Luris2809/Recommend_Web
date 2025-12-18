
import { GoogleGenAI } from "@google/genai";

// Prefer Vite env when running in browser, fall back to process.env
const apiKey = (typeof import.meta !== 'undefined' && (import.meta as any).env?.VITE_GEMINI_API_KEY)
  || process.env.GEMINI_API_KEY
  || process.env.API_KEY;

const ai = apiKey ? new GoogleGenAI({ apiKey }) : null;

export interface GeminiAnalysisResult {
  officialName: string;
  recType: string;
  category: string;
  maker?: string;
  tags: string[];
  summary: string;
  isSpecificModel: boolean;
  modelNumber?: string;
  feedbackMessage?: string;
  confidenceScore: number;
  sourceUrl?: string;
  price?: number;
  releaseDate?: string;
}

export const analyzeProductWithGemini = async (
  inputName: string, 
  inputDesc: string,
  knownCategories: string[] = [],
  imageUrl?: string
): Promise<GeminiAnalysisResult | null> => {
  try {
    const resp = await fetch('/api/analyze', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ inputName, inputDesc, knownCategories, imageUrl })
    });

    if (resp.ok) {
      const data = await resp.json();
      return data as GeminiAnalysisResult | null;
    }

    // バックエンドAPIが失敗した場合、エラーをログに出力してnullを返す
    const errorData = await resp.text();
    console.error(`Backend /api/analyze failed with status ${resp.status}:`, errorData);
    return null;
  }

  catch (e) {
    console.error('Backend /api/analyze failed. Network or server error.', e);
    return null;
  }
};
