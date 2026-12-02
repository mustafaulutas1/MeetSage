const fs = require('fs');
const Groq = require('groq-sdk');
const { mockTranscribe } = require('./mock.service');

const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });

/**
 * Groq Whisper API ile ses/video dosyasını metne çevirir.
 * Model: whisper-large-v3-turbo (hızlı ve ücretsiz)
 */
const transcribe = async (filePath) => {
  if (process.env.MOCK_MODE === 'true') {
    console.log('[MOCK] Transkripsiyon simüle ediliyor...');
    return mockTranscribe(filePath);
  }

  console.log(`[Transcription] Dosya gönderiliyor: ${filePath}`);

  const fileStream = fs.createReadStream(filePath);

  const response = await groq.audio.transcriptions.create({
    file: fileStream,
    model: 'whisper-large-v3-turbo', // ücretsiz, hızlı
    response_format: 'verbose_json',
    language: 'tr',
  });

  const fullText = response.text;
  console.log(`[Transcription] Tamamlandı. ${fullText.length} karakter.`);

  const segments = (response.segments || []).map((seg, index) => ({
    speakerLabel: `SPEAKER_${String(Math.floor(index / 5)).padStart(2, '0')}`,
    text: seg.text.trim(),
    startTime: seg.start,
    endTime: seg.end,
  }));

  const duration = response.segments?.length
    ? Math.round(response.segments[response.segments.length - 1].end)
    : null;

  return { fullText, segments, duration };
};

module.exports = { transcribe };
