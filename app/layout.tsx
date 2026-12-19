import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Engi - Free ICAP CA English Communication Skills Prep & AI Simulator',
  description: 'Master CA English Communication Skills with Engi. Practice structured ECS modules, writing labs, 110-minute timed mock exams, and Zero Foundation Roman Urdu lessons.',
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
    description: 'Master ICAP CA English Communication Skills with structured Roman Urdu bridges, 110-minute mock exams, writing labs, and focused ECS practice workspaces.',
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
    description: 'Master ICAP CA English Communication Skills with structured Roman Urdu bridges, 110-minute mock exams, writing labs, and focused ECS practice workspaces.',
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
    <html lang="en" className="scroll-smooth">
      <head>
        <link rel="icon" type="image/svg+xml" href="/favicon.svg" />
        <link rel="icon" href="/favicon.ico" sizes="any" />
        <link rel="apple-touch-icon" href="/apple-touch-icon.png" />
        <link rel="manifest" href="/manifest.json" />
        <meta name="theme-color" content="#167A68" />
      </head>
      <body className="bg-[#F5F6F2] text-[#172B3A] font-sans antialiased selection:bg-[#167A68] selection:text-white">
        {children}
      </body>
    </html>
  );
}
