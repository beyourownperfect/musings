/**
 * Local-only player for user-uploaded instrumental beats (.mp3, .wav, .ogg, .m4a, .flac).
 * Never uploads files to any server; uses an in-memory object URL with clean disposal.
 */
export interface UploadedBeatState {
  name: string;
  url: string;
  duration: number;
}

export function formatTime(sec: number): string {
  if (!Number.isFinite(sec) || sec < 0) return '0:00';
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${String(s).padStart(2, '0')}`;
}

export function isSupportedAudioFile(file: File): boolean {
  if (file.type.startsWith('audio/')) return true;
  return /\.(mp3|wav|ogg|m4a|flac|aac|webm)$/i.test(file.name);
}
