import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";

const ALLOWED_PARAMETERS = new Set([
  "latitude",
  "longitude",
  "current",
  "hourly",
  "daily",
  "forecast_days",
  "timezone",
  "start_date",
  "end_date",
]);

export async function GET(request: NextRequest) {
  const upstream = new URL("https://api.open-meteo.com/v1/forecast");

  for (const [key, value] of request.nextUrl.searchParams) {
    if (!ALLOWED_PARAMETERS.has(key)) {
      return NextResponse.json(
        { detail: `Unsupported forecast parameter: ${key}` },
        { status: 400 },
      );
    }
    upstream.searchParams.append(key, value);
  }

  if (!upstream.searchParams.has("latitude") || !upstream.searchParams.has("longitude")) {
    return NextResponse.json(
      { detail: "Latitude and longitude are required" },
      { status: 400 },
    );
  }

  try {
    const response = await fetch(upstream, {
      headers: {
        Accept: "application/json",
        "User-Agent": "SkySense-AI/1.0 (+https://github.com/MDMinhajul-Islam/skysense-ai)",
      },
      next: { revalidate: 300 },
      signal: AbortSignal.timeout(12_000),
    });

    return new NextResponse(await response.arrayBuffer(), {
      status: response.status,
      headers: {
        "Cache-Control": "public, max-age=60, s-maxage=300, stale-while-revalidate=600",
        "Content-Type": response.headers.get("content-type") ?? "application/json",
      },
    });
  } catch {
    return NextResponse.json(
      { detail: "Weather provider is temporarily unavailable" },
      { status: 502 },
    );
  }
}
