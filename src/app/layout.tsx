import type { Metadata, Viewport } from 'next';
import { Archivo, JetBrains_Mono } from 'next/font/google';
import './globals.css';

const archivo = Archivo({
  subsets: ['latin'],
  weight: ['500', '600', '700', '800'],
  variable: '--font-archivo',
  display: 'swap',
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  variable: '--font-jetbrains',
  display: 'swap',
});

export const viewport: Viewport = {
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#F4F3EE' },
    { media: '(prefers-color-scheme: dark)', color: '#111317' },
  ],
};

export const metadata: Metadata = {
  title: 'MindWeave — Visual Knowledge Mapping & Spatial Learning Studio',
  description:
    'Weave research PDFs, YouTube lectures, and notes into source-grounded spatial knowledge maps with curved inquiry routes, staged AI proposals, and active recall.',
  openGraph: {
    title: 'MindWeave — Visual Knowledge Mapping & Spatial Learning Studio',
    description:
      'Weave research PDFs, YouTube lectures, and notes into source-grounded spatial knowledge maps with curved inquiry routes, staged AI proposals, and active recall.',
    type: 'website',
    siteName: 'MindWeave',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'MindWeave — Visual Knowledge Mapping & Spatial Learning Studio',
    description:
      'Weave research PDFs, YouTube lectures, and notes into source-grounded spatial knowledge maps with curved inquiry routes, staged AI proposals, and active recall.',
  },
};

const themeInitScript = `
(function() {
  try {
    var saved = localStorage.getItem('mindweave_theme_v1');
    if (saved === 'dark') {
      document.documentElement.classList.add('dark');
    } else if (saved === 'light') {
      document.documentElement.classList.remove('dark');
    } else if (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) {
      document.documentElement.classList.add('dark');
    }
  } catch (e) {}
})();
`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${archivo.variable} ${jetbrainsMono.variable}`}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body className="antialiased min-h-screen">
        <a href="#main-workspace" className="mw-skip-link">
          Skip to workspace
        </a>
        {children}
      </body>
    </html>
  );
}
