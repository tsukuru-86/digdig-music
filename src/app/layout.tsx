import type { Metadata } from "next";
import { Outfit } from "next/font/google";
import { Analytics } from "@vercel/analytics/next";
import Script from "next/script";
import SpotifyPlayer from "@/components/SpotifyPlayer";
import "./globals.css";

const outfit = Outfit({ subsets: ["latin"] });

export const metadata: Metadata = {
  title: "ScanPlay",
  description: "Identify artists from photos and listen to their music",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className={outfit.className}>
        {children}
        <SpotifyPlayer />
        <Analytics />
        <Script src="https://sdk.scdn.co/spotify-player.js" strategy="afterInteractive" />
      </body>
    </html>
  );
}
