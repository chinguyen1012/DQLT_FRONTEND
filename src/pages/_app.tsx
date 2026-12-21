import AppShell from '@/components/layout/AppShell';
import { AuthProvider } from '@/contexts/AuthContext';
import { ThemeProvider } from '@/contexts/ThemeContext';
import '@/styles/globals.css';
import type { AppProps } from 'next/app';
import Head from 'next/head';

export default function App({ Component, pageProps }: AppProps) {
  return (
    <ThemeProvider>
      <AuthProvider>
        <Head>
          <title>DQLT — Dân quân quản lý hộ dân</title>
          <meta name="viewport" content="width=device-width, initial-scale=1" />
          <meta name="theme-color" content="#0e1813" />
        </Head>
        <AppShell>
          <Component {...pageProps} />
        </AppShell>
      </AuthProvider>
    </ThemeProvider>
  );
}
