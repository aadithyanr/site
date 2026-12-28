import { Analytics } from "@vercel/analytics/react";
import type { Metadata } from "next";
import "@fontsource-variable/inter";
import "./globals.css";
import ContentWrapper from "@/components/ContentWrapper";
import PageSweep from "@/components/PageSweep";
import BackButton from "@/components/BackButton";

export const metadata: Metadata = {
  metadataBase: new URL("https://site-eta-lime-98.vercel.app"),
  title: "aadithyan rajesh",
  description: "founding engg at context.dev, making the web usable by ai.",
  icons: {
    icon: "/favicon_aadi.png",
    shortcut: "/favicon_aadi.png",
    apple: "/favicon_aadi.png",
  },
  openGraph: {
    title: "aadithyan rajesh",
    description: "founding engg at context.dev, making the web usable by ai.",
    images: ["/opengraph-image.png"],
  },
  twitter: {
    card: "summary_large_image",
    title: "aadithyan rajesh",
    description: "founding engg at context.dev, making the web usable by ai.",
    images: ["/opengraph-image.png"],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>
        <main className="firefox-scrollbar-fix min-h-screen">
          <PageSweep>
            <ContentWrapper>
              <BackButton />
              {children}
            </ContentWrapper>
          </PageSweep>
        </main>
        <Analytics />
      </body>
    </html>
  );
}
