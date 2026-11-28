// Last resort: no audio file is made; the patient's phone reads the text aloud.
export const id = 'browser';
export const isConfigured = () => true;
export const supports = () => true;

export async function synthesize() {
  return { browser: true };
}
