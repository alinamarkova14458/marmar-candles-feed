{
const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const dur = m => m >= 60 ? Math.floor(m / 60) + " h" + (m % 60 ? " " + m % 60 + " min" : "") : m + " min";
const drops = ["#e0705c", "#b84a5d", "#f2c6bd", "#7a3348", "#f6e3d8"];
const LV = ["Sv", "P", "O", "T", "C", "Pk", "S"];
// SEO texts per service page (static content lives with the site, prices come from the API)
const PAGE = {
  manikirs: ["Manikīrs ar gēla laku Imantā", "Rūpīga kutikulas kopšana, nagu forma un noturīga gēla laka līdz 3 nedēļām. Krāsu izvēlaties studijā no 120 toņiem."],
  pedikirs: ["Pedikīrs Imantā", "Pēdu un nagu kopšana, gēla laka. Piemērots arī pirms atvaļinājuma vai kāzām."],
  pieaudzesana: ["Nagu pieaudzēšana Rīgā, Imantā", "Garums un forma pēc jūsu izvēles, dabisks izskats, korekcija pēc 3–4 nedēļām."],
  nonemsana: ["Gēla lakas noņemšana Imantā", "Saudzīga noņemšana bez nagu bojāšanas un barojoša eļļa noslēgumā."],
};
let C = null, st = { s: null, d: null, t: null }, days = [];

const fmtTime = ms => new Intl.DateTimeFormat("lv-LV", { timeZone: C.tz, hour: "2-digit", minute: "2-digit" }).format(ms);
const key = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

$("drops").innerHTML = drops.map(c => `<svg viewBox="0 0 42 62"><rect x="13" y="0" width="16" height="18" rx="3" fill="#2a1620" opacity=".8"/><rect x="4" y="18" width="34" height="42" rx="10" fill="${c}"/><rect x="9" y="23" width="6" height="26" rx="3" fill="#fff" opacity=".35"/></svg>`).join("");
$("tiles").innerHTML = ["Manikīrs", "Pedikīrs", "Pieaudzēšana", "Nude toņi"].map((t, i) => `<div class="tile" style="background:linear-gradient(140deg,${drops[i]},${drops[(i + 3) % 5]})">Foto: ${t}</div>`).join("");

function press(box, attr, val) { box.querySelectorAll(".chip").forEach(b => b.setAttribute("aria-pressed", b.dataset[attr] === val)); }
function msg(t, err) { $("sumTxt").textContent = t; $("sumTxt").className = err ? "err" : ""; }
function sum() {
  const s = C.services.find(x => x.id === st.s), d = days.find(x => key(x) === st.d);
  msg(s ? `${s.name}${d ? ", " + d.getDate() + "." + (d.getMonth() + 1) + "." : ""}${st.t ? " " + fmtTime(st.t) : ""} · ${s.price} €` : "Izvēlieties pakalpojumu un laiku");
}

async function loadSlots() {
  if (!st.s || !st.d) { $("times").innerHTML = `<span class="note">${st.s ? "Izvēlieties dienu" : "Vispirms izvēlieties pakalpojumu"}</span>`; return; }
  $("times").innerHTML = `<span class="note">Ielādē…</span>`;
  const want = st.s + st.d;
  try {
    const r = await fetch(`/api/slots?service=${encodeURIComponent(st.s)}&date=${st.d}`).then(r => r.json());
    if (want !== st.s + st.d) return;
    $("times").innerHTML = r.slots?.length
      ? r.slots.map(ms => `<button type="button" class="chip" data-t="${ms}" aria-pressed="${st.t === ms}">${fmtTime(ms)}</button>`).join("")
      : `<span class="note">Šajā dienā brīvu laiku nav. Izvēlieties citu dienu.</span>`;
  } catch { $("times").innerHTML = `<span class="note err">Neizdevās ielādēt laikus. Mēģiniet vēlreiz.</span>`; }
}

function route() {
  const id = location.hash.slice(1), s = C?.services.find(x => x.id === id), pg = PAGE[id];
  $("svcPage").hidden = !s;
  if (!s) return;
  $("svcInner").innerHTML = `<div class="crumbs"><a href="#top">Sākums</a> › ${esc(s.name)}</div>
  <div class="grid2"><div><h2>${esc(pg ? pg[0] : s.name)}</h2><p>${esc(pg ? pg[1] : "")}</p>
  <p><b>${s.price} €</b> · ${dur(s.minutes)}</p><a class="btn" href="#pieraksts" id="bk">Pierakstīties uz šo pakalpojumu</a></div>
  <div><details open><summary>Cik ilgi turas?</summary><p>Parasti 2–3 nedēļas, atkarībā no nagiem un ikdienas darbiem.</p></details>
  <details><summary>Kā nokļūt?</summary><p>Studija Imantā, autostāvvieta pie mājas. Precīzu adresi nosūtām apstiprinājumā.</p></details></div></div>`;
  $("bk").addEventListener("click", () => { st.s = s.id; st.t = null; press($("svcChips"), "s", s.id); loadSlots(); sum(); });
  $("svcPage").scrollIntoView();
}

async function init() {
  C = await fetch("/api/config").then(r => r.json());
  $("demoBar").hidden = !C.demo;
  $("sumDep").textContent = C.deposit ? `Depozīts ${C.deposit} €` : "Bez priekšapmaksas";
  $("pay").textContent = C.deposit ? `Apmaksāt depozītu ${C.deposit} €` : "Pierakstīties";
  $("depNote").textContent = C.deposit ? `Depozītu ieskaita pakalpojuma cenā.${C.depositNewOnly ? " Pastāvīgām klientēm depozīts nav jāmaksā." : ""} Atcelt bez maksas var līdz ${C.cancelHours} h iepriekš.` : `Atcelt var līdz ${C.cancelHours} h iepriekš, saite būs e-pastā.`;
  $("svcChips").innerHTML = C.services.map(s => `<button type="button" class="chip" data-s="${esc(s.id)}" aria-pressed="false">${esc(s.name)}<small>${dur(s.minutes)} · ${s.price} €</small></button>`).join("");
  $("priceRows").innerHTML = C.services.map(s => `<tr><td><a href="#${esc(s.id)}">${esc(s.name)}</a></td><td class="n">${dur(s.minutes)}</td><td class="n">${s.price} €</td></tr>`).join("");
  const now = new Date();
  for (let i = 0; i <= C.horizonDays; i++) {
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + i);
    if (C.hours[d.getDay()]) days.push(d);
  }
  $("days").innerHTML = days.map(d => `<button type="button" class="chip" data-d="${key(d)}" aria-pressed="false">${LV[d.getDay()]}<small>${d.getDate()}.${d.getMonth() + 1}.</small></button>`).join("");
  loadSlots(); route();
}

