import type { Metadata } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";
import { AuthProvider } from "@/components/AuthProvider";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { getAllGenres } from "@/lib/queries";

const font = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
});

const SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL || "https://mangabook-eight.vercel.app";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "MANGABOOK — O'zbek tilidagi Manhua, Manhwa va Manga platformasi",
    template: "%s | MANGABOOK",
  },
  description:
    "MANGABOOK — sevimli manhua, manhwa va mangalarni o'zbek tilida onlayn o'qing! Kuniga 7 ta bepul bob yoki PRO obuna bilan cheksiz mutolaa.",
  keywords: [
    "mangabook",
    "manhua uzbek",
    "manhwa uzbek tilida",
    "manga uzbekcha o'qish",
    "webtoon uz",
    "manhua o'zbek tilida",
    "mangabox",
  ],
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
    },
  },
  openGraph: {
    type: "website",
    locale: "uz_UZ",
    url: SITE_URL,
    siteName: "MANGABOOK",
    title: "MANGABOOK — O'zbek tilidagi Manhua, Manhwa va Manga platformasi",
    description:
      "Sevimli manhua va manhwalarni o'zbek tilida onlayn o'qing. Bepul kuniga 7 bob, PRO obuna bilan cheksiz!",
    images: [{ url: "/logo.jpg", width: 800, height: 800, alt: "MANGABOOK" }],
  },
  verification: {
    google: "FK-9MXoIBZTaBiSvBYL3L9VVo5dAYaSVpia_cOIQq6I",
  },
  icons: {
    icon: "/logo.jpg",
  },
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const genres = await getAllGenres();

  return (
    <html lang="uz" className="dark">
      <body
        className={`${font.className} bg-[#0b0f19] text-slate-100 antialiased flex flex-col min-h-screen`}
      >
        <AuthProvider>
          <Navbar genres={genres} />
          <main className="flex-1">{children}</main>
          <Footer />
        </AuthProvider>
      </body>
    </html>
  );
}
