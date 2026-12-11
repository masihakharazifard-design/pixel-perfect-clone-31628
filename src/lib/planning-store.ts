import { supabase } from "@/integrations/supabase/client";
import type { Json } from "@/integrations/supabase/types";
import type { Taak } from "@/lib/taken";
import type { GeschiedenisOpties, GeschiedenisRegel } from "@/lib/geschiedenis";
import { EMPTY_META, type PersonalNote, type UrenRegel, type UrenStatus, type GereedMelding, type GereedSoort, type FeedbackItem, type FeedbackStatus, type ProjectDocument, type ProjectMeta, type SettingsPathPatch, type SyncTable, type WithId } from "@/lib/store-types";

type Row = { id: string; data: unknown };

export { EMPTY_META };
export type { PersonalNote, ProjectDocument, ProjectMeta, SettingsPathPatch, SyncTable };

const SETTINGS_ID = "default";


/** Supabase levert standaard maximaal 1000 rijen: alles ophalen in pagina's. */
const PAGE_SIZE = 1000;

async function fetchTable<T extends WithId>(table: SyncTable): Promise<T[]> {
  const out: T[] = [];
  for (let from = 0; ; from += PAGE_SIZE) {
    const base = supabase.from(table).select("id, data").range(from, from + PAGE_SIZE - 1);
    const { data, error } =
      table === "availability" ? await base : await base.is("archived_at", null);
    if (error) throw error;
    const rows = (data ?? []) as Row[];
    rows.forEach((r) => out.push({ ...(r.data as T), id: r.id }));
    if (rows.length < PAGE_SIZE) break;
  }
  return out;
}

export async function loadAll<P extends WithId, E extends WithId, A extends WithId, S>(): Promise<{
  projects: P[];
  employees: E[];
  availability: A[];
  settings: S | null;
  settingsUpdatedAt: string | null;
  empty: boolean;
}> {
  const [projects, employees, availability, settingsRes] = await Promise.all([
    fetchTable<P>("projects"),
    fetchTable<E>("employees"),
    fetchTable<A>("availability"),
    supabase.from("app_settings").select("data, updated_at").eq("id", SETTINGS_ID).maybeSingle(),
  ]);
  if (settingsRes.error) throw settingsRes.error;
  return {
    projects,
    employees,
    availability,
    settings: (settingsRes.data?.data as S) ?? null,
    settingsUpdatedAt: settingsRes.data?.updated_at ?? null,
    empty: projects.length === 0 && employees.length === 0 && availability.length === 0,
  };
}

// ===== Rijgerichte opslag: alleen de echt gewijzigde regels =====
export async function upsertRows<T extends WithId>(table: SyncTable, items: T[]): Promise<T[]> {
  if (items.length === 0) return [];
  const rows = items.map((item) => ({
    id: item.id,
    data: item as unknown as NonNullable<Json>,
    updated_at: new Date().toISOString(),
  }));
  const { data, error } = await supabase.from(table).upsert(rows).select("id, data");
  if (error) throw error;
  return ((data ?? []) as Row[]).map((r) => ({ ...(r.data as T), id: r.id }));
}

export async function upsertRow<T extends WithId>(table: SyncTable, item: T): Promise<T> {
  const [row] = await upsertRows(table, [item]);
  return row ?? item;
}

/** Verwijdert rijen en geeft terug hoeveel er écht weg zijn (zonder recht verwijdert de database stil niets). */
export async function deleteRows(table: SyncTable, ids: string[]): Promise<number> {
  if (ids.length === 0) return 0;
  const { data, error } = await supabase.from(table).delete().in("id", ids).select("id");
  if (error) throw error;
  return data?.length ?? 0;
}

export async function deleteRow(table: SyncTable, id: string): Promise<void> {
  await deleteRows(table, [id]);
}

