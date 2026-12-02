/**
 * MOCK SERVİSİ — Gerçek API key olmadan test etmek için.
 * .env dosyasında MOCK_MODE=true olduğunda devreye girer.
 */

const mockTranscribe = async (filePath) => {
  // Gerçek dosyayı okumadan sahte transkripsiyon döndür
  await new Promise((r) => setTimeout(r, 1500)); // gerçekçi gecikme

  return {
    fullText: `Ahmet: Merhaba arkadaşlar, toplantıya hoş geldiniz. Bugün Q4 sprint planlamasını yapacağız.

Mehmet: Teşekkürler Ahmet. Geçen haftaki görevlerin durumuna bakacak olursak, API entegrasyonu %80 tamamlandı.

Ayşe: Ben de tasarım tarafında mockup'ları bitirdim, review için hazır.

Ahmet: Harika. Peki bu sprint için önceliklerimiz ne olacak?

Mehmet: Bence önce ödeme modülünü tamamlamalıyız. Müşteriler bekliyor.

Ayşe: Katılıyorum. Ayrıca mobil uygulama için responsif tasarımı da bu sprint'e alalım.

Ahmet: Tamam. O zaman şunu kararlaştıralım: Mehmet ödeme modülünü cuma gününe kadar bitirecek. Ayşe responsif tasarımı çarşambaya kadar hazırlayacak. Ben de müşteri sunumu için demo ortamını hazırlayacağım.

Mehmet: Bir sorun var aslında, test veritabanında performans sorunları yaşıyoruz. Sorgu süreleri çok uzun.

Ayşe: Bunun için index eklemek işe yarayabilir.

Ahmet: Haklısın Ayşe. Mehmet, veritabanı optimizasyonunu da listeye ekle ama öncelik ödeme modülü.

Mehmet: Anlaşıldı.

Ahmet: Son olarak, bir sonraki toplantıda müşteri geri bildirimlerini konuşacağız. Hepinize iyi çalışmalar.`,

    segments: [
      { speakerLabel: 'Ahmet', text: 'Merhaba arkadaşlar, toplantıya hoş geldiniz. Bugün Q4 sprint planlamasını yapacağız.', startTime: 0, endTime: 6 },
      { speakerLabel: 'Mehmet', text: 'Teşekkürler Ahmet. Geçen haftaki görevlerin durumuna bakacak olursak, API entegrasyonu %80 tamamlandı.', startTime: 7, endTime: 14 },
      { speakerLabel: 'Ayşe', text: 'Ben de tasarım tarafında mockup\'ları bitirdim, review için hazır.', startTime: 15, endTime: 20 },
      { speakerLabel: 'Ahmet', text: 'Harika. Peki bu sprint için önceliklerimiz ne olacak?', startTime: 21, endTime: 25 },
      { speakerLabel: 'Mehmet', text: 'Bence önce ödeme modülünü tamamlamalıyız. Müşteriler bekliyor.', startTime: 26, endTime: 31 },
      { speakerLabel: 'Ayşe', text: 'Katılıyorum. Ayrıca mobil uygulama için responsif tasarımı da bu sprint\'e alalım.', startTime: 32, endTime: 38 },
      { speakerLabel: 'Ahmet', text: 'Tamam. Mehmet ödeme modülünü cuma gününe kadar bitirecek. Ayşe responsif tasarımı çarşambaya kadar hazırlayacak.', startTime: 39, endTime: 48 },
      { speakerLabel: 'Mehmet', text: 'Bir sorun var aslında, test veritabanında performans sorunları yaşıyoruz.', startTime: 49, endTime: 55 },
      { speakerLabel: 'Ayşe', text: 'Bunun için index eklemek işe yarayabilir.', startTime: 56, endTime: 60 },
      { speakerLabel: 'Ahmet', text: 'Haklısın Ayşe. Mehmet veritabanı optimizasyonunu da listeye ekle ama öncelik ödeme modülü.', startTime: 61, endTime: 68 },
    ],
    duration: 70,
  };
};

