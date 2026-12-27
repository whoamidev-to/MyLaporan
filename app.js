const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => [...document.querySelectorAll(selector)];
const dialog = $("#editorDialog");
let editorMode = "journal";
let editingId = null;

function uid() { return crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random()}`; }
function showToast(message) {
  const toast = $("#toast"); toast.textContent = message; toast.classList.add("show");
  setTimeout(() => toast.classList.remove("show"), 2300);
}
function escapeHTML(value = "") {
  return String(value).replace(/[&<>"']/g, char => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[char]));
}
function navigate(page) {
  $$(".page").forEach(el => el.classList.toggle("active", el.id === `page-${page}`));
  $$("[data-page]").forEach(el => el.classList.toggle("active", el.dataset.page === page));
  const titles = {home:"Beranda",journal:"Jurnal",notes:"Catatan",reports:"Laporan",vault:"Brankas"};
  $("#pageTitle").textContent = titles[page] || "MyLaporan";
  $("#pageEyebrow").textContent = page === "home" ? "RUANG KERJA PRIBADI" : "MYLAPORAN · " + titles[page].toUpperCase();
}
$$("[data-page]").forEach(button => button.addEventListener("click", () => navigate(button.dataset.page)));
$$("[data-go]").forEach(button => button.addEventListener("click", () => navigate(button.dataset.go)));

function openEditor(mode, item = null) {
  editorMode = mode; editingId = item?.id || null;
  $("#journalFields").hidden = mode !== "journal";
  $("#noteFields").hidden = mode !== "note";
  $("#reportFields").hidden = mode !== "report";
  $("#dialogTitle").textContent = (item ? "Edit " : "Tambah ") + ({journal:"jurnal",note:"catatan",report:"laporan"}[mode]);
  $("#dialogEyebrow").textContent = mode.toUpperCase();
  const form = $("#editorForm"); form.reset();
  if (mode === "journal" && item) {
    form.elements.title.value = item.title; form.elements.date.value = item.date; form.elements.description.value = item.description || "";
  } else if (mode === "note" && item) {
    form.elements.noteTitle.value = item.title; form.elements.category.value = item.category; form.elements.noteContent.value = item.content;
  }
  if (mode === "journal" && !item) form.elements.date.value = new Date().toISOString().slice(0,10);
  if (mode === "report") form.elements.reportMonth.value = new Date().toISOString().slice(0,7);
  dialog.showModal();
}
$("#addJournalBtn").addEventListener("click", () => openEditor("journal"));
$("#addNoteBtn").addEventListener("click", () => openEditor("note"));
$("#createReportBtn").addEventListener("click", () => openEditor("report"));
$("#closeDialog").addEventListener("click", () => dialog.close());
$("#cancelDialog").addEventListener("click", () => dialog.close());

$("#editorForm").addEventListener("submit", async (event) => {
  event.preventDefault();
  const form = event.currentTarget;
  const now = new Date().toISOString();
  try {
    if (editorMode === "journal") {
      const old = editingId ? (await dbGetAll("journals")).find(x => x.id === editingId) : null;
      await dbPut("journals", {id:editingId || uid(), title:form.elements.title.value.trim(), date:form.elements.date.value, description:form.elements.description.value.trim(), createdAt:old?.createdAt || now, updatedAt:now});
    } else if (editorMode === "note") {
      const old = editingId ? (await dbGetAll("notes")).find(x => x.id === editingId) : null;
      await dbPut("notes", {id:editingId || uid(), title:form.elements.noteTitle.value.trim(), category:form.elements.category.value, content:form.elements.noteContent.value.trim(), createdAt:old?.createdAt || now, updatedAt:now});
    } else {
      const month = form.elements.reportMonth.value;
      const journals = (await dbGetAll("journals")).filter(j => j.date.startsWith(month)).sort((a,b)=>a.date.localeCompare(b.date));
      const content = journals.map(j => `${j.date} — ${j.title}\n${j.description}`).join("\n\n");
      await dbPut("reports", {id:uid(),title:form.elements.reportTitle.value.trim(),month,content,journalIds:journals.map(j=>j.id),createdAt:now});
    }
    dialog.close(); await refreshAll(); showToast("Data berhasil disimpan di perangkat.");
  } catch (error) { console.error(error); showToast("Gagal menyimpan data."); }
});

async function renderJournals() {
  const query = ($("#journalSearch").value || "").toLowerCase();
  const month = $("#journalFilter").value;
  const items = (await dbGetAll("journals")).sort((a,b)=>b.date.localeCompare(a.date)).filter(x => (!month || x.date.startsWith(month)) && (`${x.title} ${x.description}`.toLowerCase().includes(query)));
  $("#journalList").innerHTML = items.length ? items.map(x => `<article class="item-card"><div><div class="item-meta">${escapeHTML(x.date)}</div><h3>${escapeHTML(x.title)}</h3><p>${escapeHTML(x.description)}</p></div><div class="item-actions"><button class="icon-btn" data-edit-journal="${x.id}">Edit</button><button class="icon-btn" data-delete-journal="${x.id}">Hapus</button></div></article>`).join("") : `<div class="empty-state">Belum ada jurnal yang cocok.</div>`;
  $$("[data-edit-journal]").forEach(b=>b.addEventListener("click",async()=>openEditor("journal",(await dbGetAll("journals")).find(x=>x.id===b.dataset.editJournal))));
  $$("[data-delete-journal]").forEach(b=>b.addEventListener("click",async()=>{if(confirm("Hapus jurnal ini?")){await dbDelete("journals",b.dataset.deleteJournal);refreshAll();}}));
}
async function renderNotes() {
  const q = ($("#noteSearch").value || "").toLowerCase();
  const items = (await dbGetAll("notes")).sort((a,b)=>b.createdAt.localeCompare(a.createdAt)).filter(x=>(x.title+" "+x.content+" "+x.category).toLowerCase().includes(q));
  $("#noteList").innerHTML = items.length ? items.map(x=>`<article class="item-card"><div><div class="item-meta">${escapeHTML(x.category)}</div><h3>${escapeHTML(x.title)}</h3><p>${escapeHTML(x.content)}</p></div><div class="item-actions"><button class="icon-btn" data-edit-note="${x.id}">Edit</button><button class="icon-btn" data-delete-note="${x.id}">Hapus</button></div></article>`).join("") : `<div class="empty-state">Belum ada catatan.</div>`;
  $$("[data-edit-note]").forEach(b=>b.addEventListener("click",async()=>openEditor("note",(await dbGetAll("notes")).find(x=>x.id===b.dataset.editNote))));
  $$("[data-delete-note]").forEach(b=>b.addEventListener("click",async()=>{if(confirm("Hapus catatan ini?")){await dbDelete("notes",b.dataset.deleteNote);refreshAll();}}));
}
async function renderReports() {
  const items = (await dbGetAll("reports")).sort((a,b)=>b.createdAt.localeCompare(a.createdAt));
  $("#reportList").innerHTML = items.length ? items.map(x=>`<article class="item-card"><div><div class="item-meta">Periode ${escapeHTML(x.month)}</div><h3>${escapeHTML(x.title)}</h3><p>${escapeHTML(x.content || "Tidak ada jurnal pada periode ini.")}</p></div><div class="item-actions"><button class="icon-btn" data-export-report="${x.id}">Unduh .txt</button><button class="icon-btn" data-delete-report="${x.id}">Hapus</button></div></article>`).join("") : `<div class="empty-state">Belum ada laporan. Buat laporan dari jurnal yang sudah tersimpan.</div>`;
  $$("[data-export-report]").forEach(b=>b.addEventListener("click",async()=>{const x=(await dbGetAll("reports")).find(r=>r.id===b.dataset.exportReport);downloadText(x.title+".txt",x.content);}));
  $$("[data-delete-report]").forEach(b=>b.addEventListener("click",async()=>{if(confirm("Hapus laporan ini?")){await dbDelete("reports",b.dataset.deleteReport);refreshAll();}}));
}
function downloadText(name, text) {
  const url = URL.createObjectURL(new Blob([text],{type:"text/plain;charset=utf-8"}));
  const a=document.createElement("a");a.href=url;a.download=name.replace(/[\\/:*?"<>|]/g,"_");a.click();URL.revokeObjectURL(url);
}
async function renderFiles() {
  const items = (await dbGetAll("files")).sort((a,b)=>b.createdAt.localeCompare(a.createdAt));
  $("#fileList").innerHTML = items.length ? items.map(x=>`<article class="item-card"><div><h3>${escapeHTML(x.name)}</h3><p>${(x.size/1024).toFixed(1)} KB · ${escapeHTML(x.type || "Berkas")}</p></div><div class="item-actions"><button class="icon-btn" data-download-file="${x.id}">Unduh</button><button class="icon-btn" data-delete-file="${x.id}">Hapus</button></div></article>`).join("") : `<div class="empty-state">Belum ada berkas di brankas.</div>`;
  $$("[data-download-file]").forEach(b=>b.addEventListener("click",async()=>{const x=(await dbGetAll("files")).find(f=>f.id===b.dataset.downloadFile);const url=URL.createObjectURL(x.blob);const a=document.createElement("a");a.href=url;a.download=x.name;a.click();URL.revokeObjectURL(url);}));
  $$("[data-delete-file]").forEach(b=>b.addEventListener("click",async()=>{if(confirm("Hapus berkas ini?")){await dbDelete("files",b.dataset.deleteFile);refreshAll();}}));
}
$("#fileInput").addEventListener("change",async e=>{for(const file of e.target.files){await dbPut("files",{id:uid(),name:file.name,type:file.type,size:file.size,blob:file,createdAt:new Date().toISOString()});}e.target.value="";await refreshAll();showToast("Berkas disimpan.");});
$("#journalSearch").addEventListener("input",renderJournals);
$("#journalFilter").addEventListener("change",renderJournals);
$("#noteSearch").addEventListener("input",renderNotes);

function localDateKey(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function renderDashboardCharts(journals, notes, reports, files) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const days = [];
  for (let offset = 6; offset >= 0; offset--) {
    const date = new Date(today);
    date.setDate(today.getDate() - offset);
    const key = localDateKey(date);
    const label = new Intl.DateTimeFormat("id-ID", { weekday: "short" }).format(date).replace(".", "");
    days.push({ key, label, count: journals.filter(item => item.date === key).length });
  }

  const totalThisWeek = days.reduce((sum, day) => sum + day.count, 0);
  $("#weeklyTotal").textContent = totalThisWeek;
  const maxValue = Math.max(4, ...days.map(day => day.count));
  const left = 42, right = 574, top = 20, bottom = 166;
  const xStep = (right - left) / 6;
  const points = days.map((day, index) => ({
    x: left + index * xStep,
    y: bottom - (day.count / maxValue) * (bottom - top),
    ...day
  }));
  let linePath = `M ${points[0].x} ${points[0].y}`;
  for (let index = 1; index < points.length; index++) {
    const previous = points[index - 1];
    const current = points[index];
    const middle = (previous.x + current.x) / 2;
    linePath += ` C ${middle} ${previous.y}, ${middle} ${current.y}, ${current.x} ${current.y}`;
  }
  const areaPath = `${linePath} L ${right} ${bottom} L ${left} ${bottom} Z`;
  const grid = [0, 1, 2, 3, 4].map(step => {
    const value = Math.round(maxValue * (4 - step) / 4);
    const y = top + step * ((bottom - top) / 4);
    return `<line class="chart-grid-line" x1="${left}" y1="${y}" x2="${right}" y2="${y}" />
      <text class="chart-axis-label" x="27" y="${y + 4}" text-anchor="end">${value}</text>`;
  }).join("");
  const labels = points.map(point => `<text class="chart-day-label" x="${point.x}" y="198" text-anchor="middle">${point.label}</text>`).join("");
  const markers = points.map(point => `<circle class="chart-point" cx="${point.x}" cy="${point.y}" r="4.5"><title>${point.label}: ${point.count} jurnal</title></circle>`).join("");
  $("#weeklyChart").innerHTML = `<defs><linearGradient id="chartFill" x1="0" x2="0" y1="0" y2="1"><stop offset="0%" stop-color="#8d63f6" stop-opacity=".28"/><stop offset="100%" stop-color="#8d63f6" stop-opacity="0"/></linearGradient></defs>${grid}<path class="chart-area" d="${areaPath}"/><path class="chart-line" d="${linePath}"/>${markers}${labels}`;

  if (totalThisWeek === 0) {
    $("#weeklyInsight").textContent = "Belum ada jurnal dalam 7 hari terakhir. Grafik akan bergerak otomatis saat kamu mencatat aktivitas.";
  } else {
    const busiest = [...days].sort((a, b) => b.count - a.count)[0];
    $("#weeklyInsight").textContent = `Aktivitas terbanyak: ${busiest.label}, dengan ${busiest.count} jurnal.`;
  }

  const categories = [
    { label: "Jurnal", count: journals.length, color: "#8050ec", id: "legendJournals" },
    { label: "Catatan", count: notes.length, color: "#38a4e8", id: "legendNotes" },
    { label: "Laporan", count: reports.length, color: "#ee72b7", id: "legendReports" },
    { label: "Berkas", count: files.length, color: "#f4ae55", id: "legendFiles" }
  ];
  const total = categories.reduce((sum, item) => sum + item.count, 0);
  $("#totalRecords").textContent = total;
  categories.forEach(item => { $("#" + item.id).textContent = item.count; });
  let current = 0;
  const segments = categories.map(item => {
    const start = current;
    current += total ? item.count / total * 100 : 0;
    return `${item.color} ${start}% ${current}%`;
  });
  $("#dataDonut").style.background = total
    ? `conic-gradient(${segments.join(",")})`
    : "conic-gradient(var(--line) 0% 100%)";
}

async function refreshAll() {
  const [journals,notes,reports,files] = await Promise.all([dbGetAll("journals"),dbGetAll("notes"),dbGetAll("reports"),dbGetAll("files")]);
  $("#statJournals").textContent=journals.length; $("#statNotes").textContent=notes.length; $("#statReports").textContent=reports.length;
  renderDashboardCharts(journals, notes, reports, files);
  const recent=[...journals.map(x=>({...x,kind:"Jurnal"})),...notes.map(x=>({...x,kind:"Catatan"}))].sort((a,b)=>(b.updatedAt||b.createdAt).localeCompare(a.updatedAt||a.createdAt)).slice(0,4);
  $("#recentActivity").innerHTML=recent.length?recent.map(x=>`<div class="item-card"><div><div class="item-meta">${x.kind} · ${escapeHTML(x.date || new Date(x.createdAt).toLocaleDateString("id-ID"))}</div><h3>${escapeHTML(x.title)}</h3><p>${escapeHTML(x.description || x.content || "")}</p></div></div>`).join(""):`<div class="empty-state">Belum ada aktivitas. Mulai dengan mencatat jurnal pertamamu.</div>`;
  await Promise.all([renderJournals(),renderNotes(),renderReports(),renderFiles()]);
}
$("#themeToggle").addEventListener("click",()=>{document.body.classList.toggle("dark");localStorage.setItem("mylaporan-theme",document.body.classList.contains("dark")?"dark":"light");});
$("#profileButton").addEventListener("click",()=>{const current=localStorage.getItem("mylaporan-name")||"Pengguna";const name=prompt("Nama yang ditampilkan:",current);if(name?.trim()){localStorage.setItem("mylaporan-name",name.trim());setProfile();}});
function setProfile(){const name=localStorage.getItem("mylaporan-name")||"Pengguna";$("#welcomeName").textContent=name;$("#profileButton").textContent=name.slice(0,1).toUpperCase();}
async function init(){if(localStorage.getItem("mylaporan-theme")==="dark")document.body.classList.add("dark");setProfile();await openDatabase();await refreshAll();if("serviceWorker" in navigator && location.protocol.startsWith("http"))navigator.serviceWorker.register("./service-worker.js").catch(console.warn);}
init().catch(err=>{console.error(err);showToast("Database tidak dapat dibuka di browser ini.");});