// ===== Planning: transactioneel met conflictcontrole en auditlog =====
export async function savePlanningRows<A extends WithId>(
  upserts: A[],
  deleteIds: string[] = [],
  actie = "planning_gewijzigd",
): Promise<void> {
  const { error } = await supabase.rpc("save_planning_rows", {
    _upserts: upserts.map((a) => ({ id: a.id, data: a as unknown as Json })) as unknown as Json,
    _delete_ids: deleteIds,
    _actie: actie,
  });
  if (error) throw error;
}

export async function setProjectStatusDb(projectId: string, status: string): Promise<void> {
  const { error } = await supabase.rpc("set_project_status", { _project_id: projectId, _status: status });
  if (error) throw error;
}

export async function archiveRecord(
  table: "projects" | "employees",
  recordId: string,
  archive: boolean,
): Promise<void> {
  const { error } = await supabase.rpc("archive_record", {
    _tabel: table,
    _record_id: recordId,
    _archiveren: archive,
  });
  if (error) throw error;
}

export async function bootstrapMyRole(): Promise<string | null> {
  const { data, error } = await supabase.rpc("bootstrap_my_role");
  if (error) throw error;
  return (data as string | null) ?? null;
}

// ===== Gebruikersbeheer (alleen beheerder) =====
export type AdminUser = {
  user_id: string;
  email: string;
  created_at: string;
  roles: AppRoleName[];
};
export type AppRoleName = import("./rechten").AppRole;

export async function adminListUsers(): Promise<AdminUser[]> {
  const { data, error } = await supabase.rpc("admin_list_users");
  if (error) throw error;
  return ((data ?? []) as AdminUser[]).map((u) => ({ ...u, roles: u.roles ?? [] }));
}

export async function adminSetUserRole(userId: string, role: AppRoleName): Promise<void> {
  const { error } = await supabase.rpc("admin_set_user_role", { _user_id: userId, _role: role });
  if (error) throw error;
}

// ===== Rechten per rol (tabel rol_rechten; alleen de beheerder mag wijzigen) =====
type LosseTabel = { from: (t: string) => any }; // eslint-disable-line @typescript-eslint/no-explicit-any
export async function loadRolRechten(): Promise<import("./rechten").RechtenPerRol> {
  const { data, error } = await (supabase as unknown as LosseTabel).from("rol_rechten").select("rol, rechten");
  if (error) throw error;
  const uit: import("./rechten").RechtenPerRol = {};
  for (const r of (data ?? []) as { rol: AppRoleName; rechten: import("./rechten").Rechten }[]) uit[r.rol] = r.rechten;
  return uit;
}
export async function slaRolRechtenOp(rol: AppRoleName, rechten: import("./rechten").Rechten): Promise<void> {
  const { error } = await (supabase as unknown as LosseTabel).from("rol_rechten")
    .upsert({ rol, rechten, updated_at: new Date().toISOString() }, { onConflict: "rol" });
  if (error) throw error;
}

// ===== Instellingen: atomair patchen, ook binnen geneste objecten =====
export async function patchSettings(
  changes: Record<string, unknown> = {},
  paths: SettingsPathPatch[] = [],
  expectedUpdatedAt?: string | null,
): Promise<Record<string, unknown> | null> {
  const { data, error } = await supabase.rpc("patch_app_settings", {
    _changes: changes as unknown as Json,
    _paths: paths as unknown as Json,
    _expected_updated_at: expectedUpdatedAt ?? undefined,
  });
  if (error) throw error;
  return (data as Record<string, unknown> | null) ?? null;
}

