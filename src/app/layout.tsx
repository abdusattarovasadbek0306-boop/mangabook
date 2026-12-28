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
  process.env.NEXT_PUBLIC_SITE_URL || "https://www.mangachi.uz";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  alternates: {
    canonical: "/",
  },
  title: {
    default:
      "MANGACHI (MANGABOOK) — O'zbek tilidagi Mangalar, Manhualar va Manhwalar",
    template: "%s | MANGACHI",
  },
  description:
    "Mangachi.uz — eng sara mangalar, manhualar va manhwalarni o'zbek tilida onlayn o'qing! Kuniga 7 ta bepul bob yoki PRO obuna bilan cheksiz mutolaa.",
  keywords: [
    "mangachi",
    "mangachi.uz",
    "mangalar",
    "o'zbekcha mangalar",
    "mangalar o'zbek tilida",
    "manhualar",
    "manhua uzbek",
    "manhwa uzbek tilida",
    "manga uzbekcha o'qish",
    "webtoon uz",
    "manhua o'zbek tilida",
    "mangabook",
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
    siteName: "MANGACHI",
    title:
      "MANGACHI — O'zbek tilidagi Mangalar, Manhualar va Manhwalar platformasi",
    description:
      "Sevimli mangalar, manhualar va manhwalarni o'zbek tilida onlayn o'qing. Bepul kuniga 7 bob, PRO obuna bilan cheksiz!",
    images: [{ url: "/logo.jpg", width: 800, height: 800, alt: "MANGACHI" }],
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

  const websiteJsonLd = {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: "MANGACHI",
    alternateName: ["Mangachi.uz", "MANGABOOK"],
    url: SITE_URL,
    inLanguage: "uz",
    potentialAction: {
      "@type": "SearchAction",
      target: `${SITE_URL}/catalog?q={search_term_string}`,
      "query-input": "required name=search_term_string",
    },
  };

  return (
    <html lang="uz" className="dark">
      <body
        className={`${font.className} bg-[#0b0f19] text-slate-100 antialiased flex flex-col min-h-screen`}
      >
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(websiteJsonLd) }}
        />
        <AuthProvider>
          <Navbar genres={genres} />
          <main className="flex-1">{children}</main>
          <Footer />
        </AuthProvider>
      </body>
    </html>
  );
}
