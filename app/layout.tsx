import type { Metadata, Viewport } from "next";
import { Be_Vietnam_Pro } from "next/font/google";
import "./globals.css";
import { SITE_NAME, SITE_URL } from "@/lib/env";
import { GoogleTagManager, GoogleTagManagerNoScript } from "@/components/analytics/gtm";

const beVietnam = Be_Vietnam_Pro({
  variable: "--font-be-vietnam",
  subsets: ["latin", "vietnamese"],
  weight: ["400", "500", "600", "700", "800"],
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: `${SITE_NAME} – Tra cứu, so sánh và kết nối dịch vụ điện mặt trời`,
    template: `%s | ${SITE_NAME}`,
  },
  description:
    "Tra cứu thiết bị, tính toán hiệu quả đầu tư và kết nối đơn vị thi công điện mặt trời phù hợp tại Việt Nam.",
  applicationName: SITE_NAME,
  ...(process.env.NEXT_PUBLIC_GSC_VERIFICATION ? { verification: { google: process.env.NEXT_PUBLIC_GSC_VERIFICATION } } : {}),
};

export const viewport: Viewport = {
  themeColor: "#15803D",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  const gtmId = process.env.NEXT_PUBLIC_GTM_ID;
  return (
    <html lang="vi" className={`${beVietnam.variable} h-full`}>
      <body className="flex min-h-full flex-col font-sans">
        <GoogleTagManagerNoScript gtmId={gtmId} />
        {children}
        <GoogleTagManager gtmId={gtmId} />
      </body>
    </html>
  );
}