// ===== Geschiedenis (auditlog) =====
type AuditRij = { id: string; created_at: string; wie?: string | null; actor_id?: string | null; actie: string; tabel: string; record_id: string | null; oude_waarde: unknown; nieuwe_waarde: unknown };
const naarRegel = (r: AuditRij): GeschiedenisRegel => ({
  id: r.id, tijd: r.created_at, wie: r.wie ?? null, actie: r.actie, tabel: r.tabel,
  recordId: r.record_id, oud: r.oude_waarde, nieuw: r.nieuwe_waarde,
});
/** Leest de geschiedenis via de RPC (met e-mailadressen). Bestaat die nog niet, dan rechtstreeks uit het log. */
export async function loadGeschiedenis(opties: GeschiedenisOpties = {}): Promise<GeschiedenisRegel[]> {
  const limit = opties.limit ?? 300;
  const rpc = (supabase as unknown as { rpc: (fn: string, args: object) => PromiseLike<{ data: unknown; error: { code?: string; message: string } | null }> }).rpc;
  const { data, error } = await rpc.call(supabase, "lees_geschiedenis", {
    _limit: limit, _voor: opties.voor ?? null, _record_id: opties.recordId ?? null,
  });
  if (!error) return ((data ?? []) as AuditRij[]).map(naarRegel);
  if (error.code !== "PGRST202" && !/lees_geschiedenis/.test(error.message)) throw error;
  let q = supabase.from("audit_log").select("id, created_at, actor_id, actie, tabel, record_id, oude_waarde, nieuwe_waarde")
    .order("created_at", { ascending: false }).limit(limit);
  if (opties.voor) q = q.lt("created_at", opties.voor);
  const res = await q;
  if (res.error) throw res.error;
  return ((res.data ?? []) as AuditRij[]).map(naarRegel);
}

// ===== Projectgegevens (facturatietermijnen, notities) =====
export async function loadProjectMeta(projectId: string): Promise<ProjectMeta | null> {
  const { data, error } = await supabase
    .from("project_meta")
    .select("data")
    .eq("id", projectId)
    .maybeSingle();
  if (error) throw error;
  return (data?.data as unknown as ProjectMeta) ?? null;
}

/**
 * Eén gebundelde query voor alle zichtbare projectIds (IN-filter),
 * daarna client-side één Map. Nooit N losse reads.
 */
export async function loadProjectMetaBatch(projectIds: string[]): Promise<Map<string, ProjectMeta>> {
  const out = new Map<string, ProjectMeta>();
  if (!projectIds.length) return out;
  const { data, error } = await supabase
    .from("project_meta")
    .select("id, data")
    .in("id", projectIds);
  if (error) throw error;
  (data ?? []).forEach((row) => {
    if (row?.id) out.set(row.id as string, (row.data as unknown as ProjectMeta) ?? null as unknown as ProjectMeta);
  });
  return out;
}

export async function saveProjectMeta(projectId: string, meta: ProjectMeta): Promise<void> {
  const { error } = await supabase
    .from("project_meta")
    .upsert({ id: projectId, data: meta as unknown as NonNullable<Json>, updated_at: new Date().toISOString() });
  if (error) throw error;
}

// ===== Documenten per werk (echte bestandsopslag) =====
const DOC_BUCKET = "project-documents";

/** Welke van deze werken hebben documenten? Eén query voor een hele reeks werken. */
export async function projectenMetDocumenten(ids: string[]): Promise<Set<string>> {
  const uit = new Set<string>();
  if (!ids.length) return uit;
  const { data, error } = await supabase.from("project_documents").select("project_id").in("project_id", ids);
  if (error) throw error;
  (data ?? []).forEach((r: { project_id: string }) => uit.add(r.project_id));
  return uit;
}

export async function listProjectDocuments(projectId: string): Promise<ProjectDocument[]> {
  const { data, error } = await supabase
    .from("project_documents")
    .select("id, project_id, bestandsnaam, pad, mimetype, grootte, created_at")
    .eq("project_id", projectId)
    .order("created_at", { ascending: false });
  if (error) throw error;
  return (data ?? []) as ProjectDocument[];
}

