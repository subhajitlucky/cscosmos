import type { ReactNode } from 'react';
import { Sora } from 'next/font/google';

const display = Sora({
  subsets: ['latin'],
  weight: ['600', '700', '800'],
  variable: '--arch-font-display',
  display: 'swap',
});

export default function ComputerArchitectureLayout({ children }: { children: ReactNode }) {
  return <div className={display.variable}>{children}</div>;
}
