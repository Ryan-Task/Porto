import type { Metadata } from "next";
import { Poppins } from "next/font/google";
import "./globals.css";
import Navbar from "../components/Navbar";
import Footer from "../components/Footer";

const poppins = Poppins({
  variable: "--font-poppins",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

const siteUrl =
  process.env.NEXT_PUBLIC_SITE_URL ??
  (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : undefined);

export const metadata: Metadata = {
  metadataBase: siteUrl ? new URL(siteUrl) : undefined,
  alternates: siteUrl ? { canonical: "/" } : undefined,
  title: {
    default: "Aryanto Tri Nashrullah | Telecommunications Engineering & Web",
    template: "%s | Aryanto Tri Nashrullah",
  },
  description:
    "Portfolio of Aryanto Tri Nashrullah (Ryan), a Telecommunications Engineering student at PENS and web developer interested in networking, cloud computing, and digital systems.",
  applicationName: "Aryanto Tri Nashrullah Portfolio",
  keywords: [
    "Aryanto Tri Nashrullah",
    "Ryan",
    "PENS",
    "Telecommunications Engineering",
    "web developer",
    "backend developer",
    "networking",
    "cloud computing",
    "server management",
    "portfolio",
  ],
  authors: [{ name: "Aryanto Tri Nashrullah" }],
  creator: "Aryanto Tri Nashrullah",
  openGraph: {
    type: "website",
    siteName: "Aryanto Tri Nashrullah Portfolio",
    locale: "en_US",
    title: "Aryanto Tri Nashrullah | Telecommunications Engineering & Web",
    description:
      "Telecommunications Engineering student at PENS and web developer focused on networking, cloud computing, and digital systems.",
    images: siteUrl
      ? [{ url: "/profile.jpg", alt: "Aryanto Tri Nashrullah" }]
      : undefined,
  },
  twitter: {
    card: siteUrl ? "summary_large_image" : "summary",
    title: "Aryanto Tri Nashrullah | Telecommunications Engineering & Web",
    description:
      "Telecommunications Engineering student at PENS and web developer focused on networking, cloud computing, and digital systems.",
    images: siteUrl ? ["/profile.jpg"] : undefined,
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
      "max-video-preview": -1,
    },
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="overflow-x-hidden">
      <body
        className={`${poppins.variable} antialiased overflow-x-hidden`}
      >
        {/* Navbar (client) */}
        <div className="site-shell w-full max-w-[100vw]">
          <Navbar />
          {children}
          <Footer />
          <script
            type="application/ld+json"
            dangerouslySetInnerHTML={{
              __html: JSON.stringify({
                "@context": "https://schema.org",
                "@type": "Person",
                name: "Aryanto Tri Nashrullah",
                alternateName: "Ryan",
                jobTitle: "Telecommunications Engineering Student at PENS",
                url: siteUrl,
                image: siteUrl
                  ? new URL("/profile.jpg", siteUrl).toString()
                  : undefined,
                sameAs: [
                  "https://github.com/Ryan-Task",
                  "https://www.linkedin.com/in/aryanto-tri-nashrullah-a588a2415",
                  "https://www.instagram.com/bluw.yan/",
                ],
              }).replace(/</g, "\\u003c"),
            }}
          />
        </div>
      </body>
    </html>
  );
}
