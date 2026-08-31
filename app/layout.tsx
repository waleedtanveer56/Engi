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
  description: 'Master CA English Communication Skills with Engi. Practice dynamic AI MCQs, writing labs, listening audio hubs, and mock tests built for zero-level students.',
  keywords: [
    'ICAP',
    'CA Pakistan',
    'PRC 1 English',
    'Business English',
    'Audit Communication',
    'Zero Foundation Roman Urdu',
    'CA Exam Simulator',
  ],
  authors: [{ name: 'Waleed Tanveer' }],
  creator: 'Waleed Tanveer',
  openGraph: {
    title: 'Engi - Master ICAP CA English Communication Skills',
    description: 'Master ICAP CA English Communication Skills with interactive Roman Urdu bridges, full 1h 50m exam simulations, AI writing labs, and audio listening hubs.',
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
    description: 'Master ICAP CA English Communication Skills with interactive Roman Urdu bridges, full 1h 50m exam simulations, AI writing labs, and audio listening hubs.',
    images: ['/banner-image.png'],
  },
  icons: {
    icon: '/favicon.svg',
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`scroll-smooth ${outfit.variable} ${inter.variable}`} suppressHydrationWarning>
      <head>
        <link rel="icon" type="image/svg+xml" href="/favicon.svg" />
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

