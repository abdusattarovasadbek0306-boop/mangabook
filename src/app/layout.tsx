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

export const metadata: Metadata = {
  title: "MANGABOOK — O'zbek tilidagi Manhua, Manhwa va Manga platformasi",
  description:
    "MANGABOOK — sevimli manhua, manhwa va mangalarni o'zbek tilida bepul (kuniga 7 bob) yoki PRO obuna bilan cheksiz o'qing!",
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
