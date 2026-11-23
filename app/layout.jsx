"use client";

import { FilterProvider } from "@/client/shared/state/FilterContext";
import "./globals.css";
import PageTransition from "@/client/shared/components/PageTransition";
import MusicPlayer from "@/client/shared/components/MusicPlayer";
import { ThemeProvider } from "@/client/shared/state/theme";

export default function Layout({ children }) {
    return (
        <html lang="en">
            <body>
                <FilterProvider>
                    <ThemeProvider>
                        <PageTransition>{children}</PageTransition>
                        <MusicPlayer />
                    </ThemeProvider>
                </FilterProvider>
            </body>
        </html>
    );
}