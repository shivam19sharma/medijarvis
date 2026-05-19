import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import './globals.css';
import Nav from '@/components/nav';
import ParticleCanvas from '@/components/particle-canvas';

const inter = Inter({ subsets: ['latin'] });

export const metadata: Metadata = {
  title: 'MediJarvis — Clinical AI System',
  description: 'AI-powered healthcare diagnostic assistant',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="dark">
      <body className={`${inter.className} bg-slate-950 text-slate-50 antialiased min-h-screen`}>
        <ParticleCanvas />
        <Nav />
        <main className="pt-16 min-h-screen relative z-10">{children}</main>
      </body>
    </html>
  );
}
