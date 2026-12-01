import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "DJ NOVA — ամրագրում",
  description: "DJ NOVA — հարսանիքներ, ծնունդներ, կորպորատիվներ և ակումբային երեկոներ։ Ընտրիր օրը, սրահը և փաթեթը, տես գինը և ամրագրիր առցանց։",
  openGraph: { title: "DJ NOVA — ամրագրում", description: "Ամրագրիր DJ-ին առցանց՝ ազատ օրեր, գին, պլեյլիստ։", type: "website" },
};
export const viewport: Viewport = { themeColor: "#170b10", width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="hy">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        {/* eslint-disable-next-line @next/next/no-page-custom-font */}
        <link href="https://fonts.googleapis.com/css2?family=Unbounded:wght@600;800&family=Noto+Sans+Armenian:wght@400;600;800&display=swap" rel="stylesheet" />
        <link rel="icon" href="data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'><circle cx='16' cy='16' r='15' fill='%23170b10'/><circle cx='16' cy='16' r='7' fill='%23ff5a4e'/><circle cx='16' cy='16' r='2' fill='%23ffe3b8'/></svg>" />
      </head>
      <body>{children}</body>
    </html>
  );
}
