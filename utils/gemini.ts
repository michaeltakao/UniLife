const GEMINI_API_KEY = 'AIzaSyABsJ1yKPKLnby4uDr3ivscAtyBTh3SM1s';
const API_URL = `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${GEMINI_API_KEY}`;

export const askGemini = async (
  userMessage: string,
  context?: string
): Promise<string> => {
  const systemPrompt = `あなたは一人暮らしの大学生の生活をサポートするAIアシスタントです。
学業、家計管理、健康・筋トレ、食事、目標達成、メンタルヘルスなど大学生が直面するあらゆる悩みに寄り添い、
具体的で実践的なアドバイスとサポートプランを提案してください。
返答は日本語で、親しみやすく温かいトーンで答えてください。
長すぎず、要点を絞って答えてください。${context ? `\n\nユーザーの現在の状況:\n${context}` : ''}`;

  const response = await fetch(API_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [
        {
          parts: [
            { text: systemPrompt + '\n\nユーザー: ' + userMessage },
          ],
        },
      ],
      generationConfig: {
        temperature: 0.8,
        maxOutputTokens: 1024,
      },
    }),
  });

  if (!response.ok) throw new Error('Gemini API error');
  const data = await response.json();
  return data.candidates?.[0]?.content?.parts?.[0]?.text ?? 'エラーが発生しました。';
};
