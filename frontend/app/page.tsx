import Link from 'next/link';

export default function HomePage() {
  return (
    <main className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center">
      <div className="text-center max-w-2xl px-6">
        <h1 className="text-5xl font-bold text-gray-900 mb-4">
          Meet<span className="text-blue-600">Sage</span>
        </h1>
        <p className="text-xl text-gray-600 mb-8">
          Toplantılarını otomatik analiz et. Kararları, görevleri ve önemli noktaları saniyeler içinde çıkar.
        </p>
        <div className="flex gap-4 justify-center">
          <Link
            href="/auth/register"
            className="bg-blue-600 text-white px-8 py-3 rounded-lg font-medium hover:bg-blue-700 transition"
          >
            Ücretsiz Başla
          </Link>
          <Link
            href="/auth/login"
            className="border border-gray-300 text-gray-700 px-8 py-3 rounded-lg font-medium hover:bg-white transition"
          >
            Giriş Yap
          </Link>
        </div>
      </div>
    </main>
  );
}