export async function uploadProjectDocument(projectId: string, file: File): Promise<ProjectDocument> {
  const { data: userRes } = await supabase.auth.getUser();
  const uid = userRes.user?.id;
  if (!uid) throw new Error("Niet ingelogd");
  const path = `${projectId}/${Date.now()}-${file.name.replace(/[^\w.\-]+/g, "_")}`;
  const up = await supabase.storage.from(DOC_BUCKET).upload(path, file, { upsert: false });
  if (up.error) throw up.error;
  const { data, error } = await supabase
    .from("project_documents")
    .insert({
      project_id: projectId,
      bestandsnaam: file.name,
      pad: path,
      mimetype: file.type || null,
      grootte: file.size,
      uploader_id: uid,
    })
    .select("id, project_id, bestandsnaam, pad, mimetype, grootte, created_at")
    .single();
  if (error) {
    // registratie mislukt: bestand weer opruimen
    await supabase.storage.from(DOC_BUCKET).remove([path]);
    throw error;
  }
  return data as ProjectDocument;
}

export async function projectDocumentUrl(pad: string): Promise<string> {
  const { data, error } = await supabase.storage.from(DOC_BUCKET).createSignedUrl(pad, 60 * 10);
  if (error) throw error;
  return data.signedUrl;
}

/** Dubbel werk samenvoegen: documenten en taken van het ene werk naar het andere verplaatsen. */
export async function verplaatsWerkgegevens(van: string, naar: string): Promise<void> {
  const docs = await supabase.from("project_documents").update({ project_id: naar }).eq("project_id", van);
  if (docs.error) throw docs.error;
  const taken = await supabase.from("project_taken").update({ project_id: naar }).eq("project_id", van);
  if (taken.error) throw taken.error;
}

export async function deleteProjectDocument(doc: ProjectDocument): Promise<void> {
  const { error } = await supabase.from("project_documents").delete().eq("id", doc.id);
  if (error) throw error;
  await supabase.storage.from(DOC_BUCKET).remove([doc.pad]);
}

// ===== Persoonlijke notities (privé per ingelogde gebruiker) =====
export async function loadPersonalNotes(): Promise<PersonalNote[]> {
  const { data, error } = await supabase
    .from("personal_notes")
    .select("id, datum, tekst")
    .order("datum", { ascending: false });
  if (error) throw error;
  return (data ?? []) as PersonalNote[];
}

export async function savePersonalNote(ownerId: string, datum: string, tekst: string, id?: string): Promise<PersonalNote> {
  if (id) {
    const { data, error } = await supabase
      .from("personal_notes")
      .update({ datum, tekst })
      .eq("id", id)
      .select("id, datum, tekst")
      .single();
    if (error) throw error;
    return data as PersonalNote;
  }
  const { data, error } = await supabase
    .from("personal_notes")
    .insert({ owner_id: ownerId, datum, tekst })
    .select("id, datum, tekst")
    .single();
  if (error) throw error;
  return data as PersonalNote;
}

export async function deletePersonalNote(id: string): Promise<void> {
  const { error } = await supabase.from("personal_notes").delete().eq("id", id);
  if (error) throw error;
}

// ===== Taken per werk (Gantt-planning) =====
type TaakRow = {
  id: string; project_id: string;
  taaknaam: string; type: string; start: string | null; duur: number;
};

const TAAK_COLS = "id, project_id, taaknaam, type, start, duur";

function toTaak(r: TaakRow): Taak {
  return {
    id: r.id, projectId: r.project_id,
    taaknaam: r.taaknaam || "", type: r.type || "", start: r.start || "",
    duur: r.duur ?? 1,
  };
}

export async function listTaken(projectId: string): Promise<Taak[]> {
  const { data, error } = await supabase
    .from("project_taken").select(TAAK_COLS).eq("project_id", projectId)
    .order("start", { ascending: true, nullsFirst: false });
  if (error) throw error;
  return ((data ?? []) as TaakRow[]).map(toTaak);
}

/** Eén gebundelde leesactie voor meerdere werken (nooit N losse reads). */
export async function listTakenForProjects(projectIds: string[]): Promise<Map<string, Taak[]>> {
  const out = new Map<string, Taak[]>();
  if (!projectIds.length) return out;
  const { data, error } = await supabase
    .from("project_taken").select(TAAK_COLS).in("project_id", projectIds)
    .order("start", { ascending: true, nullsFirst: false });
  if (error) throw error;
  ((data ?? []) as TaakRow[]).forEach((r) => {
    const t = toTaak(r);
    const list = out.get(t.projectId);
    if (list) list.push(t);
    else out.set(t.projectId, [t]);
  });
  return out;
}

