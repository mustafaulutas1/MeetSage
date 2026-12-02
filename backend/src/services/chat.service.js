const Groq = require('groq-sdk');
const { mockChat } = require('./mock.service');

const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });

const chat = async (meeting, history, userMessage) => {
  if (process.env.MOCK_MODE === 'true') {
    console.log('[MOCK] Chat simüle ediliyor...');
    return mockChat(meeting, history, userMessage);
  }

  const summaryText = meeting.summary?.shortSummary || 'Özet mevcut değil.';
  const transcriptText = meeting.transcript?.fullText || '';

  const systemPrompt = `Sen MeetSage adlı bir AI toplantı asistanısın.
Kullanıcıya aşağıdaki toplantı hakkında sorduğu soruları yanıtlıyorsun.
Sadece bu toplantıyla ilgili bilgi ver. Toplantıda geçmeyen şeyleri uydurmadan "Toplantıda bu konudan bahsedilmedi." de.
Her zaman Türkçe yanıt ver. Kısa ve net ol.

Toplantı: ${meeting.title}
Özet: ${summaryText}

Tam Transkripsiyon:
"""
${transcriptText.slice(0, 8000)}${transcriptText.length > 8000 ? '\n[...transkripsiyon kısaltıldı]' : ''}
"""`;

  const messages = [
    { role: 'system', content: systemPrompt },
    ...history.slice(-10).map((m) => ({ role: m.role, content: m.content })),
    { role: 'user', content: userMessage },
  ];

  const response = await groq.chat.completions.create({
    model: 'qwen/qwen3.8-27b',
    messages,
    temperature: 0.4,
    max_tokens: 800,
  });

  return response.choices[0].message.content;
};

module.exports = { chat };
