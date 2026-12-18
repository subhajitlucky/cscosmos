'use client';

import { type ReactNode } from 'react';
import Navbar from './Navbar';
import Footer from './Footer';
import '../../styles.css';

type RootLayoutProps = {
  children: ReactNode;
};

const RootLayout = ({ children }: RootLayoutProps) => {
  return (
    <div className="csscosmos-shell relative min-h-screen bg-background text-foreground transition-colors duration-300">
      <div className="relative z-10 flex min-h-screen flex-col">
        <Navbar />
        <main className="flex-1">
          <div className="mx-auto w-full max-w-7xl px-4 pb-14 pt-8 sm:px-6 lg:px-8">{children}</div>
        </main>
        <Footer />
      </div>
    </div>
  );
};

export default RootLayout;
