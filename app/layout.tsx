import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "BlindSpot — Repair estimate decision support",
  description: "Surface likely hidden collision damage before a supplement slows the repair.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>;
}
