import type { Metadata, Viewport } from "next";
import { AppShell } from "@/components/app-shell";
import { Providers } from "@/components/providers";
import "./globals.css";
export const metadata: Metadata = {title:{default:"SkySense AI — Weather intelligence",template:"%s · SkySense AI"},description:"Immersive, grounded weather intelligence for smarter decisions",manifest:"/manifest.webmanifest"};
export const viewport: Viewport = {themeColor:"#126bff",width:"device-width",initialScale:1};
export default function RootLayout({children}:{children:React.ReactNode}) {return <html lang="en" suppressHydrationWarning><body><Providers><AppShell>{children}</AppShell></Providers></body></html>}

