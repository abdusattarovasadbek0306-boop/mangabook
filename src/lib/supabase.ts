import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { hashPassword } from "./db";

export function isSupabaseConfigured(): boolean {
  return Boolean(
    process.env.SUPABASE_URL &&
      process.env.SUPABASE_SERVICE_ROLE_KEY &&
      process.env.SUPABASE_URL.startsWith("http")
  );
}

declare global {
  // eslint-disable-next-line no-var
  var __mangabookSupabase: SupabaseClient | undefined;
  // eslint-disable-next-line no-var
  var __mangabookSupabaseSeeded: boolean | undefined;
}

export function getSupabase(): SupabaseClient {
  if (!global.__mangabookSupabase) {
    global.__mangabookSupabase = createClient(
      process.env.SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY!,
      {
        auth: {
          persistSession: false,
          autoRefreshToken: false,
        },
      }
    );
  }
  return global.__mangabookSupabase;
}

export async function ensureSupabaseSeeded(): Promise<void> {
  if (!isSupabaseConfigured() || global.__mangabookSupabaseSeeded) return;
  const sb = getSupabase();

  const { count: userCount, error: userErr } = await sb
    .from("users")
    .select("*", { count: "exact", head: true });
  if (userErr) {
    console.error("Supabase users check error:", userErr.message);
    return;
  }

  if ((userCount ?? 0) === 0) {
    const futurePro = new Date(
      Date.now() + 30 * 24 * 3600 * 1000
    ).toISOString();
    await sb.from("users").insert([
      {
        name: "Admin",
        email: "admin@mangabook.uz",
        password_hash: hashPassword("admin123"),
        role: "admin",
        pro_until: futurePro,
      },
      {
        name: "Jasur (Bepul)",
        email: "user@mangabook.uz",
        password_hash: hashPassword("user123"),
        role: "user",
        pro_until: null,
      },
      {
        name: "Sardor (PRO)",
        email: "pro@mangabook.uz",
        password_hash: hashPassword("pro123"),
        role: "user",
        pro_until: futurePro,
      },
    ]);
  }

  const { count: seriesCount } = await sb
    .from("series")
    .select("*", { count: "exact", head: true });

  if ((seriesCount ?? 0) === 0) {
    const { data: genreRows } = await sb.from("genres").select("id, slug");
    const genreMap = new Map<string, number>();
    for (const g of genreRows || []) {
      genreMap.set(g.slug, Number(g.id));
    }

    const demoSeries = [
      {
        title: "Qilich Ustasi: Soya Yo'li",
        alt_title: "Sword Master of the Shadow Peak",
        slug: "qilich-ustasi-soya-yoli",
        description:
          "Qadimiy Murim olamida oddiy shogird sifatida boshlagan Lin Chen tasodifan Samoviy Qilich ruhini uyg'otadi. Endi u yetti buyuk mazhabga qarshi chiqib, eng yuqori cho'qqiga ko'tarilishi kerak.",
        cover_url: "/covers/qilich-ustasi.jpg",
        type: "Manhua",
        status: "Davom etmoqda",
        author: "Chen Feng",
        release_year: 2025,
        rating: 9.8,
        views: 48200,
        is_featured: true,
        genres: ["murim", "jangari", "sarguzasht", "fantastika"],
        chapterCount: 10,
      },
      {
        title: "Omadli Sehrgar: Oltin Mo'jiza",
        alt_title: "The Luckiest Archmage",
        slug: "omadli-sehrgar-oltin-mojiza",
        description:
          "Sehrgarlik akademiyasidan haydalish arafasida turgan dangasa talaba Arslon tasodifan 999% omad tizimiga ega bo'ladi. Har safar jiddiy xato qilsa, natijasi kulgili darajada ajoyib g'alabaga aylanib ketadi!",
        cover_url: "/covers/omadli-sehrgar.svg",
        type: "Manhua",
        status: "Davom etmoqda",
        author: "Li Hao",
        release_year: 2026,
        rating: 9.7,
        views: 39600,
        is_featured: true,
        genres: ["komediya", "fantastika", "sehrgarlik", "sarguzasht"],
        chapterCount: 10,
      },
      {
        title: "Soya Ovchisi: Zindon Tizimi",
        alt_title: "Shadow Hunter System",
        slug: "soya-ovchisi-zindon-tizimi",
        description:
          "Dunyo bo'ylab sirli darvozalar ochilib, maxluqlar paydo bo'lganida, eng kuchsiz E-darajali ovchi Bekzod o'ziga xos yashirin tizimga ulanadi. Har bir jang uni afsonaviy Soya Hukmdoriga aylantiradi.",
        cover_url: "/covers/soya-ovchisi.svg",
        type: "Manhwa",
        status: "Davom etmoqda",
        author: "Park Jin-Woo",
        release_year: 2025,
        rating: 9.6,
        views: 54100,
        is_featured: true,
        genres: ["jangari", "fantastika", "sarguzasht"],
        chapterCount: 9,
      },
      {
        title: "Qirolicha Qaytishi: Ikkinchi Hayot",
        alt_title: "Return of the Silver Empress",
        slug: "qirolicha-qaytishi-ikkinchi-hayot",
        description:
          "Xiyonat tufayli taxtdan ayrilgan malika Elara 10 yil orqaga qaytadi. Bu safar u nafaqat dushmanlaridan o'ch oladi, balki imperiyaning eng qudratli hukmdoriga aylanadi.",
        cover_url: "/covers/qirolicha-qaytishi.jpg",
        type: "Manhwa",
        status: "Davom etmoqda",
        author: "Seo Yeon",
        release_year: 2026,
        rating: 9.4,
        views: 31400,
        is_featured: false,
        genres: ["romantika", "reinkarnatsiya", "drama", "fantastika"],
        chapterCount: 8,
      },
      {
        title: "Ajdarho Merosi: Olovli Jangchi",
        alt_title: "Legacy of the Crimson Dragon",
        slug: "ajdarho-merosi-olovli-jangchi",
        description:
          "Qadimgi olovli ajdarho qonini meros qilib olgan yosh jangchi o'z qabilasini himoya qilish uchun xavfli sarguzashtga otlanadi. Yo'lda uni ham jiddiy janglar, ham kulgili do'stlar kutmoqda.",
        cover_url: "/covers/ajdarho-merosi.svg",
        type: "Manhua",
        status: "Davom etmoqda",
        author: "Wang Lei",
        release_year: 2025,
        rating: 9.2,
        views: 27900,
        is_featured: false,
        genres: ["jangari", "komediya", "murim", "sarguzasht"],
        chapterCount: 8,
      },
      {
        title: "Boshqa Dunyoda Choyxona Ochdim",
        alt_title: "Opening a Teahouse in Another World",
        slug: "boshqa-dunyoda-choyxona-ochdim",
        description:
          "Oddiy oshpaz sehrli olamga tushib qoladi va qahramon bo'lish o'rniga tinchgina choyxona ochadi. Ammo uning palovi va choyi shu qadar mazaliki, hatto qora imperator va ajdarholar ham navbatga turadi!",
        cover_url: "/covers/choyxona-isekai.svg",
        type: "Manga",
        status: "Tugallangan",
        author: "Takahashi Ren",
        release_year: 2024,
        rating: 9.5,
        views: 42300,
        is_featured: false,
        genres: ["komediya", "isekai", "fantastika"],
        chapterCount: 8,
      },
    ];

    const chapterTitles = [
      "Yangi boshlanish",
      "Sirli uchrashuv",
      "Kutilmagan sinov",
      "Yashirin kuch uyg'onishi",
      "Birinchi jang",
      "Qorong'u g'or siri",
      "Raqibning tuzog'i",
      "Hal qiluvchi zarba",
      "Yangi ittifoq",
      "Afsona boshlanmoqda",
    ];

    for (let idx = 0; idx < demoSeries.length; idx++) {
      const s = demoSeries[idx];
      const { data: inserted } = await sb
        .from("series")
        .insert({
          title: s.title,
          alt_title: s.alt_title,
          slug: s.slug,
          description: s.description,
          cover_url: s.cover_url,
          type: s.type,
          status: s.status,
          author: s.author,
          release_year: s.release_year,
          rating: s.rating,
          views: s.views,
          is_featured: s.is_featured,
          updated_at: new Date(Date.now() - idx * 3 * 3600 * 1000).toISOString(),
        })
        .select("id")
        .single();

      if (!inserted) continue;
      const seriesId = Number(inserted.id);

      const sgRows = s.genres
        .map((gSlug) => genreMap.get(gSlug))
        .filter((id): id is number => Boolean(id))
        .map((genre_id) => ({ series_id: seriesId, genre_id }));
      if (sgRows.length) {
        await sb.from("series_genres").insert(sgRows);
      }

      for (let ch = 1; ch <= s.chapterCount; ch++) {
        const { data: chRow } = await sb
          .from("chapters")
          .insert({
            series_id: seriesId,
            chapter_number: ch,
            title: chapterTitles[(ch - 1) % chapterTitles.length],
            views: Math.floor(400 + Math.random() * 2500),
            created_at: new Date(
              Date.now() -
                (s.chapterCount - ch) * 18 * 3600 * 1000 -
                idx * 3600 * 1000
            ).toISOString(),
          })
          .select("id")
          .single();

        if (!chRow) continue;
        const chapterId = Number(chRow.id);
        await sb.from("chapter_pages").insert([
          { chapter_id: chapterId, page_number: 1, image_url: `/api/demo-page/${s.slug}/${ch}/1` },
          { chapter_id: chapterId, page_number: 2, image_url: `/api/demo-page/${s.slug}/${ch}/2` },
          { chapter_id: chapterId, page_number: 3, image_url: `/api/demo-page/${s.slug}/${ch}/3` },
          { chapter_id: chapterId, page_number: 4, image_url: `/api/demo-page/${s.slug}/${ch}/4` },
        ]);
      }
    }
  }

  global.__mangabookSupabaseSeeded = true;
}
