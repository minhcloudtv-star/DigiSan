import Link from "next/link";

export default function Home() {
  return (
    <main className="mx-auto flex min-h-screen max-w-4xl flex-col justify-center px-6 py-16 sm:px-12">
      <p className="mb-5 text-sm font-semibold tracking-widest text-emerald-800">AI HERITAGE</p>
      <h1 className="max-w-2xl text-4xl font-bold leading-tight text-slate-900 sm:text-6xl">Học cùng di sản</h1>
      <p className="mt-6 max-w-2xl text-lg leading-8 text-slate-700">Nền tảng hỗ trợ học sinh tìm hiểu di sản và giáo viên tổ chức hoạt động học tập với sự hỗ trợ của AI.</p>
      <Link href="/login" className="mt-6 w-fit rounded bg-emerald-800 px-5 py-3 font-semibold text-white">Đăng nhập người phụ trách</Link>
      <section aria-labelledby="pilot-title" className="mt-10 rounded-2xl border border-emerald-200 bg-white p-6 sm:p-8">
        <h2 id="pilot-title" className="text-xl font-semibold text-emerald-900">Thí điểm tại Thành cổ Quảng Trị</h2>
        <p className="mt-3 leading-7 text-slate-700">Cùng khám phá lịch sử, kết nối kiến thức và trân trọng những giá trị di sản.</p>
        <p className="mt-5 text-sm text-slate-600">Nền tảng đang được xây dựng. Các hoạt động học tập sẽ được bổ sung trong các giai đoạn tiếp theo.</p>
      </section>
    </main>
  );
}
