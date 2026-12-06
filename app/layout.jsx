import "./globals.css";

export const metadata = {
  title: "WE3 Supply Chain Solutions — 3PL Warehouse Management System",
  description: "Enterprise multi-client, multi-warehouse 3PL WMS prototype for WE3 Supply Chain Solutions.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500;600&display=swap"
          rel="stylesheet"
        />
        <link
          href="https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:wght,FILL@100..700,0..1&display=block"
          rel="stylesheet"
        />
      </head>
      <body suppressHydrationWarning className="bg-app-bg text-on-surface font-body antialiased">{children}</body>
    </html>
  );
}
