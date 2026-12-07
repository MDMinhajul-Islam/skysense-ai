import type { Metadata, Viewport } from "next";
import { AppShell } from "@/components/app-shell";
import { Providers } from "@/components/providers";
import "./globals.css";
export const metadata: Metadata = {metadataBase:new URL(process.env.NEXT_PUBLIC_SITE_URL??"http://localhost:3000"),title:{default:"SkySense AI — Atmospheric intelligence",template:"%s · SkySense AI"},description:"Source-aware weather intelligence for everyday decisions, travel planning, and auditable historical records.",applicationName:"SkySense AI",manifest:"/manifest.webmanifest",icons:{icon:"/icon.svg",apple:"/icon.svg"},openGraph:{title:"SkySense AI — Atmospheric intelligence",description:"Live weather, grounded planning, and source-aware records in one calm workspace.",type:"website",images:[{url:"/social-preview.svg",width:1200,height:630,alt:"SkySense AI atmospheric intelligence"}]},twitter:{card:"summary_large_image",images:["/social-preview.svg"]}};
export const viewport: Viewport = {themeColor:[{media:"(prefers-color-scheme: light)",color:"#f4f2ec"},{media:"(prefers-color-scheme: dark)",color:"#0b171c"}],width:"device-width",initialScale:1};
export default function RootLayout({children}:{children:React.ReactNode}) {return <html lang="en" suppressHydrationWarning><body><Providers><AppShell>{children}</AppShell></Providers></body></html>}

