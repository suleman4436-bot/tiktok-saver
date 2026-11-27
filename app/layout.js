import "./globals.css";

export const metadata = {
  title: "TikSave — TikTok Video Downloader (No Watermark)",
  description: "TikTok videos bina watermark ke download karein. Video, MP3 aur photos.",
  manifest: "/manifest.json",
  applicationName: "TikSave",
  appleWebApp: { capable: true, title: "TikSave", statusBarStyle: "black-translucent" },
  icons: {
    icon: [
      { url: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: "/icon-192.png",
  },
};

export const viewport = {
  themeColor: "#0f0f14",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }) {
  return (
    <html lang="ur-Latn">
      <body>{children}</body>
    </html>
  );
}
