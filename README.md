# MeetSage

AI destekli toplantı analiz uygulaması. Ses/video kayıtlarını metne dönüştürür, özetler, karar ve görevleri otomatik çıkarır.

## Özellikler

- 🎙️ Ses/video dosyası yükleme ve Whisper API ile transkripsiyon
- 🤖 OpenAI ile toplantı özeti, karar ve aksiyon çıkarımı
- ✅ Otomatik görev belirleme ve atama
- 💬 Toplantıya soru sor (AI Chat)
- 📊 Dashboard — geçmiş toplantılar, görevler, istatistikler

## Teknoloji Yığını

| Katman | Teknoloji |
|--------|-----------|
| Frontend | Next.js 14, Tailwind CSS |
| Backend | Node.js, Express.js |
| Veritabanı | PostgreSQL, Prisma ORM |
| AI | OpenAI API, Whisper API |
| Auth | JWT |

## Kurulum

### Gereksinimler
- Node.js 18+
- PostgreSQL

### Backend
```bash
cd backend
npm install
cp .env.example .env   # ortam değişkenlerini doldur
npx prisma migrate dev
npm run dev
```

### Frontend
```bash
cd frontend
npm install
cp .env.example .env.local
npm run dev
```

## Klasör Yapısı

```
meetsage/
├── frontend/          # Next.js uygulaması
└── backend/           # Express API + Prisma
```
