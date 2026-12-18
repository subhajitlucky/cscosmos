'use client';

import React from 'react';
import Navbar from './Navbar';
import Footer from './Footer';
import '../../styles.css';

export default function Layout({ children }) {
    return (
        <div className="htmlcosmos-shell min-h-screen bg-background text-foreground font-sans selection:bg-primary/20">
            <Navbar />

            <main className="pt-24 min-h-screen">
                <div className="max-w-7xl mx-auto px-4 sm:px-6">
                    {children}
                </div>
            </main>
            <Footer />
        </div>
    );
}
