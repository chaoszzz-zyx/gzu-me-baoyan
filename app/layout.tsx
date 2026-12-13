import type { Metadata } from 'next';
import { SiteFeedback } from '@/components/motion';
import { withBasePath } from '@/lib/paths';
import './styles.css';

export const metadata: Metadata = {
  title: { default: '贵大机械 · 保研经验站', template: '%s | 贵大机械' },
  description: '贵大机械学子自发搭建的民间保研经验分享站（非官方）。',
  icons: { icon: withBasePath('/images/site-mark.svg') },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return <html lang="zh-CN"><body>{children}<SiteFeedback /></body></html>;
}
