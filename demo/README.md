# Demo production workspace

This folder produces the 117.8-second SkySense AI assessment video from the real local application. Generated MP4, raw capture, and working files are intentionally ignored by Git.

## Requirements

- Healthy SkySense Docker Compose stack on ports 3000 and 8000
- Microsoft Edge
- Node.js and pnpm
- Windows PowerShell with the built-in Microsoft Zira Desktop speech voice

## Build

```powershell
docker compose up -d --build
Set-Location demo
& .\scripts\prepare-tools.ps1
& .\scripts\produce.ps1
```

Individual stages are available as `capture.mjs`, `capture-api-docs.mjs`, `synthesize.ps1`, `render.mjs`, and `verify.mjs`. The browser capture always uses a fresh valid guest UUID, so retries cannot read or delete another guest's records.

The final narrated master discloses synthetic narration in `NARRATION_SCRIPT.md` and `VIDEO_VERIFICATION.md`. Replace `work/narration.wav` with a synchronized 48 kHz developer recording before the final mux if a natural-voice version is preferred.