$("svcChips").addEventListener("click", e => { const b = e.target.closest(".chip"); if (!b) return; st.s = b.dataset.s; st.t = null; press($("svcChips"), "s", st.s); loadSlots(); sum(); });
$("days").addEventListener("click", e => { const b = e.target.closest(".chip"); if (!b) return; st.d = b.dataset.d; st.t = null; press($("days"), "d", st.d); loadSlots(); sum(); });
$("times").addEventListener("click", e => { const b = e.target.closest(".chip"); if (!b) return; st.t = +b.dataset.t; press($("times"), "t", b.dataset.t); sum(); });

$("pay").addEventListener("click", async () => {
  const nm = $("nm").value.trim(), ph = $("ph").value.trim(), em = $("em").value.trim();
  const miss = [!st.s && "pakalpojumu", !st.d && "dienu", !st.t && "laiku", !nm && "vārdu", !ph && "tālruni", !em && "e-pastu"].filter(Boolean);
  if (miss.length) return msg("Lūdzu, norādiet: " + miss.join(", "), true);
  $("pay").disabled = true; msg("Rezervējam laiku…");
  try {
    const r = await fetch("/api/book", { method: "POST", headers: { "content-type": "application/json" },
      body: JSON.stringify({ service: st.s, date: st.d, start: st.t, name: nm, phone: ph, email: em }) });
    const j = await r.json();
    if (!r.ok) { msg(j.error || "Kļūda", true); if (r.status === 409) { st.t = null; loadSlots(); } return; }
    location.href = j.redirect;
  } catch { msg("Nav savienojuma. Mēģiniet vēlreiz.", true); }
  finally { $("pay").disabled = false; }
});

addEventListener("hashchange", route);
init().catch(() => msg("Neizdevās ielādēt pierakstu. Pārlādējiet lapu.", true));
}
