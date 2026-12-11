import type { ReactNode } from 'react';
import { Chakra_Petch } from 'next/font/google';

const display = Chakra_Petch({
  subsets: ['latin'],
  weight: ['500', '600', '700'],
  variable: '--dl-font-display',
  display: 'swap',
});

export default function DigitalLogicLayout({ children }: { children: ReactNode }) {
  return <div className={display.variable}>{children}</div>;
}
