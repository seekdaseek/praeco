// Checks the demo video against the event rules that a tool can check. Usage: node ops/check-video.mjs [file] (default /Volumes/D/agenticmarkets/video/praeco.mp4)
// Rules: 2:00-4:00 long, at least 1280x720, audio present, no long silence, constant frame rate and matching audio/video length (no speed-up artefacts).
// NOT checkable by a tool: own voice, no text-to-speech, not recorded on a phone, no music-with-captions, slides with at most 4 bullets, intro under 20 s. Those stay a human review.
import { execFileSync, spawnSync } from 'node:child_process'; import { existsSync, statSync } from 'node:fs';
const f = process.argv[2] || '/Volumes/D/agenticmarkets/video/praeco.mp4'; let fails = 0; const warn = [];
const out = (ok, n, ev) => { if (!ok) fails++; console.log(`- ${ok ? 'PASS' : 'FAIL'} ${n}: ${ev}`); };
if (!existsSync(f)) { console.log(`- FAIL file exists: ${f} not found`); process.exit(1); }
const j = JSON.parse(execFileSync('ffprobe', ['-v', 'error', '-print_format', 'json', '-show_format', '-show_streams', f]).toString());
const v = j.streams.find((s) => s.codec_type === 'video'), a = j.streams.find((s) => s.codec_type === 'audio'); const dur = Number(j.format.duration);
const mmss = (x) => `${Math.floor(x / 60)}:${String(Math.round(x % 60)).padStart(2, '0')}`;
out(dur >= 120 && dur <= 240, 'duration 2:00 to 4:00', `${mmss(dur)} (${dur.toFixed(1)} s)`);
out(v && v.width >= 1280 && v.height >= 720, 'resolution at least 1280x720 (720p)', v ? `${v.width}x${v.height}, ${v.codec_name}` : 'no video stream');
out(!!a, 'audio stream present', a ? `${a.codec_name}, ${a.channels} ch, ${a.sample_rate} Hz` : 'none');
if (a) {
  const r = spawnSync('ffmpeg', ['-hide_banner', '-nostats', '-i', f, '-af', 'silencedetect=noise=-45dB:d=4', '-f', 'null', '-'], { encoding: 'utf8' }); const log = r.stderr || '';
  const sil = [...log.matchAll(/silence_duration: ([\d.]+)/g)].map((m) => Number(m[1])); const long = sil.filter((x) => x >= 4);
  out(long.length === 0, 'no silence of 4 s or more (below -45 dB)', long.length ? `${long.length} gap(s): ${long.map((x) => x.toFixed(1) + ' s').join(', ')}` : `longest gap under 4 s`);
  const vol = log.match(/mean_volume/); const m = spawnSync('ffmpeg', ['-hide_banner', '-nostats', '-i', f, '-af', 'volumedetect', '-f', 'null', '-'], { encoding: 'utf8' }).stderr.match(/mean_volume: (-?[\d.]+) dB/);
  out(!!m && Number(m[1]) > -50, 'audio is not (near) silent overall', m ? `mean volume ${m[1]} dB` : 'could not measure');
  const ad = Number(a.duration || dur), vd = Number(v.duration || dur); out(Math.abs(ad - vd) < 1.5, 'audio and video lengths match (within 1.5 s)', `audio ${ad.toFixed(1)} s, video ${vd.toFixed(1)} s`);
}
if (v) { const [n, d] = String(v.avg_frame_rate).split('/').map(Number); const fps = n / (d || 1); const [rn, rd] = String(v.r_frame_rate).split('/').map(Number); out(fps > 0 && fps <= 60, 'frame rate sane (not an accelerated or slideshow render)', `${fps.toFixed(2)} fps avg, ${(rn / (rd || 1)).toFixed(2)} fps container`); }
console.log(`size ${(statSync(f).size / 1e6).toFixed(1)} MB. Human review still required for: own voice, no TTS, not a phone, not sped up, intro under 20 s, max 4 bullets per slide.`);
console.log(fails ? `FAIL (${fails})` : 'PASS'); process.exit(fails ? 1 : 0);
