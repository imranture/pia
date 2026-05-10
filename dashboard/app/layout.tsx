import type { Metadata } from "next";
import { DM_Sans } from "next/font/google";
import "./globals.css";

const dmSans = DM_Sans({
  subsets: ["latin"],
  variable: "--font-dm-sans",
  weight: ["300", "400", "500", "600", "700"],
});

export const metadata: Metadata = {
  title: "PIA — Price Intelligence",
  description: "Turkish fashion price tracker: Koton, DeFacto, LC Waikiki",
  openGraph: {
    title: "PIA — Price Intelligence",
    description: "Real-time price tracking across Turkish fashion retail",
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="tr">
      <body className={`${dmSans.variable} font-display bg-bg text-slate-900 antialiased`}>
        {children}
      </body>
    </html>
  );
}
