import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import { Toaster } from 'sonner';
import { ThemeProvider } from '@/components/ThemeProvider';
import { Navbar } from '@/components/Navbar';
import './globals.css';

const inter = Inter({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-inter',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'Suivi Patient — Remote Dental Follow-Up',
  description:
    'Cloud-powered remote dental follow-up platform with guided mobile capture, pain tracking, and side-by-side clinical comparison.',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className={inter.variable} suppressHydrationWarning>
      <body className="min-h-screen bg-background font-sans text-foreground antialiased">
        <ThemeProvider>
          <div className="flex min-h-screen flex-col">
            <Navbar />
            <main className="flex-1">{children}</main>
          </div>
          <Toaster
            position="bottom-right"
            richColors
            toastOptions={{
              className: 'rounded-xl border border-border shadow-elevated',
            }}
          />
        </ThemeProvider>
      </body>
    </html>
  );
}
