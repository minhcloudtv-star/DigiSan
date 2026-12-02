import Link from "next/link";
import Image from "next/image";
import { photos } from "@/lib/journeys/catalog";
export default function Home() {
  return (
    <main className="heritage">
      <small>AI HERITAGE</small>
      <header>
        <h1>Học cùng di sản</h1>
        <p>
          Khám phá Thành cổ Quảng Trị cùng lớp qua những dấu tích, tư liệu và
          câu chuyện tại điểm tham quan.
        </p>
      </header>
      <Image
        src="/heritage/16.jpg"
        className="stage-photo"
        width={720}
        height={400}
        priority
        alt="Cổng Thành cổ Quảng Trị"
      />
      <a className="credit" href={photos[16].source}>
        Phương Huy · CC BY-SA 4.0 · ảnh cắt khung
      </a>
      <h2>Thí điểm tại Thành cổ Quảng Trị</h2>
      <nav className="route-list">
        <Link href="/journeys">
          Thư viện 12 hành trình<small>Chọn tuyến và xem ảnh từng chặng</small>
        </Link>
        <Link href="/join">
          Tham gia chuyến đi<small>Nhập mã hoặc quét QR của giáo viên</small>
        </Link>
        <Link href="/login">Đăng nhập người phụ trách</Link>
      </nav>
    </main>
  );
}
