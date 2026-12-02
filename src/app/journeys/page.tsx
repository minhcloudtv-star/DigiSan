import Link from "next/link";
import Image from "next/image";
import { journeys, photos } from "@/lib/journeys/catalog";
export default function Library() {
  return (
    <main className="heritage">
      <Link href="/">‹ AI Heritage</Link>
      <header>
        <small>THƯ VIỆN HÀNH TRÌNH</small>
        <h1>Thành cổ Quảng Trị</h1>
        <p>Chọn hành trình theo thời gian và điều nhóm muốn khám phá.</p>
      </header>
      <Image
        className="w-full object-cover"
        src="/heritage/16.jpg"
        width={640}
        height={320}
        alt="Cổng Thành cổ Quảng Trị"
      />
      <a className="credit" href={photos[16].source}>
        Cổng Thành cổ · Phương Huy · CC BY-SA 4.0
      </a>
      <nav className="route-list">
        {journeys.map((j) => (
          <Link key={j.id} href={"/journeys/" + j.id}>
            <span>{j.title}</span>
            <small>
              {j.id} · {j.meta}
            </small>
          </Link>
        ))}
      </nav>
      <Link className="primary" href="/join">
        Tham gia bằng mã
      </Link>
    </main>
  );
}
