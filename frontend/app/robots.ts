import type { MetadataRoute } from "next";
export default function robots():MetadataRoute.Robots{return {rules:{userAgent:"*",allow:["/","/about","/privacy","/terms"],disallow:["/dashboard","/globe","/analytics","/planner","/records","/assistant"]},sitemap:`${process.env.NEXT_PUBLIC_SITE_URL??"http://localhost:3000"}/sitemap.xml`}}
