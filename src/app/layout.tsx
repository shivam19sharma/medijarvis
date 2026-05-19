import type { Metadata } from 'next';
import { Inter, JetBrains_Mono } from 'next/font/google';
import './globals.css';
import { Navigation } from '@/components/Navigation';
import { Toaster } from '@/components/ui/sonner';
import { TooltipProvider } from '@/components/ui/tooltip';

const inter = Inter({ subsets: ['latin'], variable: '--font-inter' });
const jetbrainsMono = JetBrains_Mono({ subsets: ['latin'], variable: '--font-mono' });

export const metadata: Metadata = {
  title: 'MediJarvis — AI-Powered Clinical Intelligence',
  description: 'AI-powered healthcare diagnostic assistant for emergency and clinical use. Real-time vitals, AI diagnostics, and patient companion powered by Gemini.',
  keywords: ['healthcare AI', 'clinical intelligence', 'medical diagnostics', 'AI assistant'],
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`dark ${inter.variable} ${jetbrainsMono.variable}`}>
      <body className="min-h-screen bg-[#09090b] text-slate-50 antialiased font-sans">
        <TooltipProvider>
          <Navigation />
          <main className="relative z-10">{children}</main>
          <Toaster
            theme="dark"
            position="bottom-right"
            toastOptions={{
              classNames: {
                toast: 'bg-slate-900 border border-slate-700 text-slate-100 font-mono text-xs',
                description: 'text-slate-400',
                actionButton: 'bg-sky-500 text-white',
              },
            }}
          />
        </TooltipProvider>
      </body>
    </html>
  );
}
