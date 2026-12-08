param(
  [string]$CaptionFile = "captions.json",
  [string]$OutputDirectory = "work\voice"
)

$ErrorActionPreference = "Stop"
Add-Type -AssemblyName System.Speech
New-Item -ItemType Directory -Force -Path $OutputDirectory | Out-Null
$captions = Get-Content -Raw -LiteralPath $CaptionFile | ConvertFrom-Json
$speaker = New-Object System.Speech.Synthesis.SpeechSynthesizer
$speaker.SelectVoice("Microsoft Zira Desktop")
$speaker.Rate = -1
$speaker.Volume = 100
try {
  for ($index = 0; $index -lt $captions.Count; $index++) {
    $file = Join-Path $OutputDirectory (("cue-{0:D2}.wav" -f ($index + 1)))
    $speaker.SetOutputToWaveFile($file)
    $speaker.Speak([string]$captions[$index].text)
    $speaker.SetOutputToNull()
  }
}
finally {
  $speaker.Dispose()
}
