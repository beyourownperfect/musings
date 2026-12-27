export interface MidiHandlers {
  onDown: (midi: number, loudness: number) => void;
  onUp: (midi: number) => void;
}

export const midiSupported = (): boolean =>
  typeof navigator !== 'undefined' && 'requestMIDIAccess' in navigator;

/** Listens to every connected MIDI keyboard. Returns their names and a way to stop. */
export async function connectMidi(handlers: MidiHandlers): Promise<{ names: string[]; disconnect: () => void }> {
  const access = await navigator.requestMIDIAccess();
  const inputs = [...access.inputs.values()];
  for (const input of inputs) {
    input.onmidimessage = ({ data }) => {
      if (!data) return;
      const [status = 0, note = 60, velocity = 0] = data;
      const command = status & 0xf0;
      if (command === 0x90 && velocity > 0) handlers.onDown(note, Math.max(0.25, velocity / 127));
      else if (command === 0x80 || command === 0x90) handlers.onUp(note);
    };
  }
  return {
    names: inputs.map((input) => input.name ?? 'MIDI keyboard'),
    disconnect: () => inputs.forEach((input) => (input.onmidimessage = null)),
  };
}