export async function saveTaak(taak: Taak): Promise<Taak> {
  const payload = {
    project_id: taak.projectId,
    taaknaam: taak.taaknaam, type: taak.type, start: taak.start || null,
    duur: taak.duur,
  };
  const q = taak.id
    ? supabase.from("project_taken").update(payload).eq("id", taak.id).select(TAAK_COLS).single()
    : supabase.from("project_taken").insert(payload).select(TAAK_COLS).single();
  const { data, error } = await q;
  if (error) throw error;
  return toTaak(data as TaakRow);
}

export async function deleteTaak(id: string): Promise<void> {
  const { error } = await supabase.from("project_taken").delete().eq("id", id);
  if (error) throw error;
}

// ===== Urenregistratie =====
type UrenRow = {
  id: string; employee_id: string; project_id: string | null; datum: string;
  start_tijd: string; eind_tijd: string; pauze_min: number; uren: number | string; opmerking: string;
  soort?: string; status?: string; beoordeeld_door_naam?: string | null; beoordeeld_op?: string | null;
};
// "*": werkt ook als de kolommen soort/status (nieuwere databasewijziging) nog niet bestaan
const UREN_COLS = "*";
// Bestaan de kolommen soort/status nog niet? Dan opslaan zonder die velden.
const kolomOntbreekt = (e: unknown) => /soort|status|beoordeeld/i.test(String((e as { message?: string })?.message ?? "")) && /column|kolom|schema cache/i.test(String((e as { message?: string })?.message ?? ""));
// De tabel "uren" staat (nog) niet in de gegenereerde typen
const urenTabel = () => (supabase as unknown as { from: (t: string) => ReturnType<typeof supabase.from> }).from("uren");
const naarUren = (r: UrenRow): UrenRegel => ({
  id: r.id, employeeId: r.employee_id, projectId: r.project_id, datum: r.datum,
  start: r.start_tijd, eind: r.eind_tijd, pauze: r.pauze_min ?? 0, uren: Number(r.uren) || 0, opmerking: r.opmerking || "",
  soort: (r.soort as UrenRegel["soort"]) || "werk", status: (r.status as UrenRegel["status"]) || "concept",
  beoordeeldDoor: r.beoordeeld_door_naam || undefined, beoordeeldOp: r.beoordeeld_op || undefined,
});

export async function loadUren(van: string, tot: string): Promise<UrenRegel[]> {
  const { data, error } = await urenTabel().select(UREN_COLS).gte("datum", van).lte("datum", tot)
    .order("datum", { ascending: true });
  if (error) throw error;
  return ((data ?? []) as unknown as UrenRow[]).map(naarUren);
}

export async function saveUren(r: UrenRegel): Promise<UrenRegel> {
  const basis = {
    employee_id: r.employeeId, project_id: r.projectId || null, datum: r.datum,
    start_tijd: r.start, eind_tijd: r.eind, pauze_min: r.pauze, uren: r.uren, opmerking: r.opmerking,
  };
  const extra = { soort: r.soort || "werk", status: r.status || "concept" };
  const doe = (payload: object) => r.id
    ? urenTabel().update(payload as never).eq("id", r.id).select(UREN_COLS).single()
    : urenTabel().insert(payload as never).select(UREN_COLS).single();
  let { data, error } = await doe({ ...basis, ...extra });
  if (error && kolomOntbreekt(error)) ({ data, error } = await doe(basis));
  if (error) throw error;
  return naarUren(data as unknown as UrenRow);
}

