import type { MetadataRoute } from "next";
export default function sitemap():MetadataRoute.Sitemap{const base=process.env.NEXT_PUBLIC_SITE_URL??"http://localhost:3000";return ["","/about","/privacy","/terms"].map(path=>({url:`${base}${path}`,changeFrequency:path?"monthly":"weekly",priority:path?0.5:1}))}
