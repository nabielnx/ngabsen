import type { Metadata, Viewport } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import { Toaster } from "@/components/ui/sonner";
import { DaftarServiceWorker } from "@/components/daftar-sw";
import "./globals.css";

// Plus Jakarta Sans: huruf rancangan Indonesia, angka tegas untuk jam besar.
const jakarta = Plus_Jakarta_Sans({
  variable: "--font-jakarta",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
});

const NAMA_APP = process.env.NEXT_PUBLIC_NAMA_APP || "Absensi Toko";

export const metadata: Metadata = {
  title: NAMA_APP,
  description: "Aplikasi absensi karyawan toko",
  applicationName: NAMA_APP,
  appleWebApp: { capable: true, title: NAMA_APP, statusBarStyle: "default" },
  formatDetection: { telephone: false },
  icons: { apple: "/icons/apple-touch-icon.png" },
};

export const viewport: Viewport = {
  themeColor: "#171717",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="id" suppressHydrationWarning className={`${jakarta.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col" suppressHydrationWarning>
        {children}
        <Toaster theme="light" position="top-center" richColors />
        <DaftarServiceWorker />
      </body>
    </html>
  );
}