/** Status van uren wijzigen (indienen, goedkeuren, afkeuren). */
export async function zetUrenStatus(ids: string[], status: UrenStatus, door?: string): Promise<void> {
  if (!ids.length) return;
  const beoordeeld = status === "goedgekeurd" || status === "afgekeurd";
  const { error } = await urenTabel().update({ status, beoordeeld_door_naam: beoordeeld ? door || null : null, beoordeeld_op: beoordeeld ? new Date().toISOString() : null } as never).in("id", ids);
  if (error) throw kolomOntbreekt(error) ? new Error("Indienen en goedkeuren werkt pas na de databasewijziging voor de urenstatus.") : error;
}

export async function deleteUren(id: string): Promise<void> {
  const { error } = await urenTabel().delete().eq("id", id);
  if (error) throw error;
}

// ===== Gereedmeldingen (met foto) =====
const GEREED_BUCKET = "gereed-fotos";
type GereedRow = { id: string; soort?: string | null; employee_id: string; project_id: string; datum: string; foto_pad: string | null; opmerking: string; created_at: string };
const GEREED_COLS = "id, soort, employee_id, project_id, datum, foto_pad, opmerking, created_at";
// Oude database (zonder kolom "soort"): alles is dan een dagfoto
const GEREED_COLS_OUD = "id, employee_id, project_id, datum, foto_pad, opmerking, created_at";
const geenSoortKolom = (e: { message?: string; code?: string } | null) => !!e && (e.code === "42703" || /soort/.test(e.message || ""));
/** Bestaat de melding al (unieke sleutel)? Dan is hij eerder al goed aangekomen. */
export const isDubbeleMelding = (e: unknown) => (e as { code?: string } | null)?.code === "23505";
const gereedTabel = () => (supabase as unknown as { from: (t: string) => ReturnType<typeof supabase.from> }).from("werk_gereed");
const naarGereed = (r: GereedRow): GereedMelding => ({
  id: r.id, soort: r.soort === "gereed" ? "gereed" : "dag", employeeId: r.employee_id, projectId: r.project_id, datum: r.datum, fotoPad: r.foto_pad || "", opmerking: r.opmerking || "", tijd: r.created_at,
});

export async function loadGereed(van: string, tot: string): Promise<GereedMelding[]> {
  let { data, error } = await gereedTabel().select(GEREED_COLS).gte("datum", van).lte("datum", tot).order("created_at", { ascending: false });
  if (geenSoortKolom(error)) ({ data, error } = await gereedTabel().select(GEREED_COLS_OUD).gte("datum", van).lte("datum", tot).order("created_at", { ascending: false }));
  if (error) throw error;
  return ((data ?? []) as unknown as GereedRow[]).map(naarGereed);
}

/** Alle gereedmeldingen (het hele werk is klaar), ongeacht de datum. */
export async function loadWerkGereed(): Promise<GereedMelding[]> {
  const { data, error } = await gereedTabel().select(GEREED_COLS).eq("soort", "gereed").order("created_at", { ascending: false });
  if (geenSoortKolom(error)) return [];
  if (error) throw error;
  return ((data ?? []) as unknown as GereedRow[]).map(naarGereed);
}

export async function meldGereed(employeeId: string, projectId: string, datum: string, foto: Blob | null, opmerking: string, soort: GereedSoort = "dag"): Promise<GereedMelding> {
  const { data: u } = await supabase.auth.getUser();
  const uid = u.user?.id;
  if (!uid) throw new Error("Niet ingelogd");
  let pad: string | null = null;
  if (foto) {
    pad = `${uid}/${datum}-${projectId.replace(/[^A-Za-z0-9_-]/g, "_")}-${Date.now()}.jpg`;
    const up = await supabase.storage.from(GEREED_BUCKET).upload(pad, foto, { contentType: "image/jpeg", upsert: false });
    if (up.error) throw up.error;
  }
  // Zonder .select(): wie als kantoor "bekijk als schilder" gebruikt, mag de rij niet altijd teruglezen
  const id = crypto.randomUUID();
  const rij = { id, soort, employee_id: employeeId, project_id: projectId, datum, foto_pad: pad, opmerking };
  let { error } = await gereedTabel().insert(rij as never);
  if (geenSoortKolom(error) && soort === "dag") {
    const { soort: _weg, ...oud } = rij; // eslint-disable-line @typescript-eslint/no-unused-vars
    ({ error } = await gereedTabel().insert(oud as never));
  } else if (geenSoortKolom(error)) error = { ...error!, message: "Gereed melden kan pas als de database is bijgewerkt. Vraag het kantoor." };
  if (error) { if (pad) await supabase.storage.from(GEREED_BUCKET).remove([pad]); throw error; }
  return naarGereed({ ...rij, created_at: new Date().toISOString() });
}

