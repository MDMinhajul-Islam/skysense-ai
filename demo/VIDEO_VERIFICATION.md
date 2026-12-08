# SkySense AI video verification

Verification date: 2026-12-08 (Asia/Dhaka)

## Deployment status checked before recording

The public deployment was not available. Provisioning remained paused at the required GitHub OAuth authorization step, so no public URL is shown or claimed. The recording uses the actual Docker Compose application at `http://localhost:3000` with the FastAPI service at `http://localhost:8000`.

Immediately before capture:

- Frontend returned HTTP 200.
- `/api/v1/health` returned `status: ok`.
- `/api/v1/readiness` returned `status: ready`, `database: connected`, and `redis: connected`.
- PostgreSQL 17 and Redis 8 containers were healthy.
- The frontend production build passed in Docker.
- The Python 3.12 deployment image built successfully and 33 backend tests passed.

## Final media verification

| File | Duration | Video | Audio | Size |
| --- | ---: | --- | --- | ---: |
| `SkySense_AI_Final_Demo.mp4` | 117.80 s | H.264 High, 1920×1080, 30 FPS, yuv420p | AAC-LC, 48 kHz stereo, 163 kb/s | 10,879,043 bytes |
| `SkySense_AI_No_Voice.mp4` | 117.80 s | H.264 High, 1920×1080, 30 FPS, yuv420p | None | 8,378,395 bytes |

Automated verification passed every required check: 110–120 second duration, 1920×1080 resolution, constant 30 FPS output, H.264 video, broadly compatible yuv420p pixel format, expected audio presence, and 48 kHz AAC narration. Narration levels measured approximately −20.9 dB mean and −4.2 dB peak across the complete video.

Both variants contain burned-in English subtitles and are accompanied by `subtitles.srt`. The subtitle layout, landing frame, API evidence frame, Copilot frame, GitHub Actions frame, contact sheet, and thumbnail were visually inspected at full resolution.

## Demonstrated evidence

- Live Open-Meteo landing conditions and provenance.
- Worldwide search selecting Reykjavík, Iceland.
- Current conditions, seven-day/hourly presentation, analytics, air quality, procedural weather scene, and interactive globe.
- Real historical record create, page reload/read, edit/provider refresh, six-format export menu, CSV download, and delete.
- PostgreSQL persistence demonstrated by reloading the created record from a fresh page request.
- Live OpenAPI 3.1 schema rendered from `/openapi.json` and live readiness rendered from `/api/v1/readiness`.
- Redis and PostgreSQL both reported connected in the captured readiness response.
- Copilot explicitly labeled deterministic fallback; no live LLM execution is claimed.
- Grounded weather evidence, activity guidance, Singapore planning, and multi-destination comparison.
- Actual repository source for the Next.js API client, provider layer, SQLAlchemy models, Redis integration, typed agent tools, and GitHub Actions workflow.
- Public GitHub Actions page showing seven successful CI runs, including commit `2bdf5c1`.

## Accuracy and privacy review

- No `.env` file, credential value, database URL, Redis URL, token, private message, or browser account page appears in the recording.
- Weather values are real provider responses captured from the running application; none were invented for the video.
- Synthetic narration uses the installed Microsoft Zira Desktop voice and does not impersonate Md. Minhajul Islam.
- Browser GPS was not activated during recording; the video does not claim a GPS fix.
- The closing frame accurately says that the local stack is verified and public deployment is pending OAuth authorization.
- The generated MP4 files are ignored by Git and have not been committed or uploaded.

## Reproduction

Run the real application first, then use the scripts in `demo/scripts`:

```powershell
docker compose up -d --build
Set-Location demo
& .\scripts\prepare-tools.ps1
& .\scripts\produce.ps1
```

`produce.ps1` captures the application in a new UUID-scoped guest workspace, records live OpenAPI/readiness evidence, synthesizes the disclosed narration, burns subtitles, encodes both masters, creates the thumbnail, and runs the media verifier.
