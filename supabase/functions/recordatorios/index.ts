// Función "recordatorios" de Supabase: manda las notificaciones al celular.
// - GET            -> devuelve la llave pública para suscribirse (la crea la primera vez).
// - POST {prueba}  -> con la sesión de la usuaria, le manda una notificación de prueba.
// - POST x-token   -> la llama el reloj (pg_cron) cada hora y avisa de los capítulos nuevos.
// Se crea en el panel de Supabase con "Verify JWT" desactivado (la función revisa todo sola).
import * as webpush from "jsr:@negrel/webpush@0.5.0";
import { createClient } from "npm:@supabase/supabase-js@2";

const secretKeys = (() => { try { return JSON.parse(Deno.env.get("SUPABASE_SECRET_KEYS") || "{}"); } catch { return {}; } })();
const adminKey = secretKeys.default || Object.values(secretKeys)[0] || Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
const db = createClient(Deno.env.get("SUPABASE_URL")!, adminKey as string, { auth: { persistSession: false } });

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-token",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
};
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...CORS, "Content-Type": "application/json" } });
const APP_URL = "https://dianaolayunca.github.io/manhwa-tracker/";

let server: webpush.ApplicationServer | null = null;
let publicKey = "";
async function setup() {
  if (server) return;
  const { data: cfg, error } = await db.from("push_config").select("vapid").eq("id", 1).single();
  if (error) throw error;
  let vapid = cfg?.vapid;
  if (!vapid) { // primera vez: se crean las llaves y se guardan (solo esta función puede leerlas)
    vapid = await webpush.exportVapidKeys(await webpush.generateVapidKeys({ extractable: true }));
    const { error: e2 } = await db.from("push_config").update({ vapid }).eq("id", 1);
    if (e2) throw e2;
  }
  const keys = await webpush.importVapidKeys(vapid, { extractable: false });
  server = await webpush.ApplicationServer.new({ contactInformation: APP_URL, vapidKeys: keys });
  publicKey = await webpush.exportApplicationServerKey(keys);
}

type Sub = { endpoint: string; user_id: string; sub: webpush.PushSubscription; tz: string | null; hora: number | null };
async function send(s: Sub, payload: Record<string, unknown>) {
  try {
    await server!.subscribe(s.sub).pushTextMessage(JSON.stringify(payload), { ttl: 6 * 3600 });
    return true;
  } catch (e) {
    if (e instanceof webpush.PushMessageError && e.isGone()) await db.from("push_subs").delete().eq("endpoint", s.endpoint);
    console.error("push", s.endpoint.slice(0, 40), String(e));
    return false;
  }
}

// Fecha y hora de la usuaria en su zona horaria.
function localParts(tz: string) {
  const f = new Intl.DateTimeFormat("en-CA", { timeZone: tz, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", hourCycle: "h23", weekday: "short" });
  const p = Object.fromEntries(f.formatToParts(new Date()).map((x) => [x.type, x.value]));
  const days = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  return { ymd: `${p.year}-${p.month}-${p.day}`, hour: +p.hour, weekday: days.indexOf(p.weekday) };
}
// Estado de una lectora en un título (el progreso es de cada una).
function statusOf(t: any, name: string) {
  const p = t.progress?.[name];
  if (p) return { status: p.status, at: p.at || t.updatedAt };
  if ("status" in t && (t.addedBy || t.updatedBy) === name) return { status: t.status, at: t.updatedAt };
  return { status: "pendiente", at: "" };
}
const list = (names: string[]) => names.length > 1 ? names.slice(0, -1).join(", ") + " y " + names.at(-1) : names[0];

async function remind(onlyUser?: string, test = false) {
  let q = db.from("push_subs").select("endpoint,user_id,sub,tz,hora");
  if (onlyUser) q = q.eq("user_id", onlyUser);
  const { data: subs, error } = await q;
  if (error) throw error;
  if (!subs?.length) return { sent: 0, subs: 0 };
  const { data: rows, error: e2 } = await db.from("titulos").select("id,data").eq("borrado", false);
  if (e2) throw e2;
  const people: Record<string, string> = {};
  const titles: any[] = [];
  for (const r of rows || []) {
    if (String(r.id).startsWith("persona:")) people[String(r.id).slice(8)] = r.data?.name;
    else if (r.data?.name) titles.push(r.data);
  }
  let sent = 0;
  for (const s of subs as Sub[]) {
    const tz = s.tz || "America/Lima";
    const now = localParts(tz);
    if (!test && now.hour !== (s.hora ?? 19)) continue; // una vez al día, a la hora que eligió
    const name = people[s.user_id] || "";
    const mine = titles.map((t) => ({ t, ...statusOf(t, name) }));
    const fresh = mine.filter(({ t, status }) => ["leyendo", "pausado", "terminado"].includes(status) &&
      ((t.dias || []).includes(now.weekday) || t.proxima === now.ymd)).map((x) => x.t.name);
    const week = Date.now() - 7 * 864e5;
    const waiting = now.weekday === 6 ? mine.filter(({ status, at }) => status === "leyendo" && at && Date.parse(at) < week).map((x) => x.t.name) : [];
    let payload: Record<string, unknown> | null = null;
    if (fresh.length) payload = { title: fresh.length === 1 ? "Hoy hay capítulo nuevo" : `Hoy se actualizan ${fresh.length} historias`, body: `${list(fresh.slice(0, 4))}${fresh.length > 4 ? " y más" : ""}. ¡A leer!`, tag: "nuevos-" + now.ymd };
    else if (waiting.length) payload = { title: "Te están esperando", body: `Hace más de una semana que no lees ${list(waiting.slice(0, 3))}.`, tag: "esperando-" + now.ymd };
    else if (test) payload = { title: "¡Las notificaciones funcionan!", body: "Te avisaremos los días en que salgan capítulos nuevos.", tag: "prueba" };
    if (payload && await send(s, { ...payload, url: APP_URL })) sent++;
  }
  return { sent, subs: subs.length };
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  try {
    await setup();
    if (req.method === "GET") return json({ publicKey });
    // El reloj de la base de datos manda la clave guardada en push_config.
    const token = req.headers.get("x-token");
    if (token) {
      const { data } = await db.from("push_config").select("token").eq("id", 1).single();
      if (!data || data.token !== token) return json({ error: "token" }, 401);
      return json(await remind());
    }
    // Prueba desde la app: solo a los aparatos de quien la pide.
    const jwt = (req.headers.get("authorization") || "").replace(/^Bearer\s+/i, "");
    const { data: u, error } = await db.auth.getUser(jwt);
    if (error || !u?.user) return json({ error: "sesion" }, 401);
    return json(await remind(u.user.id, true));
  } catch (e) {
    console.error(e);
    return json({ error: String((e as Error)?.message || e) }, 500);
  }
});
