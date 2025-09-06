import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "eduAdvise - Your Global Education Partner",
  description: "Transform your dreams into reality with our comprehensive guidance for pursuing higher education abroad.",
  icons: {
    icon: [
      { url: '/tab-logo.png', sizes: '16x16', type: 'image/png' },
      { url: '/tab-logo.png', sizes: '32x32', type: 'image/png' },
      { url: '/tab-logo.png', sizes: '96x96', type: 'image/png' },
    ],
    shortcut: '/tab-logo.png',
    apple: '/tab-logo.png',
    other: [
      {
        rel: 'icon',
        url: '/tab-logo.png',
      },
    ],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <head>
        <link rel="icon" href="/tab-logo.png" type="image/png" />
        <link rel="shortcut icon" href="/tab-logo.png" type="image/png" />
      </head>
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased`}
      >
        {children}
      </body>
    </html>
  );
}
