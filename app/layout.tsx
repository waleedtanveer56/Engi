import type { Metadata } from 'next';
import { Outfit, Inter } from 'next/font/google';
import './globals.css';

const outfit = Outfit({
  subsets: ['latin'],
  display: 'swap',
  variable: '--font-outfit',
});

const inter = Inter({
  subsets: ['latin'],
  display: 'swap',
  variable: '--font-inter',
});

export const metadata: Metadata = {
  title: 'Engi - Free ICAP CA English Communication Skills Prep & AI Simulator',
  description: 'Master CA English Communication Skills with Engi. Practice dynamic AI MCQs, writing labs, interactive ECS practice workspaces, and 110-minute mock tests built for zero-level students.',
  keywords: [
    'ICAP',
    'CA Pakistan',
    'ICAP ECS',
    'Business English',
    'Audit Communication',
    'Zero Foundation Roman Urdu',
    'CA Exam Simulator',
  ],
  authors: [{ name: 'Waleed Tanveer' }],
  creator: 'Waleed Tanveer',
  manifest: '/manifest.json',
  openGraph: {
    title: 'Engi - Master ICAP CA English Communication Skills',
    description: 'Master ICAP CA English Communication Skills with interactive Roman Urdu bridges, full 110-minute exam simulations, AI writing labs, and focused ECS practice workspaces.',
    images: [
      {
        url: '/banner-image.png',
        width: 1200,
        height: 630,
        alt: 'Engi ICAP CA English Ecosystem',
      },
    ],
    type: 'website',
    locale: 'en_US',
    siteName: 'Engi',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Engi - Master ICAP CA English Communication Skills',
    description: 'Master ICAP CA English Communication Skills with interactive Roman Urdu bridges, full 110-minute exam simulations, AI writing labs, and focused ECS practice workspaces.',
    images: ['/banner-image.png'],
  },
  icons: {
    icon: [
      { url: '/favicon.svg', type: 'image/svg+xml' },
      { url: '/favicon.ico', sizes: 'any' },
    ],
    apple: '/apple-touch-icon.png',
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`scroll-smooth ${outfit.variable} ${inter.variable}`} suppressHydrationWarning>
      <head>
        <link rel="icon" type="image/svg+xml" href="/favicon.svg" />
        <link rel="icon" href="/favicon.ico" sizes="any" />
        <link rel="apple-touch-icon" href="/apple-touch-icon.png" />
        <link rel="manifest" href="/manifest.json" />
        <script
          dangerouslySetInnerHTML={{
            __html: `
              (function() {
                try {
                  var saved = localStorage.getItem('engi_theme');
                  if (saved === 'dark') {
                    document.documentElement.classList.add('dark');
                  } else {
                    document.documentElement.classList.remove('dark');
                  }
                } catch (e) {}
              })();
            `,
          }}
        />
      </head>
      <body className="bg-slate-50 dark:bg-[#090d16] text-slate-900 dark:text-slate-100 font-sans antialiased selection:bg-indigo-500 selection:text-white transition-colors duration-300">
        {children}
      </body>
    </html>
  );
}

