/** Claude shows the app in a frame that blocks downloads and drops the shared beat from links. */
export const IS_CLAUDE_PREVIEW = 'claude' in window;
export const PREVIEW_NOTE = 'This works once the app is on its own web address, not in this preview.';

export function saveFile(filename: string, data: Blob): void {
  const url = URL.createObjectURL(data);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 10_000);
}
