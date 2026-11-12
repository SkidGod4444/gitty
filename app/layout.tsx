import { ClerkProvider } from "@clerk/nextjs";
import { shadcn } from "@clerk/ui/themes";
import type { Metadata } from "next";
import { Fraunces, Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { ThemeProvider } from "@/components/custom/theme.provider";
import { Analytics } from "@vercel/analytics/next";

// Type system, modelled on autosend.com: a soft old-style serif for display,
// Geist for body, Geist Mono for nav, buttons and labels.
// Fraunces is the open-licensed stand-in for their commercial Cooper Light.
const fontDisplay = Fraunces({
  subsets: ["latin"],
  style: ["normal", "italic"],
  axes: ["SOFT", "opsz"],
  variable: "--font-fraunces",
  display: "swap",
});

// Geist is a variable font: no fixed weight, so font-medium/bold are real.
const fontGeist = Geist({
  subsets: ["latin"],
  variable: "--font-geist",
  display: "swap",
});

const fontMono = Geist_Mono({
  subsets: ["latin"],
  variable: "--font-geist-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "Gitty - Share Private Repos, Securely & Effortlessly",
    template: "%s | Gitty",
  },
  description:
    "Give access to your private repositories—no need to make them public. With Gitty, you control who can view your code. Share securely with collaborators, recruiters, or friends and never compromise on privacy.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${fontGeist.variable} ${fontMono.variable} ${fontDisplay.variable}`}
      suppressHydrationWarning
    >
      <body className="bg-stone-50 antialiased" suppressHydrationWarning>
        <ClerkProvider
          appearance={{ theme: shadcn, cssLayerName: "clerk" }}
          localization={{
            signIn: {
              start: { titleCombined: "Sign in or create an account" },
            },
          }}
        >
          <ThemeProvider
            attribute="class"
            defaultTheme="light"
            forcedTheme="light"
            disableTransitionOnChange
          >
            {children}
          </ThemeProvider>
          <Analytics mode="production" />
        </ClerkProvider>
      </body>
    </html>
  );
}
