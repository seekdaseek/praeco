// Two-pass EBU R128 loudnorm on the video's audio (I=-16 LUFS, TP=-1.5, LRA=11). Video stream is copied; audio is re-encoded to aac 192k. No speed change.
// Usage: node ops/video/normalize.mjs [file.mp4]   (overwrites the file after writing a .pre-loudnorm.mp4 backup next to it)
import { spawnSync } from 'node:child_process'; import { copyFileSync, renameSync, existsSync } from 'node:fs';
const f = process.argv[2] || '/Volumes/D/agenticmarkets/video/praeco.mp4'; const T = { I: -16, TP: -1.5, LRA: 11 };
const p1 = spawnSync('ffmpeg', ['-hide_banner', '-nostats', '-i', f, '-vn', '-af', `loudnorm=I=${T.I}:TP=${T.TP}:LRA=${T.LRA}:print_format=json`, '-f', 'null', '-'], { encoding: 'utf8' }).stderr;
const m = JSON.parse(p1.slice(p1.lastIndexOf('{'), p1.lastIndexOf('}') + 1)); console.log('pass 1 (measured):', JSON.stringify({ I: m.input_i, TP: m.input_tp, LRA: m.input_lra, thresh: m.input_thresh, offset: m.target_offset }));
const bak = f.replace(/\.mp4$/, '.pre-loudnorm.mp4'); if (!existsSync(bak)) copyFileSync(f, bak); const tmp = f.replace(/\.mp4$/, '.norm.mp4');
const af = `loudnorm=I=${T.I}:TP=${T.TP}:LRA=${T.LRA}:measured_I=${m.input_i}:measured_TP=${m.input_tp}:measured_LRA=${m.input_lra}:measured_thresh=${m.input_thresh}:offset=${m.target_offset}:linear=true:print_format=summary`;
const p2 = spawnSync('ffmpeg', ['-hide_banner', '-nostats', '-y', '-i', f, '-map', '0:v', '-map', '0:a', '-c:v', 'copy', '-af', af, '-ar', '44100', '-c:a', 'aac', '-b:a', '192k', '-movflags', '+faststart', tmp], { encoding: 'utf8' });
if (p2.status !== 0) { console.error(p2.stderr.slice(-800)); process.exit(1); }
console.log(p2.stderr.split('\n').filter((l) => /Input Integrated|Output Integrated|Output True Peak|Normalization Type/.test(l)).join('\n')); renameSync(tmp, f); console.log('wrote', f, '(backup', bak + ')');
