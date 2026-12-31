import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "NextGen ECE — Platform Admin Console",
  description: "Global Super Admin Control Plane for NextGen Commerce Ecosystem",
  icons: {
    icon: "/app-logo.png",
    apple: "/app-logo.png",
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen antialiased">{children}</body>
    </html>
  );
}
