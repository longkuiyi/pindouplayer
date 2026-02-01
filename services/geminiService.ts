
import { GoogleGenAI, Type } from "@google/genai";
import { PatternAIResponse } from "../types";
import { BEAD_LIBRARY } from "../constants/beads";

export const generatePattern = async (prompt: string, size: number = 16): Promise<PatternAIResponse> => {
  // Always create a new GoogleGenAI instance right before making an API call to ensure fresh configuration.
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

  // 提取常用颜色 ID 以减小 Prompt 体积，同时保证 AI 能选对色
  const commonIds = BEAD_LIBRARY.filter(b => b.isCommon).map(b => `${b.id}(${b.name})`).join(', ');

  const response = await ai.models.generateContent({
    model: 'gemini-3-flash-preview',
    contents: `你是一个专业的像素拼豆设计师。
请根据描述设计一个 ${size}x${size} 的彩色拼豆图案。
描述：${prompt}

规则：
1. 输出网格必须是 ${size}x${size} 的二维数组。
2. 尽量使用丰富的色彩，不要只用黑白。
3. 只能使用以下提供的官方编号（及其对应的颜色含义）：[${commonIds}]。
4. 如果某个格子没有豆子，请填充 null。
5. 设计风格要简约、可爱，符合拼豆实物制作逻辑。`,
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          grid: {
            type: Type.ARRAY,
            items: {
              type: Type.ARRAY,
              items: { type: Type.STRING, description: "Bead ID (e.g., H1, S2, C5) or null" }
            }
          },
          suggestedColors: {
            type: Type.ARRAY,
            items: { type: Type.STRING }
          }
        },
        required: ["grid", "suggestedColors"]
      }
    }
  });

  const text = response.text.trim();
  return JSON.parse(text) as PatternAIResponse;
};
