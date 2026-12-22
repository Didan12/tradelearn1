import "@fontsource-variable/schibsted-grotesk";
import "@fontsource-variable/shantell-sans";
import "./globals.css";
import type { Metadata, Viewport } from "next";
import { Footer, Header } from "@/components/shell";

export const metadata: Metadata = {
  metadataBase: new URL(process.env.SITE_URL || "http://localhost:3000"),
  title: { default: "TradeLearn: free forex education and community", template: "%s | TradeLearn" },
  description: "Free forex education, market analysis, trading resources and a global community built to help you become a more informed and disciplined trader.",
  openGraph: { siteName: "TradeLearn", type: "website" },
};
export const viewport: Viewport = { themeColor: "#0f1716", colorScheme: "dark" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-accent focus:px-4 focus:py-2 focus:text-accent-ink">Skip to content</a>
        <Header />
        <main id="main">{children}</main>
        <Footer />
      </body>
    </html>
  );
}
