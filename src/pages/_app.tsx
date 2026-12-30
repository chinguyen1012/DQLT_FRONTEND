import AppShell from '@/components/layout/AppShell';
import { PwaRegister } from '@/components/pwa/PwaSupport';
import { AuthProvider } from '@/contexts/AuthContext';
import { ThemeProvider } from '@/contexts/ThemeContext';
import '@/components/household/FoldSend.css';
import '@/components/household/HouseholdRelayCascade.css';
import '@/components/reactbits/AgentRelay.css';
import '@/styles/globals.css';
import type { AppProps } from 'next/app';
import Head from 'next/head';

export default function App({ Component, pageProps }: AppProps) {
  return (
    <ThemeProvider>
      <AuthProvider>
        <Head>
          <title>DQLT — Dân quân quản lý hộ dân</title>
          <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
          <meta name="theme-color" content="#0e1813" />
          <meta name="mobile-web-app-capable" content="yes" />
          <meta name="apple-mobile-web-app-capable" content="yes" />
          <meta name="apple-mobile-web-app-title" content="DQLT" />
          <link rel="manifest" href="/manifest.webmanifest" />
          <link rel="apple-touch-icon" href="/icons/apple-touch-icon.png" />
        </Head>
        <PwaRegister />
        <AppShell>
          <Component {...pageProps} />
        </AppShell>
      </AuthProvider>
    </ThemeProvider>
  );
}
