import { useEffect, useState, type ReactNode } from "react";
import type { User } from "@supabase/supabase-js";
import { LogIn } from "lucide-react";
import maasmondLogo from "@/assets/maasmond-logo.jpg";
import { LoginAchtergrond } from "@/components/login-achtergrond";
import { Ctx, ROLE_LABELS } from "@/components/auth-context";
import { STANDAARD_RECHTEN } from "@/lib/rechten";
import { DEMO_SCHILDER_EMAIL } from "@/lib/demo-mode";

// DEMO MODE: geen Supabase, geen OTP, geen e-mail. Alles wat wordt ingevuld wordt geaccepteerd.
const SESSION_KEY = "maasmond-demo-session";
const OUDE_DEMO_KEY = "maasmond-demo-user";

const DEMO_SCHILDER_CODE = "123456";
const isDemoSchilder = (email: string) => email.trim().toLowerCase() === DEMO_SCHILDER_EMAIL;

interface DemoSession {
  email: string;
  ingelogdOp: string;
}

function leesSessie(): DemoSession | null {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    const s = JSON.parse(raw) as DemoSession;
    return s && typeof s.email === "string" ? s : null;
  } catch {
    return null;
  }
}

function DemoLoginScreen({ onLogin }: { onLogin: (email: string) => void | Promise<void> }) {
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [fout, setFout] = useState("");

  return (
    <div
      className="relative min-h-screen flex items-center justify-center bg-[#1E3A7B] px-4 overflow-hidden"
      style={{ fontFamily: "var(--font-ui)" }}
    >
      <LoginAchtergrond>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (isDemoSchilder(email) && code.trim() !== DEMO_SCHILDER_CODE) {
            setFout("Verkeerde code voor het schilder-account.");
            return;
          }
          void onLogin(email.trim().toLowerCase() || "demo@maasmond.nl");
        }}
        className="relative w-full max-w-sm bg-white rounded-lg border border-[rgba(15,23,42,0.08)] p-7 shadow-sm space-y-3"
      >
        <div className="flex flex-col items-center text-center mb-3">
          <img src={maasmondLogo} alt="Maasmond logo" className="w-14 h-14 rounded-md object-contain mb-3" />
          <h1 className="text-lg font-bold text-[#23272F]">Maasmond planning</h1>
          <p className="text-sm text-[#5F6673] mt-1">Demo-omgeving — vul iets in en log in</p>
        </div>

        <label className="block text-xs font-semibold text-[#23272F]" htmlFor="demo-email">
          E-mailadres
        </label>
        <input
          id="demo-email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="naam@maasmond.nl"
          className="w-full px-3 py-2.5 rounded-md border border-[rgba(15,23,42,0.15)] text-sm text-[#23272F] outline-none focus:border-[#1E3A7B]"
        />

        <label className="block text-xs font-semibold text-[#23272F]" htmlFor="demo-code">
          Code
        </label>
        <input
          id="demo-code"
          value={code}
          onChange={(e) => setCode(e.target.value)}
          placeholder="123456"
          className="w-full px-3 py-2.5 rounded-md border border-[rgba(15,23,42,0.15)] text-sm tracking-[0.2em] text-[#23272F] outline-none focus:border-[#1E3A7B]"
        />

        {fout && <p className="text-xs text-[#A42A1E]">{fout}</p>}

        <button
          type="submit"
          className="w-full flex items-center justify-center gap-2.5 py-2.5 rounded-md bg-[#1E3A7B] text-white text-sm font-semibold hover:bg-[#1E3A7B]"
        >
          <LogIn className="w-4 h-4" />
          Inloggen
        </button>
        <p className="text-[11px] text-[#5F6673] text-center">
          Demo-modus: er worden geen echte gegevens of e-mails verstuurd.
        </p>
        <p className="text-[11px] text-[#5F6673] text-center">
          Als schilder kijken: {DEMO_SCHILDER_EMAIL} met code {DEMO_SCHILDER_CODE}.
        </p>
      </form>
      </LoginAchtergrond>
    </div>
  );
}

export default function DemoAuthGate({ children }: { children: ReactNode }) {
  const [sessie, setSessie] = useState<DemoSession | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    try {
      localStorage.removeItem(OUDE_DEMO_KEY);
    } catch {
      /* noop */
    }
    setSessie(leesSessie());
    setReady(true);
  }, []);

  const login = async (email: string) => {
    if (isDemoSchilder(email)) {
      try { await (await import("@/lib/demo-planning-store")).zorgVoorDemoSchilderPlanning(); } catch { /* alleen voorbeelddata */ }
    }
    const s: DemoSession = { email, ingelogdOp: new Date().toISOString() };
    try {
      localStorage.setItem(SESSION_KEY, JSON.stringify(s));
    } catch {
      /* noop */
    }
    setSessie(s);
  };

  const signOut = async () => {
    try {
      localStorage.removeItem(SESSION_KEY);
      localStorage.removeItem(OUDE_DEMO_KEY);
    } catch {
      /* noop */
    }
    setSessie(null);
  };

  if (!ready) return <div className="min-h-screen bg-[#F2F4F7]" />;
  if (!sessie) return <DemoLoginScreen onLogin={login} />;

  // Alleen frontend-demostatus; wordt nooit in user_roles opgeslagen.
  const demoUser = {
    id: "demo-user",
    email: sessie.email,
    app_metadata: {},
    user_metadata: {},
    aud: "demo",
    created_at: sessie.ingelogdOp,
  } as unknown as User;

  return (
    <Ctx.Provider value={isDemoSchilder(sessie.email)
      ? { user: demoUser, roles: ["medewerker"], roleLabel: ROLE_LABELS.medewerker, rechten: STANDAARD_RECHTEN.medewerker, signOut }
      : { user: demoUser, roles: ["beheerder"], roleLabel: ROLE_LABELS.beheerder, rechten: STANDAARD_RECHTEN.beheerder, signOut }}>
      {children}
    </Ctx.Provider>
  );
}
