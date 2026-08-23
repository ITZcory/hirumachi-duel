import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  metadataBase: new URL('https://hirumachi-duel.pages.dev'),
  title: '昼街对决｜日漫风双人格斗游戏',
  description: '在日本白昼街道上操控悠真，与聪明的格斗家凛展开一场无血街机对决。',
  applicationName: '昼街对决',
  openGraph: {
    title: '昼街对决',
    description: '白昼街角，一决胜负。操控悠真迎战 AI 格斗家凛。',
    type: 'website',
    locale: 'zh_CN',
    images: [{ url: '/og.png', width: 1672, height: 941, alt: '昼街对决游戏主视觉' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: '昼街对决',
    description: '白昼街角，一决胜负。',
    images: ['/og.png'],
  },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="zh-CN">
      <body>{children}</body>
    </html>
  );
}
