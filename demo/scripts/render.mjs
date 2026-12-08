import { spawnSync } from "node:child_process";
import { mkdir, readFile, rm, stat } from "node:fs/promises";
import path from "node:path";
import ffmpegPath from "ffmpeg-static";

const demoDir = path.resolve(".");
const rawVideo = path.join(demoDir, "raw", "SkySense_browser_capture.webm");
const apiDocsVideo = path.join(demoDir, "raw", "SkySense_api_docs_capture.webm");
const workDir = path.join(demoDir, "work");
const editedCapture = path.join(workDir, "SkySense_browser_capture_edited.mp4");
const rawVoiceDir = path.join(workDir, "voice");
const voiceDir = path.join(workDir, "voice-processed");
const narration = path.join(workDir, "narration.wav");
const noVoice = path.join(demoDir, "SkySense_AI_No_Voice.mp4");
const finalVideo = path.join(demoDir, "SkySense_AI_Final_Demo.mp4");
const thumbnail = path.join(demoDir, "SkySense_AI_Thumbnail.png");
const duration = 117.8;
const captions = JSON.parse(await readFile(path.join(demoDir, "captions.json"), "utf8"));

await mkdir(workDir, { recursive: true });
await rm(voiceDir, { recursive: true, force: true });
await mkdir(voiceDir, { recursive: true });

function run(args, label) {
  const result = spawnSync(ffmpegPath, args, { cwd: demoDir, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });
  if (result.status !== 0) {
    throw new Error(`${label} failed\n${result.stdout}\n${result.stderr}`);
  }
  console.log(`${label}: complete`);
  return `${result.stdout}\n${result.stderr}`;
}

function mediaDuration(file) {
  const output = run(["-hide_banner", "-i", file, "-f", "null", "NUL"], `Probe ${path.basename(file)}`);
  const match = output.match(/Duration:\s*(\d+):(\d+):(\d+(?:\.\d+)?)/);
  if (!match) throw new Error(`Could not read duration for ${file}`);
  return Number(match[1]) * 3600 + Number(match[2]) * 60 + Number(match[3]);
}

run([
  "-y", "-hide_banner", "-i", rawVideo, "-i", apiDocsVideo,
  "-filter_complex",
  `[0:v]trim=0:59,setpts=PTS-STARTPTS[first];[1:v]trim=0:6,setpts=PTS-STARTPTS[docs];[0:v]trim=65:${duration},setpts=PTS-STARTPTS[last];[first][docs][last]concat=n=3:v=1:a=0[edited]`,
  "-map", "[edited]", "-r", "30", "-fps_mode", "cfr", "-c:v", "libx264", "-preset", "fast", "-crf", "18", "-pix_fmt", "yuv420p", editedCapture,
], "Splice live OpenAPI and readiness evidence");

for (let index = 0; index < captions.length; index += 1) {
  const input = path.join(rawVoiceDir, `cue-${String(index + 1).padStart(2, "0")}.wav`);
  const output = path.join(voiceDir, `cue-${String(index + 1).padStart(2, "0")}.wav`);
  const inputDuration = mediaDuration(input);
  const available = Math.max(1, captions[index].end - captions[index].start - 0.25);
  const tempo = Math.max(1, inputDuration / available);
  const filters = [];
  if (tempo > 1.005) filters.push(`atempo=${Math.min(2, tempo).toFixed(5)}`);
  filters.push("highpass=f=70", "lowpass=f=15000", "loudnorm=I=-18:LRA=7:TP=-2");
  run(["-y", "-hide_banner", "-i", input, "-af", filters.join(","), "-ar", "48000", "-ac", "2", output], `Process voice cue ${index + 1}`);
}

const narrationInputs = [];
const narrationFilters = [];
for (let index = 0; index < captions.length; index += 1) {
  narrationInputs.push("-i", path.join(voiceDir, `cue-${String(index + 1).padStart(2, "0")}.wav`));
  const delay = Math.round(captions[index].start * 1000);
  narrationFilters.push(`[${index}:a]adelay=${delay}|${delay}[a${index}]`);
}
const mixInputs = captions.map((_, index) => `[a${index}]`).join("");
narrationFilters.push(`${mixInputs}amix=inputs=${captions.length}:duration=longest:dropout_transition=0:normalize=0,alimiter=limit=0.95,apad=pad_dur=${duration},atrim=0:${duration}[narration]`);
run([
  "-y", "-hide_banner", ...narrationInputs,
  "-filter_complex", narrationFilters.join(";"),
  "-map", "[narration]", "-ar", "48000", "-ac", "2", narration,
], "Build synchronized narration");

const subtitleFilter = "subtitles=subtitles.srt:force_style='FontName=Segoe UI,FontSize=12,PrimaryColour=&H00FFFFFF,OutlineColour=&H00101512,BackColour=&H90000000,BorderStyle=3,Outline=1,Shadow=0,MarginV=28,Alignment=2'";
run([
  "-y", "-hide_banner", "-i", editedCapture, "-t", String(duration),
  "-vf", subtitleFilter,
  "-r", "30", "-fps_mode", "cfr", "-c:v", "libx264", "-preset", "medium", "-crf", "18",
  "-pix_fmt", "yuv420p", "-an", "-movflags", "+faststart", noVoice,
], "Encode captioned no-voice master");

run([
  "-y", "-hide_banner", "-i", noVoice, "-i", narration, "-t", String(duration),
  "-map", "0:v:0", "-map", "1:a:0", "-c:v", "copy", "-c:a", "aac", "-b:a", "192k",
  "-ar", "48000", "-ac", "2", "-movflags", "+faststart", finalVideo,
], "Mux narrated final master");

run([
  "-y", "-hide_banner", "-ss", "3.8", "-i", rawVideo, "-frames:v", "1",
  "-vf", "scale=1920:1080:flags=lanczos", thumbnail,
], "Create video thumbnail");

console.log(JSON.stringify({
  final_video: finalVideo,
  final_bytes: (await stat(finalVideo)).size,
  no_voice_video: noVoice,
  no_voice_bytes: (await stat(noVoice)).size,
  thumbnail,
}, null, 2));
