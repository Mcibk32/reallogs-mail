import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Mail Sending",
  description: "Mail Sending",
  applicationName: "Mail Sending",
  openGraph: {
    title: "Mail Sending",
    description: "Mail Sending",
    type: "website",
  },
  twitter: {
    card: "summary",
    title: "Mail Sending",
    description: "Mail Sending",
  },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>;
}
