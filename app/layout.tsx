import type { Metadata } from "next";
import "./globals.css";
export const metadata: Metadata = { title: "RealLogs Mail", description: "A simple sending dashboard powered by ZeptoMail." };
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>;
}