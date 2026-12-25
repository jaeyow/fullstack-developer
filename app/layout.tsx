import { Analytics } from "@vercel/analytics/next";
import type { Metadata, Viewport } from "next";
import { Familjen_Grotesk, Inter } from "next/font/google";
import Link from "next/link";
import { nav, site, social } from "@/lib/site";
import "./globals.css";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });
const familjen = Familjen_Grotesk({ subsets: ["latin"], variable: "--font-familjen" });

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: { default: site.name, template: `%s | ${site.name}` },
  description: site.description,
  // The preview a shared link gets when the page does not bring its own, such
  // as an article's cover.
  openGraph: {
    siteName: site.name,
    type: "website",
    images: [{ url: "/images/og-default.png", width: 1200, height: 630, alt: site.name }],
  },
  twitter: { card: "summary_large_image" },
};

export const viewport: Viewport = { themeColor: "#062a27" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${inter.variable} ${familjen.variable}`}>
      <body className="flex min-h-svh flex-col">
        <a href="#main" className="skip-link">
          Skip to content
        </a>
        {/* The feed, the way feed readers and the old site advertised it. React
            lifts this into the head, on every page. */}
        <link rel="alternate" type="application/rss+xml" href="/feed.xml" />
        <header className="deep relative z-2">
          <div className="wrap flex flex-wrap items-center gap-x-6.5 gap-y-1 py-4 font-medium">
            <Link href="/" className="mr-auto py-2 font-head text-lg font-semibold">
              {site.name}
            </Link>
            <nav aria-label="Main" className="flex flex-wrap gap-x-6.5">
              {nav.map(({ label, href }) => (
                <Link key={href} href={href} className="py-2 hover:text-link">
                  {label}
                </Link>
              ))}
            </nav>
          </div>
        </header>
        <main id="main" className="grow">
          {children}
        </main>
        <footer className="deep relative z-2">
          <div className="wrap flex flex-wrap gap-x-7 gap-y-1 py-8 text-[15px] text-soft">
            <span className="mr-auto py-2">J.O. Reyes, Sydney</span>
            {social.map(({ label, href }) => (
              <a key={href} href={href} rel="me noopener" className="py-2 hover:text-link">
                {label}
              </a>
            ))}
            <a href="/feed.xml" className="py-2 hover:text-link">
              RSS
            </a>
          </div>
        </footer>
        <Analytics />
      </body>
    </html>
  );
}
