export const AUDIO_MAX_BYTES = 5 * 1024 * 1024;
export const AUDIO_MAX_SECONDS = 180;
const TYPES = ["audio/webm", "audio/ogg", "audio/mp4", "audio/mpeg", "audio/wav", "audio/x-wav"];
export type AudioNote = { audio_base64: string; audio_type: string };

export function validerAudio(base64: string, type: string): AudioNote {
  const mime = type.split(";")[0] ?? "";
  if (!TYPES.includes(mime)) throw new Error("Ce format audio n’est pas pris en charge.");
  if (!base64 || !/^[A-Za-z0-9+/]+={0,2}$/.test(base64) || base64.length > Math.ceil(AUDIO_MAX_BYTES / 3) * 4) throw new Error("Enregistrement invalide ou trop volumineux (5 Mo maximum).");
  return { audio_base64: base64, audio_type: mime };
}

export function lireAudio(blob: Blob): Promise<AudioNote> {
  if (!blob.size || blob.size > AUDIO_MAX_BYTES) return Promise.reject(new Error("Enregistrement vide ou trop volumineux (5 Mo maximum)."));
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Impossible de lire cet enregistrement."));
    reader.onload = () => {
      try { resolve(validerAudio(String(reader.result).split(",")[1] ?? "", blob.type)); }
      catch (e) { reject(e); }
    };
    reader.readAsDataURL(blob);
  });
}

export const sourceAudio = (audio: AudioNote) => `data:${audio.audio_type};base64,${audio.audio_base64}`;