import type { Metadata, Viewport } from "next";
import { DM_Sans, Epilogue, IBM_Plex_Mono, Instrument_Serif } from "next/font/google";
import { SITE, siteUrl } from "@/features/shell/site";
import { introInitScript, langInitScript, themeInitScript } from "@/features/shell/head-scripts";
import { Preloader } from "@/features/landing/preloader";
import { Toaster } from "@/ui/toaster";
import { OfflineNotice } from "@/features/shell/offline-notice";
import "./globals.css";

// Reading text.
const dmSans = DM_Sans({ variable: "--font-dm-sans", subsets: ["latin"] });
// Giant headlines.
const epilogue = Epilogue({ variable: "--font-epilogue", subsets: ["latin"], weight: ["700", "800", "900"] });
// Italic accent words inside headlines.
const instrumentSerif = Instrument_Serif({ variable: "--font-instrument-serif", subsets: ["latin"], weight: "400", style: "italic" });
// Tickers, small labels, numbers.
const plexMono = IBM_Plex_Mono({ variable: "--font-plex-mono", subsets: ["latin"], weight: ["400", "500", "600"] });

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl()),
  title: { default: `${SITE.name} — ${SITE.tagline}`, template: `%s · ${SITE.name}` },
  description: SITE.description,
  applicationName: SITE.name,
  openGraph: { type: "website", siteName: SITE.name, title: `${SITE.name} — ${SITE.tagline}`, description: SITE.description },
  twitter: { card: "summary_large_image", title: `${SITE.name} — ${SITE.tagline}`, description: SITE.description },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f2ede7" },
    { media: "(prefers-color-scheme: dark)", color: "#0e0d0c" },
  ],
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${dmSans.variable} ${epilogue.variable} ${instrumentSerif.variable} ${plexMono.variable} h-full`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
        <script dangerouslySetInnerHTML={{ __html: introInitScript }} />
        <script dangerouslySetInnerHTML={{ __html: langInitScript }} />
      </head>
      <body className="min-h-full">
        <Preloader />
        {children}
        <div className="grain" aria-hidden="true" />
        <Toaster />
        <OfflineNotice />
      </body>
    </html>
  );
}
