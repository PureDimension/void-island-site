"use client";

import { FilterProvider } from "@/client/shared/state/FilterContext";
import "./globals.css";
import PageTransition from "@/client/shared/components/PageTransition";
import MusicPlayer from "@/client/shared/components/MusicPlayer";
import { SiteMusicProvider } from "@/client/shared/state/siteMusic";
import { ThemeProvider } from "@/client/shared/state/theme";

export default function Layout({ children }: { children: React.ReactNode }) {
    return (
        <html lang="en">
            <body>
                <FilterProvider>
                    <ThemeProvider>
                        <SiteMusicProvider>
                            <PageTransition>{children}</PageTransition>
                            <MusicPlayer />
                        </SiteMusicProvider>
                    </ThemeProvider>
                </FilterProvider>
            </body>
        </html>
    );
}