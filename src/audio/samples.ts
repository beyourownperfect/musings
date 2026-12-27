/** Decoded recordings by name, such as "piano_60" or "d_k1". */
export type SampleBank = Map<string, AudioBuffer>;

function toBytes(base64: string): ArrayBuffer {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return bytes.buffer;
}

/** A pack is one JSON file of base64 MP3s, so the app loads two files instead of 130. */
export async function loadPack(ctx: BaseAudioContext, bank: SampleBank, url: string): Promise<void> {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`Could not load ${url} (${response.status})`);
  const pack = (await response.json()) as Record<string, string>;
  await Promise.all(
    Object.entries(pack).map(async ([name, data]) => {
      bank.set(name, await ctx.decodeAudioData(toBytes(data)));
    })
  );
}
