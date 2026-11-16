import "dotenv/config";
import { GoogleGenAI } from "@google/genai";

const apiKey = process.env.GEMINI_API_KEY?.trim();

if (!apiKey) {
  console.error("Gemini configuration error: GEMINI_API_KEY is missing.");
}

const ai = apiKey
  ? new GoogleGenAI({ apiKey })
  : null;

export default ai;