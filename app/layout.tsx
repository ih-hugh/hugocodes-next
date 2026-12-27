import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { personalInfo } from "@/lib/resume-data";
import "./globals.css";
import "./portfolio.css";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });

const title = `${personalInfo.name} | ${personalInfo.title}`;
const description =
  "Hugo Cedano builds cryptographic software at Truist and runs BytFrontier, an independent game studio and publisher in Florida. Explore his games, apps and career.";

export const viewport: Viewport = { themeColor: "#070d19" };

export const metadata: Metadata = {
  metadataBase: new URL(personalInfo.website),
  title,
  description,
  alternates: { canonical: "/" },
  openGraph: {
    title,
    description,
    url: "/",
    type: "profile",
    firstName: "Hugo",
    lastName: "Cedano",
  },
  twitter: { card: "summary_large_image", title, description, creator: "@hugocoded" },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" data-scroll-behavior="smooth" className={`dark ${geistSans.variable} ${geistMono.variable}`}>
      <body className="font-sans antialiased">{children}</body>
    </html>
  );
}