export async function gereedFotoUrl(pad: string): Promise<string> {
  const { data, error } = await supabase.storage.from(GEREED_BUCKET).createSignedUrl(pad, 60 * 60);
  if (error) throw error;
  return data.signedUrl;
}

export async function intrekGereed(m: GereedMelding): Promise<void> {
  const { error } = await gereedTabel().delete().eq("id", m.id);
  if (error) throw error;
  if (m.fotoPad) await supabase.storage.from(GEREED_BUCKET).remove([m.fotoPad]);
}

// ===== Werkplan-PDF: opslaan en een downloadlink maken (30 dagen geldig) =====
export async function uploadWerkplanPdf(employeeId: string, bestandsnaam: string, pdf: Blob): Promise<string> {
  const pad = `werkplannen/${employeeId.replace(/[^A-Za-z0-9_-]/g, "_")}/${bestandsnaam}`;
  const up = await supabase.storage.from(DOC_BUCKET).upload(pad, pdf, { contentType: "application/pdf", upsert: true });
  if (up.error) throw up.error;
  const { data, error } = await supabase.storage.from(DOC_BUCKET).createSignedUrl(pad, 60 * 60 * 24 * 30);
  if (error) throw error;
  return data.signedUrl;
}

// ===== Feedback =====
type FeedbackRow = { id: string; tekst: string; pagina: string; auteur_id: string | null; auteur_naam: string; status: string; created_at: string };
const feedbackTabel = () => (supabase as unknown as { from: (t: string) => ReturnType<typeof supabase.from> }).from("feedback");
async function mijnId(): Promise<string | null> {
  const { data } = await supabase.auth.getUser();
  return data.user?.id ?? null;
}
const naarFeedback = (r: FeedbackRow, uid: string | null): FeedbackItem => ({
  id: r.id, tekst: r.tekst, pagina: r.pagina, auteur: r.auteur_naam || "", eigen: !!uid && r.auteur_id === uid,
  status: (r.status as FeedbackStatus) || "nieuw", tijd: r.created_at,
});

export async function loadFeedback(): Promise<FeedbackItem[]> {
  const uid = await mijnId();
  const { data, error } = await feedbackTabel().select("id, tekst, pagina, auteur_id, auteur_naam, status, created_at")
    .order("created_at", { ascending: false }).limit(300);
  if (error) throw error;
  return ((data ?? []) as unknown as FeedbackRow[]).map((r) => naarFeedback(r, uid));
}

export async function geefFeedback(tekst: string, pagina: string): Promise<FeedbackItem> {
  const { data: u } = await supabase.auth.getUser();
  const uid = u.user?.id ?? null;
  const naam = String(u.user?.user_metadata?.full_name || u.user?.email?.split("@")[0] || "");
  const { data, error } = await feedbackTabel().insert({ tekst, pagina, auteur_naam: naam } as never)
    .select("id, tekst, pagina, auteur_id, auteur_naam, status, created_at").single();
  if (error) throw error;
  return naarFeedback(data as unknown as FeedbackRow, uid);
}

export async function zetFeedbackStatus(id: string, status: FeedbackStatus): Promise<void> {
  const { error } = await feedbackTabel().update({ status } as never).eq("id", id);
  if (error) throw error;
}
