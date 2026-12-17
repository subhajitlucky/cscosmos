import type { Metadata, Viewport } from 'next';
import { Analytics } from '@vercel/analytics/react';
import { ThemeProvider } from '@/context/ThemeContext';
import { LayoutWrapper } from '@/components/LayoutWrapper';
import { EmbedFlag } from '@/components/EmbedFlag';
import { PwaRegister } from '@/components/PwaRegister';
import { siteConfig } from '@/config/site';
import '@/fonts.css';
import '@/index.css';

export const metadata: Metadata = {
  metadataBase: new URL(siteConfig.url),
  title: 'CSCosmos - Computer Science Learning Hub',
  description: 'Curated hub of interactive computer science visualizers and learning modules across Full Stack, DSA, Web3, Cybersecurity, AI, DevOps, and Core CS.',
  applicationName: 'CSCosmos',
  manifest: '/manifest.webmanifest',
  appleWebApp: {
    capable: true,
    title: 'CSCosmos',
    statusBarStyle: 'black-translucent',
  },
  icons: {
    icon: [
      { url: '/icons/192.png', sizes: '192x192', type: 'image/png' },
      { url: '/icons/512.png', sizes: '512x512', type: 'image/png' },
    ],
    shortcut: '/icons/192.png',
    apple: [{ url: '/icons/apple-touch-icon.png', sizes: '180x180', type: 'image/png' }],
  },
};

export const viewport: Viewport = {
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#f7f6ef' },
    { media: '(prefers-color-scheme: dark)', color: '#0d1512' },
  ],
};

// Runs before first paint so the stored theme is applied without a flash.
// Keep in sync with src/context/ThemeContext.tsx.
const THEME_INIT_SCRIPT = `(function(){try{var k='cscosmos-ui-theme';var t=localStorage.getItem(k);if(t!=='light'&&t!=='dark'&&t!=='system'){t='light';}if(t==='system'){t=window.matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light';}var d=document.documentElement;d.classList.remove('light','dark');d.classList.add(t);d.setAttribute('data-theme',t);d.setAttribute('data-mode',t);}catch(e){}})();`;

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className="min-h-screen flex flex-col bg-background text-foreground antialiased">
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
        <EmbedFlag />
        <PwaRegister />
        <ThemeProvider defaultTheme="light" storageKey="cscosmos-ui-theme">
          <LayoutWrapper>{children}</LayoutWrapper>
        </ThemeProvider>
        <Analytics />
      </body>
    </html>
  );
}
