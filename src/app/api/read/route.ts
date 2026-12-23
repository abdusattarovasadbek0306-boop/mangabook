import { NextResponse } from "next/server";
import { GUEST_COOKIE } from "@/lib/auth";
import { loadChapterForReader } from "@/lib/reader";

export async function POST(request: Request) {
  try {
    const { seriesSlug, chapterNumber } = await request.json();
    const res = await loadChapterForReader(
      String(seriesSlug || ""),
      Number(chapterNumber)
    );

    const response = NextResponse.json(res.data, { status: res.status });
    if (res.isNewGuest && res.guestId) {
      response.cookies.set(GUEST_COOKIE, res.guestId, {
        httpOnly: true,
        sameSite: "lax",
        path: "/",
        maxAge: 60 * 60 * 24 * 365,
      });
    }
    return response;
  } catch (err) {
    console.error("Read API error:", err);
    return NextResponse.json(
      { error: "Bobni yuklashda xatolik" },
      { status: 500 }
    );
  }
}
