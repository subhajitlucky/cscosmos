import type { ReactNode } from 'react';
import { Archivo } from 'next/font/google';

const display = Archivo({
  subsets: ['latin'],
  weight: ['600', '700', '800'],
  variable: '--mem-font-display',
  display: 'swap',
});

export default function MemoryAllocatorsLayout({ children }: { children: ReactNode }) {
  return <div className={display.variable}>{children}</div>;
}
