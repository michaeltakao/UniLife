const GEMINI_API_KEY = 'AIzaSyABsJ1yKPKLnby4uDr3ivscAtyBTh3SM1s';
const API_URL = `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${GEMINI_API_KEY}`;

export interface FoodAnalysisResult {
  foods: string[];
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  estimatedCost: number;
  advice: string;
}

export const analyzeFoodImage = async (base64Image: string): Promise<FoodAnalysisResult> => {
  const prompt = `この食事の写真を分析してください。以下をJSON形式で回答してください（日本語）:
{
  "foods": ["料理名1", "料理名2"],
  "calories": カロリー数(kcal),
  "protein": タンパク質(g),
  "carbs": 炭水化物(g),
  "fat": 脂質(g),
  "estimatedCost": 推定コスト(円),
  "advice": "栄養とコストの観点からのアドバイス（1文）"
}
JSONのみ返してください。`;

  const response = await fetch(API_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [{
        parts: [
          { text: prompt },
          {
            inline_data: {
              mime_type: 'image/jpeg',
              data: base64Image,
            },
          },
        ],
      }],
      generationConfig: { temperature: 0.2, maxOutputTokens: 512 },
    }),
  });

  if (!response.ok) throw new Error('API error');
  const data = await response.json();
  const text = data.candidates?.[0]?.content?.parts?.[0]?.text ?? '';
  const jsonMatch = text.match(/\{[\s\S]*\}/);
  if (!jsonMatch) throw new Error('Parse error');
  return JSON.parse(jsonMatch[0]);
};
