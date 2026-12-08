import { spawnSync } from "node:child_process";
import { stat } from "node:fs/promises";
import path from "node:path";
import ffmpegPath from "ffmpeg-static";

const files = ["SkySense_AI_Final_Demo.mp4", "SkySense_AI_No_Voice.mp4"];

function inspect(file) {
  const result = spawnSync(ffmpegPath, ["-hide_banner", "-i", file, "-f", "null", "NUL"], { encoding: "utf8" });
  const output = `${result.stdout}\n${result.stderr}`;
  const durationMatch = output.match(/Duration:\s*(\d+):(\d+):(\d+(?:\.\d+)?)/);
  const videoLine = output.split(/\r?\n/).find((line) => /Stream #.*Video:/.test(line)) ?? "";
  const audioLine = output.split(/\r?\n/).find((line) => /Stream #.*Audio:/.test(line)) ?? "";
  const duration = durationMatch ? Number(durationMatch[1]) * 3600 + Number(durationMatch[2]) * 60 + Number(durationMatch[3]) : NaN;
  const resolution = videoLine.match(/(\d{3,5})x(\d{3,5})/)?.slice(1).map(Number) ?? [];
  const fps = Number(videoLine.match(/([\d.]+) fps/)?.[1] ?? videoLine.match(/([\d.]+) tbr/)?.[1] ?? NaN);
  return {
    duration_seconds: duration,
    video_codec: /Video:\s*h264/.test(videoLine) ? "h264" : "unknown",
    width: resolution[0],
    height: resolution[1],
    fps,
    pixel_format: videoLine.includes("yuv420p") ? "yuv420p" : "unknown",
    audio_codec: /Audio:\s*aac/.test(audioLine) ? "aac" : audioLine ? "other" : "none",
    sample_rate_hz: Number(audioLine.match(/(\d+) Hz/)?.[1] ?? 0),
  };
}

const report = {};
let failed = false;
for (const relative of files) {
  const file = path.resolve(relative);
  const info = inspect(file);
  info.bytes = (await stat(file)).size;
  info.passes = {
    duration_110_to_120: info.duration_seconds >= 110 && info.duration_seconds <= 120,
    resolution_1920x1080: info.width === 1920 && info.height === 1080,
    frame_rate_30: Math.abs(info.fps - 30) < 0.01,
    h264: info.video_codec === "h264",
    yuv420p: info.pixel_format === "yuv420p",
    expected_audio: relative.includes("No_Voice") ? info.audio_codec === "none" : info.audio_codec === "aac" && info.sample_rate_hz === 48000,
  };
  if (Object.values(info.passes).some((value) => !value)) failed = true;
  report[relative] = info;
}

const levelResult = spawnSync(ffmpegPath, ["-hide_banner", "-i", path.resolve(files[0]), "-af", "volumedetect", "-f", "null", "NUL"], { encoding: "utf8" });
const levels = `${levelResult.stdout}\n${levelResult.stderr}`;
report.audio_levels = {
  mean_volume_db: Number(levels.match(/mean_volume:\s*([\d.-]+) dB/)?.[1] ?? NaN),
  max_volume_db: Number(levels.match(/max_volume:\s*([\d.-]+) dB/)?.[1] ?? NaN),
};

console.log(JSON.stringify(report, null, 2));
if (failed) process.exitCode = 1;
