import type { Metadata } from "next";
import { Mountains_of_Christmas } from "next/font/google";
import "./globals.css";

// Festive font for Santa's speech bubble. next/font self-hosts it at build time,
// so the app still works with no internet at the venue.
const santaFont = Mountains_of_Christmas({
  subsets: ["latin"],
  weight: ["400", "700"],
  variable: "--santa",
  display: "swap",
  adjustFontFallback: false,
});

export const metadata: Metadata = {
  title: "Christmas Lucky Draw",
  description: "Interactive Christmas lucky draw for the event screen",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={santaFont.variable}>
      <body>{children}</body>
    </html>
  );
}
