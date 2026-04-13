import { AuthProvider } from "@/lib/auth";
import "./globals.css";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "SocialAI — AI-Driven Social Media Platform",
  description: "Discover trending news, generate AI content, and schedule posts across all platforms.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <AuthProvider>
          {children}
        </AuthProvider>
      </body>
    </html>
  );
}
