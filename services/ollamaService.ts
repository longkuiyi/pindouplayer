
import { PatternAIResponse } from "../types";
import { BEAD_LIBRARY } from "../constants/beads";

const OLLAMA_BASE_URL = import.meta.env.VITE_OLLAMA_BASE_URL || 'http://localhost:11434';
const OLLAMA_MODEL = import.meta.env.VITE_OLLAMA_MODEL || 'llama3';
const OLLAMA_API_KEY = import.meta.env.VITE_OLLAMA_API_KEY || '';

export const generatePattern = async (prompt: string, size: number = 16): Promise<PatternAIResponse> => {
  // 提取基础颜色 ID 以减小 Prompt 体积
  const commonIds = BEAD_LIBRARY.filter(b => b.isBasic).map(b => `${b.id}(${b.name})`).join(', ');

  const systemPrompt = `你是一个专业的像素拼豆设计师。
请根据描述设计一个 ${size}x${size} 的彩色拼豆图案。
输出必须是纯 JSON 格式，不要包含任何 Markdown 代码块或解释性文字。

JSON 结构：
{
  "grid": (string | null)[][], // ${size}x${size} 的二维数组，填充 Bead ID (如 H1, S2) 或 null
  "suggestedColors": string[] // 使用到的颜色 ID 列表
}

规则：
1. grid 必须是精确的 ${size}x${size} 二维数组。
2. 尽量使用丰富的色彩，不要只用黑白。
3. 只能使用以下提供的官方编号：[${commonIds}]。
4. 如果某个格子没有豆子，请填充 null。
5. 设计风格要简约、可爱，符合拼豆实物制作逻辑。`;

  try {
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
    };

    if (OLLAMA_API_KEY) {
      headers['Authorization'] = `Bearer ${OLLAMA_API_KEY}`;
    }

    const response = await fetch(`${OLLAMA_BASE_URL}/api/generate`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        model: OLLAMA_MODEL,
        prompt: `系统指令：${systemPrompt}\n\n用户描述：${prompt}\n\n请直接输出 JSON：`,
        stream: false,
        format: 'json'
      }),
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(errorData.error || `Ollama API error: ${response.statusText}`);
    }

    const data = await response.json();
    let text = data.response.trim();
    
    // 清理可能存在的 Markdown 代码块标记
    if (text.startsWith('```json')) {
      text = text.replace(/^```json/, '').replace(/```$/, '').trim();
    } else if (text.startsWith('```')) {
      text = text.replace(/^```/, '').replace(/```$/, '').trim();
    }

    const result = JSON.parse(text);

    // 验证返回的 grid 大小是否正确，如果不正确则进行简单处理或抛错
    if (!result.grid || !Array.isArray(result.grid)) {
      throw new Error('Invalid grid format from AI');
    }

    return result as PatternAIResponse;
  } catch (error) {
    console.error('Ollama Generation Error:', error);
    throw error;
  }
};
