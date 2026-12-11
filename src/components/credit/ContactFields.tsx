import { Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { extraireTelephones, joindreTelephones, lienAppel } from "@/lib/credit";
import type { Contact } from "@/lib/contacts";

export function ContactFields({ id, value, onChange }: { id: string; value: Contact; onChange: (c: Contact) => void }) {
  const numeros = value.telephone.split(";");
  return <div className="grid min-w-0 gap-3 sm:grid-cols-2">
    <div className="space-y-1"><Label htmlFor={`${id}-nom`}>Nom</Label><Input id={`${id}-nom`} value={value.nom} onChange={(e) => onChange({ ...value, nom: e.target.value })} maxLength={100} /></div>
    <div className="space-y-1"><Label htmlFor={`${id}-prenom`}>Prénoms</Label><Input id={`${id}-prenom`} value={value.prenom} onChange={(e) => onChange({ ...value, prenom: e.target.value })} maxLength={100} /></div>
    <div className="space-y-2 sm:col-span-2">{numeros.map((numero, i) => <div key={i} className="space-y-1">
      <Label htmlFor={`${id}-tel-${i}`}>Téléphone {i + 1}</Label><div className="flex gap-2">
        <Input id={`${id}-tel-${i}`} type="tel" value={numero.trimStart()} onChange={(e) => onChange({ ...value, telephone: numeros.map((n, j) => j === i ? e.target.value : n).join(";") })} />
        {numeros.length > 1 && <Button type="button" variant="ghost" size="icon" title="Supprimer le numéro" aria-label="Supprimer le numéro" onClick={() => onChange({ ...value, telephone: numeros.filter((_, j) => j !== i).join(";") })}><Trash2 /></Button>}
      </div></div>)}
      <Button type="button" variant="outline" size="sm" onClick={() => onChange({ ...value, telephone: `${value.telephone};` })}><Plus />Ajouter un numéro</Button>
    </div>
  </div>;
}

export function ContactDetails({ value }: { value: Contact }) {
  return <div className="min-w-0 space-y-1 text-sm"><p className="break-words font-medium">{value.prenom} {value.nom}</p>
    <div className="flex flex-wrap gap-x-3 gap-y-1">{extraireTelephones(joindreTelephones([value.telephone])).map((n, i) => <a key={i} className="break-all text-primary underline underline-offset-4" href={lienAppel(n)} aria-label={`Appeler ${value.prenom} ${value.nom} au ${n}`}>{n}</a>)}</div>
  </div>;
}