const mockAnalyze = async (fullText) => {
  await new Promise((r) => setTimeout(r, 2000));

  return {
    summary: 'Q4 sprint planlaması yapıldı. Ödeme modülü ve responsif tasarım bu sprintin öncelikli görevleri olarak belirlendi. Veritabanı performans sorunu tespit edildi ve çözüm önerildi.',
    keyPoints: [
      'API entegrasyonu %80 tamamlandı',
      'Tasarım mockup\'ları review için hazır',
      'Ödeme modülü müşteri talebi nedeniyle önceliklendirildi',
      'Test veritabanında performans sorunu mevcut',
      'Bir sonraki toplantıda müşteri geri bildirimleri konuşulacak',
    ],
    decisions: [
      { content: 'Ödeme modülü bu sprint\'in en yüksek öncelikli görevi olarak belirlendi.', madeBy: 'Ahmet' },
      { content: 'Mobil uygulama responsif tasarımı bu sprint\'e alındı.', madeBy: 'Ahmet' },
      { content: 'Bir sonraki toplantı müşteri geri bildirimleri üzerine yapılacak.', madeBy: 'Ahmet' },
    ],
    problems: [
      { problem: 'Test veritabanında performans sorunları yaşanıyor, sorgu süreleri uzun.', solution: 'Veritabanı tablolarına index eklenmesi önerildi.' },
    ],
    tasks: [
      { title: 'Ödeme modülünü tamamla', description: 'Müşteri tarafından beklenen ödeme entegrasyonunu bitir.', assignee: 'Mehmet', dueDate: null },
      { title: 'Responsif tasarımı hazırla', description: 'Mobil uygulama için responsive CSS düzenlemelerini tamamla.', assignee: 'Ayşe', dueDate: null },
      { title: 'Demo ortamını hazırla', description: 'Müşteri sunumu için demo environment kurulumu.', assignee: 'Ahmet', dueDate: null },
      { title: 'Veritabanı optimizasyonu', description: 'Performans sorunlarını gidermek için index ekle.', assignee: 'Mehmet', dueDate: null },
    ],
  };
};

const mockChat = async (meeting, history, userMessage) => {
  await new Promise((r) => setTimeout(r, 800));

  const q = userMessage.toLowerCase();

  if (q.includes('karar')) {
    return 'Bu toplantıda 3 karar alındı:\n1. Ödeme modülü sprint\'in en yüksek önceliği olarak belirlendi.\n2. Mobil responsif tasarım bu sprint\'e alındı.\n3. Bir sonraki toplantı müşteri geri bildirimleri üzerine yapılacak.';
  }
  if (q.includes('görev') || q.includes('kim')) {
    return 'Toplantıda belirlenen görevler:\n• Mehmet → Ödeme modülünü tamamla\n• Ayşe → Responsif tasarımı hazırla\n• Ahmet → Demo ortamını hazırla\n• Mehmet → Veritabanı optimizasyonu (ek görev)';
  }
  if (q.includes('sorun') || q.includes('problem')) {
    return 'Toplantıda bir sorun tespit edildi: Test veritabanında performans sorunları yaşanıyor ve sorgu süreleri çok uzun. Çözüm önerisi olarak veritabanı tablolarına index eklenmesi kararlaştırıldı.';
  }
  if (q.includes('sonraki') || q.includes('gelecek')) {
    return 'Bir sonraki toplantıda müşteri geri bildirimleri konuşulacak. Ahmet\'in demo ortamını hazırlamış olması bekleniyor.';
  }
  if (q.includes('mehmet')) {
    return 'Mehmet bu toplantıda 2 göreve atandı:\n1. Ödeme modülünü tamamla (öncelikli)\n2. Veritabanı optimizasyonu (index ekleme)';
  }
  if (q.includes('ayşe') || q.includes('ayse')) {
    return 'Ayşe tasarım mockup\'larını tamamladığını bildirdi ve responsif tasarım görevini üstlendi. Ayrıca veritabanı sorununa index önerisini getiren de Ayşe oldu.';
  }

  return `"${userMessage}" sorusuna dair toplantıda şu bilgiler geçti: Bu bir mock (test) modudur. Gerçek OpenAI API key eklendiğinde asıl transkripsiyon analiz edilecek.`;
};

module.exports = { mockTranscribe, mockAnalyze, mockChat };
