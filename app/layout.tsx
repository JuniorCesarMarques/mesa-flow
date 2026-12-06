import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { Toaster } from "react-hot-toast";
import Header from "@/components/platform/Header";
import { ConfigProvider } from "antd";
import CartProvider from "@/contexts/CartContext";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: {
    default: "MesaWay",
    template: "%s | MesaWay",
  },
  description: "Encontre produtos e lojas no MesaWay.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <ConfigProvider
          theme={{
            token: {
              colorPrimary: "#F97316",
            },
          }}
        >
          <Header />
            <div className="pt-20">{children}</div>
          <Toaster />
        </ConfigProvider>
      </body>
    </html>
  );
}
