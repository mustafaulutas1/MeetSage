const Groq = require('groq-sdk');
const { mockAnalyze } = require('./mock.service');

const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });

const analyze = async (fullText) => {
  if (process.env.MOCK_MODE === 'true') {
    console.log('[MOCK] Analiz simüle ediliyor...');
    return mockAnalyze(fullText);
  }

  console.log('[Analysis] Analiz başlıyor...');

  const prompt = `Aşağıdaki toplantı transkripsiyonunu analiz et ve YALNIZCA geçerli bir JSON nesnesi döndür. Başka hiçbir şey yazma.

Transkripsiyon:
"""
${fullText}
"""

Şu yapıda JSON döndür:
{
  "summary": "Toplantının 3-5 cümlelik özeti",
  "keyPoints": ["Önemli nokta 1", "Önemli nokta 2"],
  "decisions": [
    { "content": "Karar metni", "madeBy": "Kişi adı veya null" }
  ],
  "problems": [
    { "problem": "Sorun açıklaması", "solution": "Çözüm önerisi veya null" }
  ],
  "tasks": [
    {
      "title": "Görev başlığı",
      "description": "Detay açıklama",
      "assignee": "Kişi adı veya null",
      "dueDate": "YYYY-MM-DD veya null"
    }
  ]
}`;

  const response = await groq.chat.completions.create({
    model: 'qwen/qwen3.8-27b',
    messages: [
      {
        role: 'system',
        content: 'Sen bir toplantı analiz asistanısın. Verilen transkripsiyonu analiz edip SADECE JSON formatında yanıt verirsin. JSON dışında hiçbir şey yazmazsın. Türkçe karakterleri (ğ, ü, ş, ı, ö, ç) doğru kullan.',
      },
      { role: 'user', content: prompt },
    ],
    temperature: 0.2,
    max_tokens: 2000,
  });

  const content = response.choices[0].message.content.trim();
  console.log('[Analysis] Tamamlandı.');

  const jsonMatch = content.match(/\{[\s\S]*\}/);
  if (!jsonMatch) throw new Error('Geçerli JSON bulunamadı: ' + content.slice(0, 200));

  return JSON.parse(jsonMatch[0]);
};

module.exports = { analyze };
