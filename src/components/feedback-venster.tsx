import { useState } from "react";
import { Loader2, Send, X } from "lucide-react";
import { toast } from "sonner";
import { geefFeedback } from "@/lib/store";

// Groot feedbackvenster voor de schilder-app (op de telefoon makkelijker dan de smalle balk).
const SOORTEN = ["Er gaat iets mis", "Idee of wens", "Vraag"] as const;
type Soort = (typeof SOORTEN)[number];

export function FeedbackVenster({ pagina, onSluit, onVerstuurd }: { pagina: string; onSluit: () => void; onVerstuurd?: () => void }) {
  const [soort, setSoort] = useState<Soort>("Er gaat iets mis");
  const [tekst, setTekst] = useState("");
  const [bezig, setBezig] = useState(false);

  const versturen = async () => {
    const t = tekst.trim();
    if (!t || bezig) return;
    setBezig(true);
    try {
      await geefFeedback(`${soort}: ${t}`.slice(0, 2000), pagina);
      toast.success("Bedankt, je feedback is verstuurd naar kantoor.");
      onVerstuurd?.();
      onSluit();
    } catch (e) {
      toast.error(`Feedback versturen lukte niet: ${e instanceof Error ? e.message : String(e)}`);
    } finally { setBezig(false); }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/40 flex items-end sm:items-center justify-center p-4" role="dialog" aria-modal="true" aria-labelledby="feedback-titel">
      <form onSubmit={(e) => { e.preventDefault(); void versturen(); }} className="w-full max-w-sm bg-white rounded-2xl p-5 space-y-4 shadow-lg">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 id="feedback-titel" className="text-base font-semibold text-[#23272F]">Feedback geven</h2>
            <p className="text-sm text-[#5F6673] mt-0.5">Kantoor leest alles. Onder Mijn feedback zie je of het is opgepakt.</p>
          </div>
          <button type="button" onClick={onSluit} className="p-1.5 rounded-lg text-[#5F6673] hover:bg-[#F2F4F7]" aria-label="Sluiten"><X className="w-5 h-5" /></button>
        </div>
        <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Soort feedback">
          {SOORTEN.map((s) => <button key={s} type="button" role="radio" aria-checked={soort === s} onClick={() => setSoort(s)}
            className={`px-3 py-1.5 rounded-full text-sm font-medium ${soort === s ? "bg-[#1E3A7B] text-white" : "bg-[#F2F4F7] text-[#3B4250]"}`}>{s}</button>)}
        </div>
        <label className="block">
          <span className="sr-only">Je feedback</span>
          <textarea value={tekst} onChange={(e) => setTekst(e.target.value)} rows={5} maxLength={1900} autoFocus
            placeholder={soort === "Er gaat iets mis" ? "Wat ging er mis, en wat deed je op dat moment?" : soort === "Idee of wens" ? "Wat zou het werk makkelijker maken?" : "Wat wil je weten?"}
            className="w-full px-3 py-2.5 rounded-[10px] border border-[rgba(15,23,42,0.15)] text-sm text-[#23272F] outline-none focus:border-[#1E3A7B] focus:ring-1 focus:ring-[#1E3A7B]/40 resize-none" />
        </label>
        <button type="submit" disabled={!tekst.trim() || bezig}
          className="w-full flex items-center justify-center gap-2 py-2.5 rounded-[10px] bg-[#1E3A7B] text-white text-sm font-semibold disabled:opacity-40">
          {bezig ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}Versturen
        </button>
      </form>
    </div>
  );
}
