import { useEffect, useRef, useState } from "react";
import { Mic, Square, Trash2, Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import { AUDIO_MAX_SECONDS, lireAudio, sourceAudio, type AudioNote } from "@/lib/audio";

export function EnregistreurAudio({ audio, onChange, onRecording, disabled }: { audio: AudioNote | null; onChange: (a: AudioNote | null) => void; onRecording: (v: boolean) => void; disabled: boolean }) {
  const [recording, setRecording] = useState(false);
  const [starting, setStarting] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const [error, setError] = useState("");
  const recorder = useRef<MediaRecorder | null>(null);
  const stream = useRef<MediaStream | null>(null);
  const mounted = useRef(true);
  const discard = useRef(false);
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => {
    mounted.current = true;
    return () => { mounted.current = false; discard.current = true; if (recorder.current?.state === "recording") recorder.current.stop(); stream.current?.getTracks().forEach((t) => t.stop()); };
  }, []);
  useEffect(() => {
    if (!recording) return;
    const timer = window.setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => window.clearInterval(timer);
  }, [recording]);
  useEffect(() => { if (seconds >= AUDIO_MAX_SECONDS && recorder.current?.state === "recording") recorder.current.stop(); }, [seconds]);

  async function start() {
    setError(""); setStarting(true); onRecording(true);
    try {
      if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined") throw new Error("L’enregistrement n’est pas disponible ici. Vous pouvez joindre un fichier audio.");
      const media = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (!mounted.current) { media.getTracks().forEach((t) => t.stop()); return; }
      stream.current = media;
      const type = ["audio/webm;codecs=opus", "audio/mp4", "audio/ogg;codecs=opus"].find((m) => MediaRecorder.isTypeSupported(m));
      const r = new MediaRecorder(media, type ? { mimeType: type } : undefined);
      recorder.current = r; discard.current = false;
      const chunks: Blob[] = [];
      r.ondataavailable = (e) => { if (e.data.size) chunks.push(e.data); };
      r.onerror = () => { discard.current = true; setError("L’enregistrement a échoué. Veuillez réessayer."); if (r.state === "recording") r.stop(); media.getTracks().forEach((t) => t.stop()); setRecording(false); onRecording(false); };
      r.onstop = async () => {
        media.getTracks().forEach((t) => t.stop());
        if (!mounted.current) return;
        setRecording(false);
        try { if (!discard.current) onChange(await lireAudio(new Blob(chunks, { type: r.mimeType }))); }
        catch (e) { setError(e instanceof Error ? e.message : "Audio illisible."); }
        finally { if (mounted.current) onRecording(false); }
      };
      setSeconds(0); setRecording(true); r.start();
    } catch (e) {
      stream.current?.getTracks().forEach((t) => t.stop());
      if (mounted.current) { setError(e instanceof DOMException && e.name === "NotAllowedError" ? "Autorisez l’accès au microphone pour enregistrer, ou joignez un fichier audio." : e instanceof Error ? e.message : "Microphone indisponible."); onRecording(false); }
    } finally { if (mounted.current) setStarting(false); }
  }
  return <div className="min-w-0 space-y-2">
    <div className="flex flex-wrap items-center gap-2">
      {recording ? <><span className="tabular text-sm text-destructive" role="status">Enregistrement · {Math.floor(seconds / 60)}:{String(seconds % 60).padStart(2, "0")}</span><Button type="button" variant="outline" size="sm" onClick={() => recorder.current?.stop()}><Square />Arrêter</Button><Button type="button" variant="ghost" size="sm" onClick={() => { discard.current = true; recorder.current?.stop(); }}>Annuler</Button></> : <>
        {!audio && <Button type="button" variant="outline" size="sm" disabled={disabled || starting} onClick={() => void start()}><Mic />{starting ? "Accès au micro…" : "Enregistrer un audio"}</Button>}
        {!audio && <Button type="button" variant="ghost" size="icon" title="Joindre un fichier audio" aria-label="Joindre un fichier audio" disabled={disabled || starting} onClick={() => input.current?.click()}><Upload /></Button>}
      </>}
    </div>
    <input ref={input} hidden type="file" accept="audio/webm,audio/ogg,audio/mp4,audio/mpeg,audio/wav,audio/x-wav,.m4a" onChange={async (e) => { const f = e.target.files?.[0]; e.target.value = ""; if (!f) return; setError(""); onRecording(true); try { onChange(await lireAudio(f)); } catch (err) { setError(err instanceof Error ? err.message : "Audio illisible."); } finally { onRecording(false); } }} />
    {!audio && !recording && <p className="text-xs text-muted-foreground">3 minutes maximum par enregistrement · 5 Mo maximum</p>}
    {audio && <div className="flex min-w-0 items-center gap-2"><audio className="h-10 min-w-0 flex-1" controls preload="metadata" src={sourceAudio(audio)} aria-label="Préécoute de la note vocale" /><Button type="button" variant="ghost" size="icon" disabled={disabled} title="Retirer l’audio" aria-label="Retirer l’audio" onClick={() => onChange(null)}><Trash2 /></Button></div>}
    {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
  </div>;
}