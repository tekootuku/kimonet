/* =========================================================
   Kimo Network — pencatatan pelanggan, tunggakan & pembayaran WiFi
   Data disimpan HANYA di Google Spreadsheet (sinkron antar perangkat).
   Tidak ada localStorage/cache di browser: aplikasi butuh koneksi internet.
   ========================================================= */

/* ---------- Utilitas ---------- */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
const uid = () =>
  crypto.randomUUID
    ? crypto.randomUUID()
    : "id-" + Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
const esc = (v) =>
  String(v ?? "").replace(
    /[&<>"']/g,
    (m) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[m],
  );
const rpFmt = new Intl.NumberFormat("id-ID", {
  style: "currency",
  currency: "IDR",
  maximumFractionDigits: 0,
});
const rp = (n) => rpFmt.format(Number(n) || 0);
const pad2 = (n) => String(n).padStart(2, "0");
const todayISO = () => {
  const d = new Date();
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
};
const currentMonth = () => todayISO().slice(0, 7);
const monthLabel = (key) => {
  const [y, m] = key.split("-").map(Number);
  return new Date(y, m - 1, 1).toLocaleDateString("id-ID", { month: "long", year: "numeric" });
};
const monthShort = (key) => {
  const [y, m] = key.split("-").map(Number);
  return new Date(y, m - 1, 1).toLocaleDateString("id-ID", { month: "short" });
};
const dateLabel = (iso) => {
  if (!iso) return "—";
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y, m - 1, d).toLocaleDateString("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};
const shiftMonth = (key, delta) => {
  const [y, m] = key.split("-").map(Number);
  const d = new Date(y, m - 1 + delta, 1);
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}`;
};
const initials = (name) =>
  String(name || "?")
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0] || "")
    .join("")
    .toUpperCase() || "?";
const compactRp = (n) =>
  n >= 1000000
    ? (n / 1000000).toLocaleString("id-ID", { maximumFractionDigits: 1 }) + " jt"
    : n >= 1000
      ? Math.round(n / 1000) + " rb"
      : String(n);

/* ---------- Ikon ---------- */
const ICONS = {
  search:
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.4-3.4"/></svg>',
  edit: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>',
  trash:
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18"/><path d="M8 6V4h8v2"/><path d="M19 6l-1 14H6L5 6"/><path d="M10 11v6M14 11v6"/></svg>',
  users:
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M17 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9.5" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>',
  check:
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6 9 17l-5-5"/></svg>',
  alert:
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0Z"/><path d="M12 9v4M12 17h.01"/></svg>',
  wallet:
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12V7H5a2 2 0 0 1 0-4h14v4"/><path d="M3 5v14a2 2 0 0 0 2 2h16v-5"/><path d="M18 12a2 2 0 0 0 0 4h4v-4Z"/></svg>',
  receipt:
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M4 2v20l2-1 2 1 2-1 2 1 2-1 2 1 2-1 2 1V2l-2 1-2-1-2 1-2-1-2 1-2-1-2 1Z"/><path d="M8 7h8M8 11h8M8 15h5"/></svg>',
  print:
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9V2h12v7"/><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect x="6" y="14" width="12" height="8" rx="1"/></svg>',
  wifi: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.55a11 11 0 0 1 14 0"/><path d="M8.5 16.43a6 6 0 0 1 7 0"/><path d="M2 8.82a15 15 0 0 1 20 0"/><path d="M12 20h.01"/></svg>',
};

const PAKET_PRESETS = {
  "Home 10 Mbps": 175000,
  "Home 20 Mbps": 250000,
  "Home 30 Mbps": 325000,
  "Home 50 Mbps": 450000,
  "Home 100 Mbps": 650000,
};

/* ---------- State & penyimpanan ---------- */
function defaultState() {
  return {
    settings: {
      namaUsaha: "NetHome WiFi",
      alamat: "Jl. Raya Internet No. 1",
      telepon: "0812-0000-0000",
      footer: "Terima kasih telah menggunakan layanan kami.",
    },
    customers: [],
    payments: [],
  };
}

function seed(state) {
  const C = (nama, alamat, telepon, paket, biaya, tglPasang, jatuhTempo, status = "aktif") => ({
    id: uid(),
    nama,
    alamat,
    telepon,
    paket,
    biaya,
    tglPasang,
    jatuhTempo,
    status,
    catatan: "",
  });

  state.customers = [
    C(
      "Budi Santoso",
      "Jl. Melati No. 12, RT 03/RW 05",
      "0812-3456-7890",
      "Home 20 Mbps",
      250000,
      "2023-11-15",
      15,
    ),
    C(
      "Siti Aminah",
      "Jl. Kenanga No. 8, RT 01/RW 02",
      "0857-1122-3344",
      "Home 30 Mbps",
      325000,
      "2024-02-08",
      8,
    ),
    C(
      "Agus Setiawan",
      "Perum Griya Asri Blok C2",
      "0813-5566-7788",
      "Home 50 Mbps",
      450000,
      "2024-05-20",
      20,
    ),
    C(
      "Dewi Lestari",
      "Jl. Anggrek No. 45",
      "0821-9988-7766",
      "Home 10 Mbps",
      175000,
      "2024-08-02",
      2,
    ),
    C(
      "Rizky Pratama",
      "Jl. Mawar No. 19, RT 05/RW 07",
      "0819-2233-4455",
      "Home 20 Mbps",
      250000,
      "2025-01-10",
      10,
    ),
    C(
      "Hendra Wijaya",
      "Kos Melati Kamar 4",
      "0878-6677-8899",
      "Home 10 Mbps",
      175000,
      "2025-03-25",
      25,
      "nonaktif",
    ),
  ];

  const now = new Date();
  const pm = currentMonth();
  const months = [shiftMonth(pm, -2), shiftMonth(pm, -1)];
  const methods = ["Transfer", "Tunai", "QRIS"];

  state.customers.forEach((c, i) => {
    if (c.status !== "aktif") return;
    months.forEach((bulan, k) => {
      state.payments.push({
        id: uid(),
        customerId: c.id,
        bulan,
        tanggal: `${bulan}-${pad2(Math.min(c.jatuhTempo, 28))}`,
        jumlah: c.biaya,
        metode: methods[(i + k) % 3],
        catatan: "",
      });
    });
    if (i % 2 === 0) {
      state.payments.push({
        id: uid(),
        customerId: c.id,
        bulan: pm,
        tanggal: `${pm}-${pad2(Math.min(c.jatuhTempo, now.getDate(), 28))}`,
        jumlah: c.biaya,
        metode: methods[i % 3],
        catatan: "",
      });
    }
  });
}

// Data awal kosong; isi sebenarnya dimuat dari Spreadsheet oleh pullNow().
function loadState() {
  return defaultState();
}

/* ---------- Sinkron Google Spreadsheet ----------
   Mode 1: halaman ini dilayani langsung oleh Google Apps Script (disarankan) -> otomatis aktif.
   Mode 2: file ini di-host di tempat lain -> isi SYNC_URL dengan URL Web App (…/exec).   */
const SYNC_URL =
  "https://script.google.com/macros/s/AKfycbxqVQt_ZpZxoUpCE90aSzjGR0drTR-ZvNZUB4ZnC4Q-2tUtgFbLgmpI7bzyDWl6-M30ZQ/exec";
const hasGAS = () => typeof google !== "undefined" && google.script && google.script.run;
function syncEnabled() {
  return !!(hasGAS() || SYNC_URL);
}

function remote(action, payload) {
  return new Promise((resolve, reject) => {
    if (hasGAS()) {
      const r = google.script.run
        .withSuccessHandler((txt) => {
          try {
            const j = JSON.parse(txt);
            if (j && j.ok === false) reject(new Error(j.error || "Gagal"));
            else resolve(j);
          } catch (e) {
            reject(e);
          }
        })
        .withFailureHandler((e) => reject(new Error((e && e.message) || String(e))));
      if (action === "get") r.apiGet(sync.pin);
      else r.apiSave(sync.pin, JSON.stringify(payload));
    } else if (SYNC_URL) {
      const req =
        action === "get"
          ? fetch(SYNC_URL + "?action=get&pin=" + encodeURIComponent(sync.pin))
          : fetch(SYNC_URL, {
              method: "POST",
              headers: { "Content-Type": "text/plain;charset=utf-8" },
              body: JSON.stringify({ action: "save", pin: sync.pin, data: payload }),
            });
      req
        .then((r) => r.json())
        .then(
          (j) => (j && j.ok === false ? reject(new Error(j.error || "Gagal")) : resolve(j)),
          reject,
        );
    } else reject(new Error("Sinkron belum diatur"));
  });
}

const sync = {
  pin: "", // hanya di memori; diminta lagi setiap halaman dibuka
  status: syncEnabled() ? "syncing" : "off",
  dirty: false,
  ready: false,
  busy: false,
  timer: null,
  last: null,
  error: "",
};

function syncLabel() {
  if (sync.status === "off")
    return ["Spreadsheet belum diatur", "Isi SYNC_URL di js/app.js agar data bisa disimpan."];
  if (sync.status === "syncing") return ["Menyinkronkan…", "Menghubungkan ke Google Spreadsheet."];
  if (sync.status === "err")
    return ["Gagal sinkron", (sync.error || "Periksa koneksi") + " — ketuk untuk coba lagi."];
  return [
    "Tersinkron ✓",
    "Tersimpan di Google Spreadsheet" +
      (sync.last
        ? " · " + sync.last.toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" })
        : "") +
      ".",
  ];
}
function paintSync() {
  const [t, d] = syncLabel();
  const box = document.getElementById("syncBox");
  if (box) box.innerHTML = "<b>" + esc(t) + "</b>" + esc(d);
  const info = document.getElementById("syncInfo");
  if (info) info.textContent = t + " — " + d;
}
function setSync(status, err) {
  sync.status = status;
  sync.error = err || "";
  if (status === "ok") sync.last = new Date();
  paintSync();
}

// Kotak PIN: 6 digit tetap.
const PIN_LEN = 6;
function paintPin() {
  const inp = document.getElementById("lockPin");
  const box = document.getElementById("lockBoxes");
  if (!inp || !box) return;
  const reveal = document.getElementById("lockBoxWrap").classList.contains("reveal");
  const v = inp.value;
  const focused = document.activeElement === inp;
  box.innerHTML = Array.from({ length: PIN_LEN }, (_, k) => {
    const ch = v[k];
    const cls =
      "pin-box" +
      (ch ? " filled" : "") +
      (focused && k === Math.min(v.length, PIN_LEN - 1) ? " cur" : "");
    return `<span class="${cls}">${ch ? (reveal ? esc(ch) : "●") : ""}</span>`;
  }).join("");
}

function showLock(wrong) {
  let el = document.getElementById("lockScreen");
  if (!el) {
    document.getElementById("loadingScreen")?.remove();
    el = document.createElement("div");
    el.id = "lockScreen";
    el.className = "login";
    el.innerHTML = `
      <div class="login-shell">
        <aside class="login-hero">
          <div class="login-logo"><img src="${KIMO_LOGO_DATA}" alt="Kimo Network"></div>
          <h2>Kelola pelanggan WiFi<br>dengan rapi.</h2>
          <ul>
            <li><span></span>Tagihan &amp; tunggakan otomatis</li>
            <li><span></span>Kwitansi siap cetak &amp; bagikan</li>
            <li><span></span>Tersinkron di Google Spreadsheet</li>
          </ul>
        </aside>
        <form id="lockForm" class="login-form" autocomplete="off">
          <div class="login-logo login-logo-mobile"><img src="${KIMO_LOGO_DATA}" alt="Kimo Network"></div>
          <span class="login-badge">Panel Admin</span>
          <h1>Selamat datang kembali</h1>
          <p class="login-sub">Masukkan PIN admin untuk membuka data pelanggan.</p>
          <label class="login-label" for="lockPin">PIN</label>
          <div class="login-pin" id="lockBoxWrap">
            <input id="lockPin" type="password" inputmode="numeric" autocomplete="current-password" maxlength="6" aria-describedby="lockErr" aria-label="PIN admin">
            <div class="pin-boxes" id="lockBoxes" aria-hidden="true"></div>
            <button type="button" id="lockEye" class="login-eye" aria-label="Tampilkan PIN">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>
            </button>
          </div>
          <p id="lockErr" class="login-err" role="alert"></p>
          <button class="login-btn" id="lockBtn" type="submit"><span>Masuk</span></button>
          <p class="login-foot"><i></i>Data tersimpan di Google Spreadsheet</p>
        </form>
      </div>`;
    document.body.appendChild(el);
    const inp = el.querySelector("#lockPin");
    const wrap = el.querySelector("#lockBoxWrap");
    inp.addEventListener("input", () => {
      inp.value = inp.value.replace(/\D/g, "").slice(0, PIN_LEN);
      paintPin();
      // otomatis masuk setelah 6 digit terisi
      if (inp.value.length === PIN_LEN && !el.querySelector("#lockBtn").disabled)
        setTimeout(() => el.querySelector("form")?.requestSubmit(), 180);
    });
    inp.addEventListener("focus", paintPin);
    inp.addEventListener("blur", paintPin);
    inp.addEventListener("keyup", paintPin);
    el.querySelector("#lockEye").addEventListener("click", () => {
      const show = !wrap.classList.contains("reveal");
      wrap.classList.toggle("reveal", show);
      el.querySelector("#lockEye").classList.toggle("on", show);
      paintPin();
      inp.focus();
    });
    el.querySelector("form").addEventListener("submit", (e) => {
      e.preventDefault();
      if (inp.value.length < PIN_LEN) {
        showLock(false);
        el.querySelector("#lockErr").textContent = "PIN harus " + PIN_LEN + " digit.";
        return;
      }
      sync.pin = inp.value.trim();
      sync.busy = false;
      el.querySelector("#lockBtn").classList.add("loading");
      el.querySelector("#lockBtn").disabled = true;
      el.querySelector("#lockErr").textContent = "";
      pullNow();
    });
  }
  const form = el.querySelector("#lockForm");
  const btn = el.querySelector("#lockBtn");
  btn.classList.remove("loading");
  btn.disabled = false;
  el.querySelector("#lockErr").textContent = wrong ? "PIN salah, coba lagi." : "";
  const inp = el.querySelector("#lockPin");
  inp.value = "";
  paintPin();
  if (wrong) {
    form.classList.remove("shake");
    void form.offsetWidth;
    form.classList.add("shake");
  }
  setTimeout(() => inp.focus(), 30);
}
function hideLock() {
  ["lockScreen", "loadingScreen"].forEach((id) => document.getElementById(id)?.remove());
}

// Layar tunggu: mencegah data kosong terlihat/terubah sebelum Spreadsheet selesai dimuat.
function showLoading(errMsg) {
  document.getElementById("lockScreen")?.remove();
  let el = document.getElementById("loadingScreen");
  if (!el) {
    el = document.createElement("div");
    el.id = "loadingScreen";
    el.style.cssText =
      "position:fixed;inset:0;z-index:9998;display:flex;align-items:center;justify-content:center;padding:20px;background:var(--bg,#f3f3f0)";
    document.body.appendChild(el);
  }
  el.innerHTML = errMsg
    ? `<div class="card pad" style="max-width:340px;text-align:center">
        <p style="margin:0 0 6px"><b>Tidak bisa memuat data</b></p>
        <p class="muted small" style="margin:0 0 14px">${esc(errMsg)}. Periksa koneksi internet lalu coba lagi.</p>
        <button class="btn btn-primary" onclick="showLoading();pullNow()">Coba lagi</button>
      </div>`
    : `<p class="muted" style="font-weight:600">Memuat data dari Google Spreadsheet…</p>`;
}
function lockApp() {
  sync.pin = "";
  sync.ready = false;
  showLock(false);
}

async function pushNow() {
  if (!syncEnabled() || !sync.ready || sync.busy) return;
  sync.busy = true;
  sync.dirty = false;
  setSync("syncing");
  try {
    await remote("save", state);
    setSync("ok");
  } catch (e) {
    sync.dirty = true;
    setSync("err", e.message);
    if (e.message === "PIN_SALAH") showLock(true);
  } finally {
    sync.busy = false;
  }
  if (sync.dirty && sync.status !== "err") schedulePush();
}
function schedulePush() {
  if (!syncEnabled()) return;
  sync.dirty = true;
  clearTimeout(sync.timer);
  sync.timer = setTimeout(pushNow, 700);
}

async function pullNow(manual) {
  if (!syncEnabled() || sync.busy || (sync.dirty && sync.ready)) {
    if (manual) await pushNow();
    return;
  }
  sync.busy = true;
  setSync("syncing");
  try {
    const r = await remote("get");
    if (!r.initialized) {
      // Spreadsheet masih kosong: mulai dari data kosong dan simpan struktur awalnya
      sync.ready = true;
      sync.busy = false;
      hideLock();
      await pushNow();
      return;
    }
    state = {
      settings: { ...defaultState().settings, ...(r.settings || {}) },
      customers: Array.isArray(r.customers) ? r.customers : [],
      payments: Array.isArray(r.payments) ? r.payments : [],
    };
    sync.ready = true;
    setSync("ok");
    hideLock();
    if (
      !document.querySelector("#modal-root .overlay") &&
      !document.activeElement?.closest?.("#view form")
    )
      render(ui.view);
    if (manual) toast("Data diperbarui dari Spreadsheet");
  } catch (e) {
    setSync("err", e.message);
    if (e.message === "PIN_SALAH") showLock(!!sync.pin);
    else if (!sync.ready) showLoading(e.message);
  } finally {
    sync.busy = false;
  }
}

let state = loadState();
const ui = {
  view: "dashboard",
  searchCust: "",
  filterCust: "all",
  searchPay: "",
  payMonth: currentMonth(),
};

function save() {
  schedulePush();
}

/* ---------- Modal, konfirmasi, toast ---------- */
function openModal(html) {
  const root = $("#modal-root");
  root.innerHTML = `<div class="overlay"><div class="modal">${html}</div></div>`;
  const overlay = root.querySelector(".overlay");
  overlay.addEventListener("mousedown", (e) => {
    if (e.target === overlay) closeModal();
  });
  setTimeout(() => {
    const inp = root.querySelector("input:not([type=hidden]):not([type=file]), select, textarea");
    if (inp) inp.focus();
  }, 40);
}

function closeModal() {
  $("#modal-root").innerHTML = "";
}

function confirmDialog({ title, message, okText = "Ya", danger = true }) {
  return new Promise((resolve) => {
    const root = $("#modal-root");
    root.innerHTML = `<div class="overlay" data-confirm="1"><div class="modal modal-sm">
      <h2>${esc(title)}</h2>
      <p class="muted small" style="margin:8px 0 4px;line-height:1.6">${message}</p>
      <div class="modal-actions">
        <button class="btn btn-ghost" id="cfNo">Batal</button>
        <button class="btn ${danger ? "btn-danger" : "btn-primary"}" id="cfYes">${esc(okText)}</button>
      </div>
    </div></div>`;
    const done = (v) => {
      root.innerHTML = "";
      resolve(v);
    };
    $("#cfNo").onclick = () => done(false);
    $("#cfYes").onclick = () => done(true);
    root.querySelector(".overlay").addEventListener("mousedown", (e) => {
      if (e.target === e.currentTarget) done(false);
    });
  });
}

let toastTimer;
function toast(msg, type = "ok") {
  const t = $("#toast");
  t.innerHTML = `<div class="toast-item ${type}">${esc(msg)}</div>`;
  t.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove("show"), 2700);
}

document.addEventListener("keydown", (e) => {
  if (e.key !== "Escape") return;
  const overlay = $("#modal-root .overlay");
  if (!overlay) return;
  if (overlay.dataset.confirm === "1") {
    const no = $("#cfNo");
    if (no) no.click();
  } else closeModal();
});

/* ---------- Helper tampilan ---------- */
function statCard({ tone = "blue", icon, label, value, sub }) {
  return `<div class="stat card">
    <div class="stat-top"><span class="stat-icon ${tone}">${icon}</span><span class="stat-label">${label}</span></div>
    <div class="stat-value">${value}</div>
    <div class="stat-sub">${sub || ""}</div>
  </div>`;
}

function custCell(c) {
  return `<div class="cust">
    <div class="avatar">${esc(initials(c.nama))}</div>
    <div><div class="cust-name">${esc(c.nama)}</div><div class="cust-sub">${esc(c.telepon || "—")}</div></div>
  </div>`;
}

function filteredCustomers() {
  const q = ui.searchCust.toLowerCase().trim();
  return state.customers
    .filter((c) => {
      if (ui.filterCust !== "all" && c.status !== ui.filterCust) return false;
      if (!q) return true;
      return [c.nama, c.alamat, c.telepon, c.paket, c.catatan].join(" ").toLowerCase().includes(q);
    })
    .sort((a, b) => a.nama.localeCompare(b.nama, "id"));
}

/* ---------- Pelanggan ---------- */
function openCustomer(id) {
  const c = id ? state.customers.find((x) => x.id === id) : null;
  if (id && !c) return;
  const v = c || {
    nama: "",
    alamat: "",
    telepon: "",
    paket: "",
    biaya: "",
    tglPasang: todayISO(),
    jatuhTempo: 10,
    status: "aktif",
    catatan: "",
  };

  openModal(`
    <div class="modal-head">
      <div>
        <h2>${c ? "Ubah Pelanggan" : "Tambah Pelanggan"}</h2>
        <p class="muted small" style="margin:3px 0 0">Lengkapi data pelanggan layanan WiFi.</p>
      </div>
      <button class="icon-btn" onclick="closeModal()" aria-label="Tutup">✕</button>
    </div>
    <form id="custForm">
      <div class="form-grid">
        <label class="field span2"><span>Nama lengkap *</span>
          <input name="nama" required value="${esc(v.nama)}" placeholder="Contoh: Budi Santoso">
        </label>
        <label class="field"><span>Nomor HP / WhatsApp</span>
          <input name="telepon" value="${esc(v.telepon)}" placeholder="0812-3456-7890">
        </label>
        <label class="field"><span>Paket</span>
          <input name="paket" value="${esc(v.paket)}" placeholder="Home 20 Mbps" list="paketList">
        </label>
        <label class="field"><span>Biaya bulanan (Rp) *</span>
          <input name="biaya" type="number" min="0" step="1000" required value="${v.biaya === "" ? "" : esc(v.biaya)}" placeholder="250000">
        </label>
        <label class="field"><span>Tanggal pasang</span>
          <input name="tglPasang" type="date" value="${esc(v.tglPasang)}">
        </label>
        <label class="field"><span>Jatuh tempo</span>
          <select name="jatuhTempo">
            ${Array.from({ length: 28 }, (_, i) => i + 1)
              .map(
                (d) =>
                  `<option value="${d}" ${Number(v.jatuhTempo) === d ? "selected" : ""}>Tanggal ${d}</option>`,
              )
              .join("")}
          </select>
        </label>
        <label class="field"><span>Status</span>
          <select name="status">
            <option value="aktif" ${v.status === "aktif" ? "selected" : ""}>Aktif</option>
            <option value="nonaktif" ${v.status !== "aktif" ? "selected" : ""}>Nonaktif</option>
          </select>
        </label>
        <label class="field span2"><span>Alamat</span>
          <textarea name="alamat" rows="2" placeholder="Alamat pemasangan">${esc(v.alamat)}</textarea>
        </label>
        <label class="field span2"><span>Catatan</span>
          <input name="catatan" value="${esc(v.catatan)}" placeholder="Opsional, misal: nomor rumah / ODV">
        </label>
      </div>
      <datalist id="paketList">
        ${Object.entries(PAKET_PRESETS)
          .map(([nama, harga]) => `<option value="${nama}"></option>`)
          .join("")}
      </datalist>
      <div class="modal-actions">
        <button type="button" class="btn btn-ghost" onclick="closeModal()">Batal</button>
        <button type="submit" class="btn btn-primary">Simpan</button>
      </div>
    </form>
  `);

  const form = $("#custForm");
  const paketInp = form.elements.paket;
  const biayaInp = form.elements.biaya;
  paketInp.addEventListener("input", () => {
    const preset = PAKET_PRESETS[paketInp.value];
    if (preset && !biayaInp.value) biayaInp.value = preset;
  });
  form.addEventListener("submit", (e) => saveCustomer(e, id));
}

function saveCustomer(e, id) {
  e.preventDefault();
  const f = e.target;
  const data = {
    nama: f.nama.value.trim(),
    alamat: f.alamat.value.trim(),
    telepon: f.telepon.value.trim(),
    paket: f.paket.value.trim(),
    biaya: Math.max(0, Number(f.biaya.value) || 0),
    tglPasang: f.tglPasang.value || todayISO(),
    jatuhTempo: Math.min(28, Math.max(1, Number(f.jatuhTempo.value) || 10)),
    status: f.status.value,
    catatan: f.catatan.value.trim(),
  };
  if (!data.nama) {
    toast("Nama pelanggan wajib diisi", "err");
    return;
  }

  if (id) {
    const c = state.customers.find((x) => x.id === id);
    if (!c) return;
    Object.assign(c, data);
    toast("Data pelanggan diperbarui");
  } else {
    state.customers.push({ id: uid(), ...data });
    toast("Pelanggan baru ditambahkan");
  }
  save();
  closeModal();
  route();
}

async function deleteCustomer(id) {
  const c = state.customers.find((x) => x.id === id);
  if (!c) return;
  const ok = await confirmDialog({
    title: "Hapus pelanggan?",
    message: `Data <b>${esc(c.nama)}</b> beserta seluruh riwayat pembayarannya akan dihapus permanen.`,
    okText: "Hapus",
  });
  if (!ok) return;
  state.customers = state.customers.filter((x) => x.id !== id);
  state.payments = state.payments.filter((p) => p.customerId !== id);
  save();
  toast("Pelanggan dihapus");
  route();
}

/* ---------- Pembayaran: cicilan & pembayaran dua bulan ---------- */
function paymentTotal(customerId, bulan) {
  return state.payments
    .filter((p) => p.customerId === customerId && p.bulan === bulan)
    .reduce((sum, p) => sum + Number(p.jumlah || 0), 0);
}
function paymentStatus(customerId, bulan, biaya) {
  const paid = paymentTotal(customerId, bulan);
  const bill = Number(biaya || 0);
  return { paid, remaining: Math.max(0, bill - paid), complete: bill > 0 && paid >= bill };
}
/* Tunggakan hanya ditagih paling jauh 1 bulan sebelum bulan berjalan */
const oldestPayable = () => shiftMonth(currentMonth(), -1);
function previousUnpaidMonths(customer, beforeMonth = currentMonth()) {
  const end = beforeMonth;
  const start = String(customer.tglPasang || "").slice(0, 7);
  if (!/^\d{4}-\d{2}$/.test(start) || start >= end) return [];
  const months = [];
  let cursor = start > oldestPayable() ? start : oldestPayable();
  // Batasi rentang agar data lama/tanggal keliru tidak membuat proses terlalu berat.
  for (let i = 0; cursor < end && i < 60; i++, cursor = shiftMonth(cursor, 1)) {
    if (paymentStatus(customer.id, cursor, customer.biaya).remaining > 0) months.push(cursor);
  }
  return months;
}

/* Satu kali bayar bisa terbagi ke beberapa bulan: id = "<transaksi>.<urutan>" */
const trxKey = (id) => String(id).split(".")[0];
const trxEntries = (p) =>
  state.payments
    .filter((x) => trxKey(x.id) === trxKey(p.id))
    .sort((a, b) => a.bulan.localeCompare(b.bulan));
/* Pemasukan = uang yang diterima pada bulan itu (tanggal bayar), bukan periode tagihan */
const receivedIn = (m) =>
  state.payments.filter((p) => String(p.tanggal || p.bulan).slice(0, 7) === m);

/* Bagi nominal: tunggakan terlama -> bulan terpilih -> s/d bulan berjalan (tidak ada bayar di muka) */
function allocatePayment(c, bulan, amount, payOld) {
  const out = [];
  if (!(Number(c.biaya) > 0)) return out;
  const add = (m) => {
    const due = paymentStatus(c.id, m, c.biaya).remaining;
    const jumlah = Math.min(amount, due);
    if (jumlah > 0) {
      out.push({ bulan: m, jumlah, sisa: due - jumlah });
      amount -= jumlah;
    }
  };
  if (payOld) previousUnpaidMonths(c, bulan).forEach(add);
  for (
    let i = 0, m = bulan;
    amount > 0 && m <= currentMonth() && i < 120;
    i++, m = shiftMonth(m, 1)
  )
    add(m);
  return out;
}

function openArrearsPayment(customerId) {
  openPayment(customerId, currentMonth());
}

function openPayment(customerId, bulan = ui.payMonth || currentMonth()) {
  const c = state.customers.find((x) => x.id === customerId);
  if (!c) return;
  if (!(Number(c.biaya) > 0)) {
    toast("Biaya paket pelanggan belum diisi", "warn");
    return;
  }
  if (bulan < oldestPayable()) {
    toast("Tunggakan hanya bisa dibayar 1 bulan sebelumnya", "warn");
    return;
  }
  if (bulan > currentMonth()) {
    toast("Pembayaran bulan ke depan belum bisa dicatat", "warn");
    return;
  }
  const old = previousUnpaidMonths(c, bulan);
  const oldTotal = old.reduce((sum, m) => sum + paymentStatus(customerId, m, c.biaya).remaining, 0);
  const now = paymentStatus(customerId, bulan, c.biaya).remaining;
  const maxPay = allocatePayment(c, bulan, Number.MAX_SAFE_INTEGER, true).reduce(
    (sum, a) => sum + a.jumlah,
    0,
  );
  if (maxPay <= 0) {
    toast("Tagihan sampai bulan ini sudah lunas", "warn");
    return;
  }
  const quick = [];
  if (now > 0) quick.push([monthLabel(bulan), now]);
  if (oldTotal > 0) {
    quick.push(["Tunggakan lama", oldTotal]);
    if (now > 0) quick.push(["Semua", oldTotal + now]);
  }
  openModal(`
    <div class="modal-head"><div><h2>Catat Pembayaran</h2><p class="muted small" style="margin:3px 0 0">${esc(c.nama)} · ${monthLabel(bulan)}</p></div>
      <button class="icon-btn" onclick="closeModal()" aria-label="Tutup">✕</button></div>
    <form id="paymentForm">
      <div class="pay-choice" style="margin-bottom:14px"><span>Tagihan ${monthLabel(bulan)}: <b>${now > 0 ? rp(now) : "Lunas"}</b><br>Tunggakan bulan sebelumnya: <b>${oldTotal > 0 ? rp(oldTotal) + " (" + old.length + " bulan)" : "Tidak ada"}</b></span></div>
      <div class="form-grid">
        <label class="field"><span>Nominal diterima (Rp) *</span><input name="jumlah" id="payAmount" type="number" inputmode="numeric" min="1" step="1" required placeholder="Ketik uang yang dibayar"></label>
        <label class="field"><span>Tanggal bayar</span><input name="tanggal" type="date" required max="${todayISO()}" value="${todayISO()}"></label>
        <label class="field"><span>Metode</span><select name="metode"><option>Transfer</option><option>Tunai</option><option>QRIS</option><option>Lainnya</option></select></label>
        <label class="field"><span>Catatan</span><input name="catatan" placeholder="Contoh: titip bayar"></label>
      </div>
      <div style="display:flex;flex-wrap:wrap;gap:8px;margin-top:10px">${quick.map(([label, n]) => `<button type="button" class="btn btn-soft btn-sm" data-fill="${n}">${label}: ${rp(n)}</button>`).join("")}</div>
      ${oldTotal > 0 ? `<label class="pay-choice" style="margin-top:12px"><input type="checkbox" name="payOld" id="payOld" checked><span><b>Potong tunggakan lama dulu</b><br>Hapus centang jika uang ini bukan untuk tunggakan lama.</span></label>` : ""}
      <div class="pay-hint" id="payPreview" aria-live="polite" style="margin-top:12px"></div>
      <div class="modal-actions"><button type="button" class="btn btn-ghost" onclick="closeModal()">Batal</button>
        <button type="submit" class="btn btn-ghost">Simpan</button>
        <button type="submit" class="btn btn-primary" data-print="1">Simpan &amp; Unduh Foto</button></div>
    </form>`);
  const amount = $("#payAmount"),
    box = $("#payOld");
  const preview = () => {
    const nominal = Math.floor(Number(amount.value) || 0);
    const limit = allocatePayment(c, bulan, Number.MAX_SAFE_INTEGER, !!(box && box.checked)).reduce(
      (sum, a) => sum + a.jumlah,
      0,
    );
    amount.max = limit;
    if (nominal > limit) {
      $("#payPreview").innerHTML =
        `<b class="text-red">Nominal melebihi tagihan sampai bulan ini (maksimal ${rp(limit)}).</b>`;
      return;
    }
    const list = allocatePayment(c, bulan, nominal, !!(box && box.checked));
    $("#payPreview").innerHTML = list.length
      ? "<b>Pembagian pembayaran:</b><br>" +
        list
          .map(
            (a) =>
              `${monthLabel(a.bulan)}: ${rp(a.jumlah)} — ${a.sisa > 0 ? "sisa " + rp(a.sisa) : "lunas"}`,
          )
          .join("<br>")
      : "Isi nominal sesuai uang yang diterima. Kurang dari tagihan tercatat cicilan. Pembayaran bulan ke depan tidak diterima.";
  };
  amount.addEventListener("input", preview);
  if (box) box.addEventListener("change", preview);
  document.querySelectorAll("#paymentForm [data-fill]").forEach((b) =>
    b.addEventListener("click", () => {
      amount.value = b.dataset.fill;
      preview();
    }),
  );
  preview();
  $("#paymentForm").addEventListener("submit", (e) => submitPayment(e, customerId, bulan));
}
function submitPayment(e, customerId, bulan) {
  e.preventDefault();
  const f = e.target;
  const amount = Math.floor(Number(f.jumlah.value) || 0);
  if (amount <= 0) {
    toast("Jumlah pembayaran harus lebih dari 0", "err");
    return;
  }
  const c = state.customers.find((x) => x.id === customerId);
  if (!c) return;
  if (f.tanggal.value > todayISO()) {
    toast("Tanggal bayar tidak boleh di masa depan", "err");
    return;
  }
  const list = allocatePayment(c, bulan, amount, !!(f.payOld && f.payOld.checked));
  if (list.reduce((sum, a) => sum + a.jumlah, 0) !== amount) {
    toast("Nominal melebihi tagihan sampai bulan ini", "err");
    return;
  }
  const trx = uid();
  const added = list.map((a, i) => ({
    id: trx + "." + i,
    customerId,
    bulan: a.bulan,
    jumlah: a.jumlah,
    tanggal: f.tanggal.value || todayISO(),
    metode: f.metode.value,
    catatan: f.catatan.value.trim(),
    tipo: "cicilan",
  }));
  state.payments.push(...added);
  const shouldPrint = e.submitter && e.submitter.dataset.print === "1";
  save();
  closeModal();
  toast("Pembayaran " + rp(amount) + " tersimpan");
  route();
  if (shouldPrint) setTimeout(() => downloadReceiptImage(added[0].id), 180);
}

async function cancelPayment(customerId, bulan, paymentId) {
  const p = paymentId
    ? state.payments.find((x) => x.id === paymentId)
    : state.payments.find((x) => x.customerId === customerId && x.bulan === bulan);
  if (!p) return;
  const c = state.customers.find((x) => x.id === p.customerId);
  const parts = trxEntries(p);
  const total = parts.reduce((sum, x) => sum + Number(x.jumlah || 0), 0);
  const ok = await confirmDialog({
    title: "Batalkan pembayaran?",
    message: `Pembayaran ${esc(c ? c.nama : "pelanggan")} sebesar <b>${rp(total)}</b> untuk ${parts.map((x) => monthLabel(x.bulan)).join(", ")} akan dihapus.`,
    okText: "Batalkan pembayaran",
  });
  if (!ok) return;
  state.payments = state.payments.filter((x) => trxKey(x.id) !== trxKey(p.id));
  save();
  toast("Pembayaran dibatalkan");
  route();
}

/* ---------- Kuitansi foto PNG ---------- */
async function downloadReceiptImage(paymentId) {
  const p = state.payments.find((x) => x.id === paymentId);
  if (!p) return;
  const c = state.customers.find((x) => x.id === p.customerId);
  if (!c) return;
  const s = state.settings;
  const parts = trxEntries(p);
  const total = parts.reduce((sum, x) => sum + Number(x.jumlah || 0), 0);
  const multi = parts.length > 1;
  const periode = multi
    ? monthLabel(parts[0].bulan) + " – " + monthLabel(parts[parts.length - 1].bulan)
    : monthLabel(p.bulan);
  const status = paymentStatus(c.id, p.bulan, c.biaya);
  const FONT = '"Plus Jakarta Sans", "Segoe UI", Arial, sans-serif';
  try {
    await Promise.race([
      Promise.all([
        document.fonts.load('800 40px "Plus Jakarta Sans"'),
        document.fonts.load('500 26px "Plus Jakarta Sans"'),
      ]),
      new Promise((r) => setTimeout(r, 1200)),
    ]);
  } catch (e) {
    /* font opsional */
  }
  const logo = new Image();
  logo.src = KIMO_LOGO_DATA;
  try {
    await logo.decode();
  } catch (e) {
    /* logo opsional */
  }

  const rows = [
    ["Nama pelanggan", c.nama],
    ["Alamat", c.alamat || "—"],
    ["Paket internet", c.paket || "—"],
    ["Periode tagihan", periode],
    ["Metode pembayaran", p.metode || "—"],
  ];
  if (p.catatan) rows.push(["Keterangan", p.catatan]);
  const summary = multi
    ? parts.map((x) => {
        const st = paymentStatus(c.id, x.bulan, c.biaya);
        return [
          monthLabel(x.bulan),
          rp(x.jumlah) + (st.complete ? " · Lunas" : " · sisa " + rp(st.remaining)),
          st.complete ? "#12803f" : "#b45309",
        ];
      })
    : [
        ["Total tagihan", rp(c.biaya), "#171717"],
        ["Total terbayar bulan ini", rp(status.paid), "#171717"],
        [
          "Sisa tagihan",
          status.remaining > 0 ? rp(status.remaining) : "Lunas",
          status.remaining > 0 ? "#b45309" : "#12803f",
        ],
      ];

  const W = 1080,
    PADX = 80,
    ROW = 76;
  const top = 600,
    H = top + rows.length * ROW + 40 + summary.length * ROW + 250;
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");
  const rr = (x, y, w, h, r) => {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  };
  const fit = (text, maxW) => {
    text = String(text);
    if (ctx.measureText(text).width <= maxW) return text;
    while (text.length > 1 && ctx.measureText(text + "…").width > maxW) text = text.slice(0, -1);
    return text + "…";
  };

  // latar
  ctx.fillStyle = "#f2f2ee";
  ctx.fillRect(0, 0, W, H);
  const glow = ctx.createRadialGradient(W, 0, 0, W, 0, 700);
  glow.addColorStop(0, "rgba(255,200,30,.38)");
  glow.addColorStop(1, "rgba(255,200,30,0)");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, W, H);
  // kartu
  ctx.save();
  ctx.shadowColor = "rgba(17,17,17,.16)";
  ctx.shadowBlur = 50;
  ctx.shadowOffsetY = 18;
  ctx.fillStyle = "#fff";
  rr(40, 40, W - 80, H - 80, 48);
  ctx.fill();
  ctx.restore();

  // header
  if (logo.naturalWidth) {
    const lh = 118,
      lw = (lh * logo.naturalWidth) / logo.naturalHeight;
    ctx.drawImage(logo, PADX - 10, 78, lw, lh);
  }
  ctx.textAlign = "right";
  ctx.fillStyle = "#77746b";
  ctx.font = `700 22px ${FONT}`;
  ctx.fillText("BUKTI PEMBAYARAN", W - PADX, 112);
  ctx.fillStyle = "#111";
  ctx.font = `800 30px ${FONT}`;
  ctx.fillText(
    "KW-" + p.bulan.replace("-", "") + "-" + c.id.slice(0, 5).toUpperCase(),
    W - PADX,
    156,
  );
  ctx.fillStyle = "#77746b";
  ctx.font = `500 24px ${FONT}`;
  ctx.fillText(dateLabel(p.tanggal), W - PADX, 194);
  ctx.textAlign = "left";

  // status
  const lunas = parts.every((x) => paymentStatus(c.id, x.bulan, c.biaya).complete);
  const label = lunas ? "LUNAS" : "CICILAN";
  ctx.font = `800 22px ${FONT}`;
  const pw = ctx.measureText(label).width + 78;
  ctx.fillStyle = lunas ? "#e3f6ea" : "#fff0c2";
  rr(PADX, 238, pw, 54, 27);
  ctx.fill();
  ctx.fillStyle = lunas ? "#12803f" : "#9a5b00";
  ctx.beginPath();
  ctx.arc(PADX + 30, 265, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillText(label, PADX + 52, 273);

  // blok nominal
  const by = 330,
    bh = 220;
  ctx.save();
  rr(PADX, by, W - PADX * 2, bh, 40);
  ctx.clip();
  ctx.fillStyle = "#111";
  ctx.fillRect(PADX, by, W - PADX * 2, bh);
  const g2 = ctx.createRadialGradient(W - PADX, by, 0, W - PADX, by, 360);
  g2.addColorStop(0, "rgba(255,200,30,.55)");
  g2.addColorStop(1, "rgba(255,200,30,0)");
  ctx.fillStyle = g2;
  ctx.fillRect(PADX, by, W - PADX * 2, bh);
  ctx.restore();
  ctx.fillStyle = "#b9b7ad";
  ctx.font = `600 26px ${FONT}`;
  ctx.fillText("Jumlah dibayarkan", PADX + 44, by + 64);
  ctx.fillStyle = "#ffc81e";
  ctx.font = `800 82px ${FONT}`;
  ctx.fillText(rp(total), PADX + 44, by + 150);
  ctx.fillStyle = "#8f8d83";
  ctx.font = `500 22px ${FONT}`;
  ctx.fillText("Periode " + periode, PADX + 44, by + 192);

  // rincian
  let y = top;
  const line = (yy) => {
    ctx.strokeStyle = "#efeee8";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(PADX, yy);
    ctx.lineTo(W - PADX, yy);
    ctx.stroke();
  };
  rows.forEach(([k, v]) => {
    ctx.textAlign = "left";
    ctx.fillStyle = "#77746b";
    ctx.font = `500 25px ${FONT}`;
    ctx.fillText(k, PADX, y + 46);
    ctx.textAlign = "right";
    ctx.fillStyle = "#171717";
    ctx.font = `700 26px ${FONT}`;
    ctx.fillText(fit(v, 560), W - PADX, y + 46);
    y += ROW;
    line(y);
  });
  y += 40;
  ctx.fillStyle = "#faf8ef";
  rr(PADX - 24, y - 20, W - PADX * 2 + 48, summary.length * ROW + 40, 30);
  ctx.fill();
  summary.forEach(([k, v, col], i) => {
    ctx.textAlign = "left";
    ctx.fillStyle = "#77746b";
    ctx.font = `500 25px ${FONT}`;
    ctx.fillText(k, PADX, y + 50);
    ctx.textAlign = "right";
    ctx.fillStyle = col;
    ctx.font = `800 28px ${FONT}`;
    ctx.fillText(v, W - PADX, y + 50);
    y += ROW;
  });

  // footer
  ctx.textAlign = "center";
  y += 62;
  ctx.fillStyle = "#111";
  ctx.font = `800 26px ${FONT}`;
  ctx.fillText(
    String(s.footer || "Terima kasih telah melakukan pembayaran.").slice(0, 70),
    W / 2,
    y,
  );
  const contact = [s.alamat, s.telepon].filter(Boolean).join("  ·  ");
  if (contact) {
    ctx.fillStyle = "#77746b";
    ctx.font = `500 21px ${FONT}`;
    ctx.fillText(fit(contact, W - 240), W / 2, y + 40);
  }
  // aksen bawah
  ctx.save();
  rr(40, 40, W - 80, H - 80, 48);
  ctx.clip();
  ctx.fillStyle = "#ffc81e";
  ctx.fillRect(40, H - 40 - 16, W - 80, 16);
  ctx.restore();
  ctx.textAlign = "left";

  canvas.toBlob((blob) => {
    if (!blob) {
      toast("Gagal membuat foto kuitansi", "err");
      return;
    }
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `bukti-bayar-${c.nama.replace(/[^a-z0-9]+/gi, "-")}-${p.bulan}.png`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1500);
    toast("Foto bukti pembayaran PNG berhasil dibuat");
  }, "image/png");
}
function printReceipt(paymentId) {
  downloadReceiptImage(paymentId);
}

/* ---------- Backup / ekspor / impor ---------- */
function downloadFile(name, content, type = "application/json") {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

function backupJSON() {
  const payload = {
    app: "Kimo Network",
    version: 1,
    exportedAt: new Date().toISOString(),
    settings: state.settings,
    customers: state.customers,
    payments: state.payments,
  };
  downloadFile(`backup-kimo-network-${todayISO()}.json`, JSON.stringify(payload, null, 2));
  toast("Backup berhasil diunduh");
}

function exportCSV() {
  if (!state.customers.length) {
    toast("Belum ada data pelanggan untuk diekspor", "warn");
    return;
  }
  const rows = [
    [
      "Nama",
      "Alamat",
      "Telepon",
      "Paket",
      "Biaya Bulanan",
      "Tanggal Pasang",
      "Jatuh Tempo",
      "Status",
      "Catatan",
    ],
  ];
  state.customers.forEach((c) =>
    rows.push([
      c.nama,
      c.alamat,
      c.telepon,
      c.paket,
      c.biaya,
      c.tglPasang,
      c.jatuhTempo,
      c.status,
      c.catatan,
    ]),
  );
  const csv = rows
    .map((r) => r.map((v) => `"${String(v ?? "").replace(/"/g, '""')}"`).join(","))
    .join("\r\n");
  downloadFile(`pelanggan-wifi-${todayISO()}.csv`, "\uFEFF" + csv, "text/csv;charset=utf-8");
  toast("Data pelanggan diekspor ke CSV");
}

function importBackup(file) {
  if (!file) return;
  const reader = new FileReader();
  reader.onload = async () => {
    try {
      const data = JSON.parse(reader.result);
      if (!data || !Array.isArray(data.customers)) throw new Error("format tidak valid");
      const ok = await confirmDialog({
        title: "Pulihkan data backup?",
        message: "Seluruh data saat ini akan diganti dengan data dari file backup. Lanjutkan?",
        okText: "Pulihkan",
        danger: false,
      });
      if (!ok) return;
      state = {
        settings: { ...defaultState().settings, ...(data.settings || {}) },
        customers: data.customers,
        payments: Array.isArray(data.payments) ? data.payments : [],
      };
      save();
      toast("Data backup berhasil dipulihkan");
      route();
    } catch (err) {
      toast("File backup tidak valid", "err");
    }
  };
  reader.readAsText(file);
}

async function resetData() {
  const ok = await confirmDialog({
    title: "Reset semua data?",
    message:
      "Semua pelanggan, pembayaran, dan riwayat akan dihapus. Identitas usaha tetap disimpan. Tindakan ini tidak bisa dibatalkan.",
    okText: "Reset data",
  });
  if (!ok) return;
  state = { ...state, customers: [], payments: [] };
  save();
  toast("Semua data pelanggan dan pembayaran dihapus");
  route();
}

async function loadDemo() {
  if (state.customers.length) {
    const ok = await confirmDialog({
      title: "Ganti dengan data contoh?",
      message: "Data pelanggan dan pembayaran saat ini akan diganti dengan data contoh.",
      okText: "Muat data contoh",
      danger: false,
    });
    if (!ok) return;
  }
  state = { ...state, customers: [], payments: [] };
  seed(state);
  save();
  toast("Data contoh berhasil dimuat");
  route();
}

/* ---------- Halaman: Dashboard ---------- */
function dashboardHTML() {
  const pm = currentMonth();
  if (!state.customers.length) {
    return `<div class="page-head"><div class="dashboard-heading"><div><h1>Dashboard</h1><p class="sub">Selamat datang di panel pengelolaan pelanggan WiFi.</p></div></div></div>
      <div class="card empty-state">
        <div class="empty-icon">${ICONS.wifi}</div>
        <h2>Belum ada pelanggan</h2>
        <p class="muted">Mulai dengan menambahkan pelanggan WiFi pertama Anda, atau muat data contoh untuk mencoba.</p>
        <div class="empty-actions">
          <button class="btn btn-primary" onclick="openCustomer()">+ Tambah Pelanggan</button>
          <button class="btn btn-ghost" onclick="loadDemo()">Muat data contoh</button>
        </div>
      </div>`;
  }

  const active = state.customers.filter((c) => c.status === "aktif");
  const paidIds = new Set(
    active.filter((c) => paymentStatus(c.id, pm, c.biaya).complete).map((c) => c.id),
  );
  const unpaid = active
    .filter((c) => !paidIds.has(c.id))
    .sort((a, b) => a.jatuhTempo - b.jatuhTempo);
  const collected = receivedIn(pm).reduce((s, p) => s + Number(p.jumlah || 0), 0);
  const target = active.reduce((s, c) => s + Number(c.biaya || 0), 0);
  const outstanding = unpaid.reduce((s, c) => s + paymentStatus(c.id, pm, c.biaya).remaining, 0);
  const paidCount = active.length - unpaid.length;

  const months = [];
  for (let i = 5; i >= 0; i--) months.push(shiftMonth(pm, -i));
  const revenue = months.map((m) => receivedIn(m).reduce((s, p) => s + Number(p.jumlah || 0), 0));
  const maxRev = Math.max(1, ...revenue);

  const recent = [...state.payments]
    .sort((a, b) => String(b.tanggal || "").localeCompare(String(a.tanggal || "")))
    .slice(0, 5);

  return `
    <div class="page-head">
      <div class="dashboard-heading"><div><h1>Dashboard</h1><p class="sub">Ringkasan layanan WiFi Anda — ${monthLabel(pm)}.</p></div></div>
      <div class="head-actions">
        <button class="btn btn-ghost" onclick="location.hash='#/pembayaran'">Lihat tagihan</button>
        <button class="btn btn-primary" onclick="openCustomer()">+ Tambah Pelanggan</button>
      </div>
    </div>

    <div class="stat-grid">
      ${statCard({ tone: "blue", icon: ICONS.users, label: "Total Pelanggan", value: state.customers.length, sub: `${active.length} aktif · ${state.customers.length - active.length} nonaktif` })}
      ${statCard({ tone: "green", icon: ICONS.wallet, label: "Pemasukan " + monthLabel(pm), value: rp(collected), sub: `${paidCount} dari ${active.length} pelanggan sudah bayar` })}
      ${statCard({ tone: "amber", icon: ICONS.alert, label: "Belum Bayar", value: unpaid.length + " pelanggan", sub: `Tunggakan ${rp(outstanding)}` })}
      ${statCard({ tone: "blue", icon: ICONS.receipt, label: "Target Bulanan", value: rp(target), sub: "Total tagihan pelanggan aktif" })}
    </div>

    <div class="grid-2">
      <div class="card pad">
        <div class="card-head">
          <h3>Tagihan Bulan Ini</h3>
          <span class="badge ${unpaid.length ? "amber" : "green"}">${unpaid.length ? unpaid.length + " belum bayar" : "Semua lunas"}</span>
        </div>
        ${
          unpaid.length
            ? `<div class="list">
          ${unpaid
            .slice(0, 8)
            .map((c) => {
              const late = new Date().getDate() > Number(c.jatuhTempo);
              return `<div class="list-row">
              <div class="avatar">${esc(initials(c.nama))}</div>
              <div class="list-main">
                <div class="list-name">${esc(c.nama)}</div>
                <div class="list-meta">Jatuh tempo tgl ${c.jatuhTempo}${late ? ' · <span class="text-red">terlambat</span>' : ""}</div>
              </div>
              <div class="list-amt">${rp(paymentStatus(c.id, pm, c.biaya).remaining)}</div>
              <button class="btn btn-soft btn-sm" onclick="openPayment('${c.id}','${pm}')">Bayar</button>
            </div>`;
            })
            .join("")}
        </div>`
            : `<div class="mini-empty">${ICONS.check} Semua pelanggan aktif sudah membayar bulan ini.</div>`
        }
      </div>

      <div class="card pad">
        <div class="card-head"><h3>Pemasukan 6 Bulan</h3><span class="badge blue">${rp(collected)}</span></div>
        <div class="chart">
          ${months
            .map(
              (m, i) => `<div class="bar-col" title="${monthLabel(m)}: ${rp(revenue[i])}">
            <div class="bar-val">${revenue[i] ? compactRp(revenue[i]) : ""}</div>
            <div class="bar-track"><div class="bar" style="height:${revenue[i] ? Math.max(6, (revenue[i] / maxRev) * 100) : 2}%"></div></div>
            <div class="bar-label">${monthShort(m)}</div>
          </div>`,
            )
            .join("")}
        </div>
      </div>
    </div>

    <div class="card pad">
      <div class="card-head"><h3>Pembayaran Terbaru</h3><a href="#/pembayaran" class="link">Lihat semua</a></div>
      ${
        recent.length
          ? `<div class="list">
        ${recent
          .map((p) => {
            const c = state.customers.find((x) => x.id === p.customerId);
            if (!c) return "";
            return `<div class="list-row">
            <div class="avatar">${esc(initials(c.nama))}</div>
            <div class="list-main">
              <div class="list-name">${esc(c.nama)}</div>
              <div class="list-meta">${monthLabel(p.bulan)} · ${esc(p.metode || "—")} · ${dateLabel(p.tanggal)}</div>
            </div>
            <div class="list-amt" style="color:var(--green)">+ ${rp(p.jumlah)}</div>
            <button class="icon-btn" title="Unduh foto kuitansi" onclick="printReceipt('${p.id}')">${ICONS.print}</button>
          </div>`;
          })
          .join("")}
      </div>`
          : `<div class="mini-empty">Belum ada pembayaran tercatat.</div>`
      }
    </div>`;
}

/* ---------- Halaman: Pelanggan ---------- */
function customersHTML() {
  return `
    <div class="page-head">
      <div><h1>Pelanggan</h1><p class="sub">${state.customers.length} pelanggan terdaftar dalam layanan Anda.</p></div>
      <div class="head-actions">
        <button class="btn btn-ghost" onclick="exportCSV()">Ekspor CSV</button>
        <button class="btn btn-primary" onclick="openCustomer()">+ Tambah Pelanggan</button>
      </div>
    </div>

    <div class="toolbar card">
      <div class="search">
        ${ICONS.search}
        <input id="searchCust" class="input" placeholder="Cari nama, alamat, atau nomor HP..." value="${esc(ui.searchCust)}">
      </div>
      <select id="filterCust" class="input">
        <option value="all" ${ui.filterCust === "all" ? "selected" : ""}>Semua status</option>
        <option value="aktif" ${ui.filterCust === "aktif" ? "selected" : ""}>Aktif</option>
        <option value="nonaktif" ${ui.filterCust === "nonaktif" ? "selected" : ""}>Nonaktif</option>
      </select>
      <span class="muted small" id="custCount" style="margin-left:auto"></span>
    </div>

    <div class="card table-wrap">
      <table class="rt rt-cust">
        <thead><tr>
          <th>Pelanggan</th><th>Alamat</th><th>Paket</th><th>Biaya</th><th>Jatuh Tempo</th><th>Status</th><th style="text-align:right">Aksi</th>
        </tr></thead>
        <tbody id="custBody"></tbody>
      </table>
    </div>`;
}

function paintCustomers() {
  const body = $("#custBody");
  if (!body) return;
  const list = filteredCustomers();
  const count = $("#custCount");
  if (count) count.textContent = `${list.length} dari ${state.customers.length} pelanggan`;

  if (!list.length) {
    body.innerHTML = `<tr><td colspan="7"><div class="table-empty">${state.customers.length ? "Tidak ada pelanggan yang cocok dengan pencarian." : "Belum ada pelanggan. Klik “+ Tambah Pelanggan” untuk memulai."}</div></td></tr>`;
    return;
  }

  const pm = currentMonth();
  const paid = new Set(
    state.customers.filter((c) => paymentStatus(c.id, pm, c.biaya).complete).map((c) => c.id),
  );

  body.innerHTML = list
    .map(
      (c) => `
    <tr>
      <td class="c-cust">${custCell(c)}</td>
      <td class="c-addr"><div class="addr" title="${esc(c.alamat)}">${esc(c.alamat || "—")}</div></td>
      <td class="c-paket" data-label="Paket">${esc(c.paket || "—")}</td>
      <td class="num c-biaya" data-label="Biaya"><span class="amt">${rp(c.biaya)}</span></td>
      <td class="c-due" data-label="Jatuh tempo"><span class="due-day ${c.status === "aktif" && !paid.has(c.id) ? "warn" : ""}">Tgl ${c.jatuhTempo}</span></td>
      <td class="c-status"><span class="badge ${c.status === "aktif" ? "green" : ""}">${c.status === "aktif" ? "Aktif" : "Nonaktif"}</span></td>
      <td class="c-act"><div class="row-actions">
        <button class="icon-btn" title="Ubah data" onclick="openCustomer('${c.id}')">${ICONS.edit}<em>Ubah</em></button>
        <button class="icon-btn danger" title="Hapus" onclick="deleteCustomer('${c.id}')">${ICONS.trash}<em>Hapus</em></button>
      </div></td>
    </tr>`,
    )
    .join("");
}

function bindCustomers() {
  const s = $("#searchCust");
  if (s)
    s.addEventListener("input", (e) => {
      ui.searchCust = e.target.value;
      paintCustomers();
    });
  const f = $("#filterCust");
  if (f)
    f.addEventListener("change", (e) => {
      ui.filterCust = e.target.value;
      paintCustomers();
    });
}

/* ---------- Halaman: Pembayaran ---------- */
function paymentsHTML() {
  return `
    <div class="page-head">
      <div><h1>Pembayaran</h1><p class="sub">Catat pembayaran penuh, cicilan, atau tunggakan sampai bulan ini untuk pelanggan aktif.</p></div>
      <div class="head-actions">
        <input type="month" id="payMonth" max="${currentMonth()}" class="input" style="width:auto" value="${ui.payMonth}">
      </div>
    </div>

    <div class="stat-grid" id="paySummary"></div>

    <div class="toolbar card">
      <div class="search">
        ${ICONS.search}
        <input id="searchPay" class="input" placeholder="Cari nama atau paket pelanggan..." value="${esc(ui.searchPay)}">
      </div>
      <span class="muted small" id="payCount" style="margin-left:auto"></span>
    </div>

    <div class="card table-wrap">
      <table class="rt rt-pay">
        <thead><tr>
          <th>Pelanggan</th><th>Paket</th><th>Biaya</th><th>Jatuh Tempo</th><th>Status</th><th style="text-align:right">Aksi</th>
        </tr></thead>
        <tbody id="payBody"></tbody>
      </table>
    </div>
    <p class="muted small" style="margin:12px 2px 0">Hanya pelanggan berstatus aktif yang ditampilkan pada tagihan bulanan.</p>
    <div class="card pad" style="margin-top:16px">
      <div class="card-head"><h3>Riwayat Pembayaran</h3><span class="badge blue" id="histCount"></span></div>
      <div class="list" id="histList"></div>
    </div>`;
}

/* Semua pembayaran dari semua bulan, satu baris per transaksi */
function paintHistory() {
  const box = $("#histList");
  if (!box) return;
  const q = ui.searchPay.toLowerCase().trim(),
    seen = new Set(),
    rows = [];
  for (const p of state.payments) {
    if (seen.has(trxKey(p.id))) continue;
    seen.add(trxKey(p.id));
    const c = state.customers.find((x) => x.id === p.customerId);
    if (!c || (q && ![c.nama, c.paket, c.alamat, c.telepon].join(" ").toLowerCase().includes(q)))
      continue;
    const parts = trxEntries(p);
    rows.push({
      c,
      p: parts[0],
      parts,
      total: parts.reduce((sum, x) => sum + Number(x.jumlah || 0), 0),
    });
  }
  rows.sort((a, b) => String(b.p.tanggal || "").localeCompare(String(a.p.tanggal || "")));
  $("#histCount").textContent = rows.length + " transaksi";
  box.innerHTML = rows.length
    ? rows
        .map(
          (r) => `<div class="list-row hist-row">
      <div class="list-main"><div class="list-name">${esc(r.c.nama)}</div>
        <div class="list-meta" style="white-space:normal">Dibayar ${dateLabel(r.p.tanggal)} · untuk ${r.parts.map((x) => monthLabel(x.bulan)).join(", ")} · ${esc(r.p.metode || "—")}</div></div>
      <div class="list-amt">${rp(r.total)}</div>
      <button class="icon-btn" title="Unduh kuitansi foto" onclick="downloadReceiptImage('${r.p.id}')">${ICONS.print}</button>
      <button class="icon-btn danger" title="Batalkan pembayaran ini" onclick="cancelPayment('${r.c.id}','${r.p.bulan}','${r.p.id}')">${ICONS.trash}</button>
    </div>`,
        )
        .join("")
    : '<div class="mini-empty">Belum ada pembayaran tercatat.</div>';
}

function paintPayments() {
  paintHistory();
  const m = ui.payMonth || currentMonth(),
    active = state.customers.filter((c) => c.status === "aktif");
  const monthPayments = receivedIn(m);
  const target = active.reduce((sum, c) => sum + Number(c.biaya || 0), 0);
  const collected = monthPayments.reduce((sum, p) => sum + Number(p.jumlah || 0), 0);
  const balances = active.map((c) => ({ c, ...paymentStatus(c.id, m, c.biaya) }));
  const unpaid = balances.filter((x) => x.remaining > 0);
  const outstanding = unpaid.reduce((sum, x) => sum + x.remaining, 0);
  const summary = $("#paySummary");
  if (summary)
    summary.innerHTML = [
      statCard({
        tone: "blue",
        icon: ICONS.wallet,
        label: "Target " + monthLabel(m),
        value: rp(target),
        sub: `${active.length} pelanggan aktif`,
      }),
      statCard({
        tone: "green",
        icon: ICONS.check,
        label: "Diterima " + monthLabel(m),
        value: rp(collected),
        sub: `${balances.filter((x) => x.complete).length} lunas · ${balances.filter((x) => x.paid > 0 && !x.complete).length} cicilan`,
      }),
      statCard({
        tone: unpaid.length ? "amber" : "green",
        icon: ICONS.alert,
        label: "Sisa Tagihan",
        value: rp(outstanding),
        sub: `${unpaid.length} pelanggan belum lunas`,
      }),
    ].join("");
  const q = ui.searchPay.toLowerCase().trim();
  const list = active
    .filter((c) => !q || [c.nama, c.paket, c.alamat, c.telepon].join(" ").toLowerCase().includes(q))
    .sort((a, b) => a.nama.localeCompare(b.nama, "id"));
  const countEl = $("#payCount");
  if (countEl) countEl.textContent = `${list.length} pelanggan`;
  const body = $("#payBody");
  if (!body) return;
  if (!list.length) {
    body.innerHTML = `<tr><td colspan="6"><div class="table-empty">${active.length ? "Tidak ada pelanggan yang cocok dengan pencarian." : "Belum ada pelanggan aktif."}</div></td></tr>`;
    return;
  }
  body.innerHTML = list
    .map((c) => {
      const status = paymentStatus(c.id, m, c.biaya),
        entries = state.payments
          .filter((p) => p.customerId === c.id && p.bulan === m)
          .sort((a, b) => String(b.tanggal).localeCompare(String(a.tanggal)));
      const statusHtml = status.complete
        ? '<span class="badge green">Lunas</span>'
        : status.paid > 0
          ? `<span class="badge amber">Cicilan</span><div class="balance-note">Terbayar ${rp(status.paid)} · Sisa ${rp(status.remaining)}</div>`
          : '<span class="badge amber">Belum bayar</span>';
      const actions = entries
        .map(
          (p) =>
            `<button class="icon-btn" title="Unduh kuitansi foto" onclick="downloadReceiptImage('${p.id}')">${ICONS.print}<em>Kuitansi</em></button><button class="icon-btn danger" title="Batalkan pembayaran ini" onclick="cancelPayment('${c.id}','${m}','${p.id}')">${ICONS.trash}<em>Batalkan</em></button>`,
        )
        .join("");
      const prev = shiftMonth(m, -1),
        last = paymentStatus(c.id, prev, c.biaya);
      const pasang = String(c.tglPasang || "").slice(0, 7);
      const lastHtml =
        (prev < oldestPayable() || (pasang && pasang > prev)) && !last.paid
          ? ""
          : `<div class="balance-note">${monthLabel(prev)}: ${last.complete ? "Lunas" : last.paid > 0 ? "Terbayar " + rp(last.paid) + " · Sisa " + rp(last.remaining) : "Belum ada pembayaran"}</div>`;
      const lastButton =
        last.complete || prev < oldestPayable() || prev > currentMonth()
          ? ""
          : `<button class="btn btn-ghost btn-sm" onclick="openPayment('${c.id}','${prev}')">Catat bulan lalu</button>`;
      const arrears = previousUnpaidMonths(c, currentMonth());
      const arrearsButton = arrears.length
        ? `<button class="btn btn-ghost btn-sm" title="Bayar tunggakan bulan sebelumnya" onclick="openArrearsPayment('${c.id}')">Tunggakan (${arrears.length})</button>`
        : "";
      return `<tr><td class="c-cust">${custCell(c)}</td><td class="c-paket" data-label="Paket">${esc(c.paket || "—")}</td><td class="num c-biaya" data-label="Biaya"><span class="amt">${rp(c.biaya)}</span></td><td class="c-due" data-label="Jatuh tempo"><span class="due-day">Tgl ${c.jatuhTempo}</span></td><td class="c-status">${statusHtml}${entries.length ? `<div class="pay-date">${entries.length} transaksi</div>` : ""}${arrears.length ? `<span class="arrears-note">${arrears.length} bulan sebelumnya belum lunas</span>` : ""}${lastHtml}</td><td class="c-act"><div class="row-actions">${actions}${arrearsButton}${lastButton}${status.complete || m < oldestPayable() ? "" : `<button class="btn btn-primary btn-sm" onclick="openPayment('${c.id}','${m}')">${status.paid ? "Tambah cicilan" : "Catat bayar"}</button>`}</div></td></tr>`;
    })
    .join("");
}

function bindPayments() {
  const mp = $("#payMonth");
  if (mp) {
    mp.addEventListener("change", (e) => {
      ui.payMonth =
        e.target.value && e.target.value <= currentMonth() ? e.target.value : currentMonth();
      e.target.value = ui.payMonth;
      paintPayments();
    });
  }
  const sp = $("#searchPay");
  if (sp)
    sp.addEventListener("input", (e) => {
      ui.searchPay = e.target.value;
      paintPayments();
    });
}

/* ---------- Halaman: Pengaturan ---------- */
function settingsHTML() {
  const s = state.settings;
  return `
    <div class="page-head">
      <div><h1>Pengaturan</h1><p class="sub">Identitas usaha untuk kuitansi dan pengelolaan data aplikasi.</p></div>
    </div>

    <div class="grid-settings">
      <div class="card pad">
        <div class="card-head"><h3>Identitas Usaha</h3></div>
        <form id="settingsForm">
          <div class="form-grid">
            <label class="field span2"><span>Nama usaha</span><input name="namaUsaha" required value="${esc(s.namaUsaha)}"></label>
            <label class="field span2"><span>Alamat</span><input name="alamat" value="${esc(s.alamat)}"></label>
            <label class="field"><span>Telepon</span><input name="telepon" value="${esc(s.telepon)}"></label>
            <label class="field"><span>Catatan kuitansi</span><input name="footer" value="${esc(s.footer)}"></label>
          </div>
          <div class="modal-actions" style="margin-top:16px">
            <button type="submit" class="btn btn-primary">Simpan Pengaturan</button>
          </div>
        </form>
      </div>

      <div class="card pad">
        <div class="card-head"><h3>Data &amp; Backup</h3></div>
        <p class="muted small" style="margin:0;line-height:1.6" id="syncInfo"></p>
        <div class="stack">
          ${syncEnabled() ? '<button class="btn btn-soft" onclick="pullNow(true)">Sinkronkan Sekarang</button><button class="btn btn-ghost" onclick="lockApp()">Kunci Aplikasi (Keluar)</button>' : ""}
          <button class="btn btn-ghost" onclick="backupJSON()">Unduh Backup (JSON)</button>
          <button class="btn btn-ghost" onclick="document.getElementById('importFile').click()">Pulihkan dari Backup</button>
          <button class="btn btn-ghost" onclick="exportCSV()">Ekspor Pelanggan (CSV)</button>
          <button class="btn btn-ghost" onclick="loadDemo()">Muat Data Contoh</button>
          <input type="file" id="importFile" accept=".json,application/json" hidden>
        </div>
        <div class="divider"></div>
        <div class="danger-box">
          <div>
            <b>Reset aplikasi</b>
            <div class="muted">Hapus semua pelanggan dan pembayaran.</div>
          </div>
          <button class="btn btn-danger" onclick="resetData()">Reset</button>
        </div>
      </div>
    </div>`;
}

function bindSettings() {
  const form = $("#settingsForm");
  if (form) {
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const f = e.target;
      state.settings = {
        namaUsaha: f.namaUsaha.value.trim() || "WiFi Saya",
        alamat: f.alamat.value.trim(),
        telepon: f.telepon.value.trim(),
        footer: f.footer.value.trim(),
      };
      save();
      toast("Pengaturan disimpan");
    });
  }
  const imp = $("#importFile");
  if (imp)
    imp.addEventListener("change", (e) => {
      importBackup(e.target.files[0]);
      e.target.value = "";
    });
}

/* ---------- Router & render ---------- */
/* ---------- Voucher: generator & template ---------- */
(() => {
  const el = document.getElementById("vLogoImg");
  if (el) el.setAttribute("href", KIMO_LOGO_DATA);
})();
const voucherStore = (() => {
  const def = {
    cfg: { jumlah: 10, digit: 5, masa: "1 Hari", harga: 2000, gaya: "modern" },
    list: [],
  };
  return def;
})();
// Voucher hanya di memori (hilang saat halaman ditutup); unduh CSV untuk arsip.
function saveVoucherStore() {}

function randomDigits(n) {
  const buf = new Uint32Array(n);
  (window.crypto || window.msCrypto).getRandomValues(buf);
  return Array.from(buf, (x) => x % 10).join("");
}

function generateVouchers() {
  const c = voucherStore.cfg;
  const jumlah = Math.min(200, Math.max(1, parseInt(c.jumlah, 10) || 1));
  const digit = Math.min(10, Math.max(4, parseInt(c.digit, 10) || 5));
  const harga = Math.max(0, parseInt(c.harga, 10) || 0);
  const masa = String(c.masa || "").trim() || "1 Hari";
  if (jumlah > Math.pow(10, digit) * 0.5) {
    toast("Jumlah terlalu besar untuk panjang kode ini", "warn");
    return;
  }
  const used = new Set(voucherStore.list.map((v) => v.kode));
  const batch = [];
  let guard = 0;
  while (batch.length < jumlah && guard++ < jumlah * 50) {
    const kode = randomDigits(digit);
    if (used.has(kode)) continue;
    used.add(kode);
    batch.push({
      kode,
      masa,
      harga,
      gaya: c.gaya === "hitam" ? "hitam" : "modern",
      dibuat: todayISO(),
    });
  }
  voucherStore.cfg = { jumlah, digit, masa, harga, gaya: c.gaya === "hitam" ? "hitam" : "modern" };
  voucherStore.list = batch; // set terbaru; riwayat kode lama tetap dicek lewat unduhan CSV
  saveVoucherStore();
  toast(`${batch.length} voucher berhasil dibuat`);
  paintVouchers();
}

/* Gaya "Modern": kuning cerah, tata letak kotak (bento), huruf besar */
function voucherModernSVG(v, uid = "m", standalone = false) {
  const kode = String(v.kode),
    n = kode.length;
  const fsCode = Math.min(230, Math.floor(1250 / (n * 0.72)));
  const codeW = Math.round(n * 0.72 * fsCode);
  const masa = String(v.masa);
  const fsMasa = masa.length <= 7 ? 90 : Math.max(40, Math.round((90 * 7) / masa.length));
  const masaW = Math.min(360, Math.round(masa.length * 0.6 * fsMasa));
  const angka = "Rp" + (Number(v.harga) || 0).toLocaleString("id-ID");
  const fsH = angka.length <= 7 ? 112 : Math.max(58, Math.round((112 * 7) / angka.length));
  const hW = Math.min(460, Math.round(angka.length * 0.6 * fsH));
  const F =
    "font-family=\"'Plus Jakarta Sans','Arial Black','Segoe UI Black','Helvetica Neue',Arial,sans-serif\"";
  const logo = standalone
    ? `<image href="${KIMO_LOGO_DATA}" x="68" y="58" width="420" height="210" preserveAspectRatio="xMidYMid meet"/>`
    : `<use href="#vLogoImg" transform="translate(68 58) scale(.75)"/>`;
  const spark = (x, y, k, c) =>
    `<path transform="translate(${x} ${y}) scale(${k})" d="M0-40C5-12 12-5 40 0C12 5 5 12 0 40C-5 12-12 5-40 0C-12-5-5-12 0-40Z" fill="${c}"/>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1536 1024" width="1536" height="1024" role="img" aria-label="Voucher ${esc(kode)}">
<defs>
<linearGradient id="${uid}b" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffe14a"/><stop offset="1" stop-color="#ffc300"/></linearGradient>
<filter id="${uid}o" x="-4%" y="-6%" width="108%" height="112%"><feMorphology in="SourceAlpha" operator="dilate" radius="5" result="d"/><feFlood flood-color="#fff"/><feComposite in2="d" operator="in" result="w"/><feMerge><feMergeNode in="w"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
<clipPath id="${uid}c"><rect width="1536" height="1024"/></clipPath>
</defs>
<g clip-path="url(#${uid}c)">
<rect width="1536" height="1024" fill="url(#${uid}b)"/>
<circle cx="1500" cy="30" r="270" fill="#ff8a00" opacity=".35"/>
<circle cx="1500" cy="30" r="170" fill="#ff8a00" opacity=".4"/>
<g filter="url(#${uid}o)">${logo}</g>
<text x="556" y="150" ${F} font-size="78" font-weight="900" fill="#111" letter-spacing="-2">Internet Cepat</text>
<text x="556" y="240" ${F} font-size="78" font-weight="900" fill="#111" letter-spacing="-2">&amp; Stabil</text>
${spark(1395, 135, 1.5, "#fff")}${spark(1456, 232, 0.7, "#111")}
<rect x="48" y="306" width="1440" height="370" rx="60" fill="#111"/>
<rect x="558" y="342" width="420" height="68" rx="34" fill="#ffd21f"/>
<text x="768" y="387" text-anchor="middle" ${F} font-size="30" font-weight="900" fill="#111" letter-spacing="6">KODE VOUCHER</text>
<text x="768" y="${Math.round(540 + fsCode * 0.36)}" text-anchor="middle" ${F} font-size="${fsCode}" font-weight="900" fill="#fff" textLength="${codeW}" lengthAdjust="spacingAndGlyphs">${esc(kode)}</text>
<rect x="48" y="704" width="560" height="210" rx="50" fill="#fff"/>
<text x="92" y="762" ${F} font-size="28" font-weight="800" fill="#6b6b6b" letter-spacing="6">HARGA</text>
<text x="92" y="872" ${F} font-size="${fsH}" font-weight="900" fill="#111" textLength="${hW}" lengthAdjust="spacingAndGlyphs">${esc(angka)}</text>
<rect x="632" y="704" width="470" height="210" rx="50" fill="#1740d6"/>
<text x="676" y="762" ${F} font-size="28" font-weight="800" fill="#ffd21f" letter-spacing="6">MASA AKTIF</text>
<text x="676" y="868" ${F} font-size="${fsMasa}" font-weight="900" fill="#fff" textLength="${masaW}" lengthAdjust="spacingAndGlyphs">${esc(masa)}</text>
<rect x="1126" y="704" width="362" height="210" rx="50" fill="#ff8a00"/>
<g fill="none" stroke="#111" stroke-width="24" stroke-linecap="round"><path d="M1232 790a106 106 0 0 1 150 0M1264 825a62 62 0 0 1 86 0"/></g><circle cx="1307" cy="864" r="19" fill="#111"/>
<text x="768" y="978" text-anchor="middle" ${F} font-size="38" font-weight="800" fill="#111">Tetap Terhubung, Kapan Saja!</text>
</g>
</svg>`;
}

/* Gaya "Hitam": tiket gelap dengan stub kuning */
function voucherHitamSVG(v, uid = "h", standalone = false) {
  const kode = String(v.kode),
    n = kode.length;
  const fsCode = Math.min(250, Math.floor(960 / (n * 0.66)));
  const codeW = Math.round(n * 0.66 * fsCode);
  const masa = String(v.masa);
  const fsMasa = masa.length <= 7 ? 84 : Math.max(44, Math.round((84 * 7) / masa.length));
  const masaW = Math.min(370, Math.round(masa.length * 0.6 * fsMasa));
  const angka = (Number(v.harga) || 0).toLocaleString("id-ID");
  const fsH = angka.length <= 6 ? 128 : Math.max(60, Math.round((128 * 6) / angka.length));
  const hW = Math.min(380, Math.round(angka.length * 0.6 * fsH));
  const F =
    "font-family=\"'Plus Jakarta Sans','Arial Black','Segoe UI Black','Helvetica Neue',Arial,sans-serif\"";
  const logo = standalone
    ? `<image href="${KIMO_LOGO_DATA}" x="64" y="60" width="440" height="220" preserveAspectRatio="xMidYMid meet"/>`
    : `<use href="#vLogoImg" transform="translate(64 60) scale(.7857 .7857)"/>`;
  const arcs = (cx, cy, c, w, o) =>
    [260, 190, 120]
      .map(
        (r) =>
          `<path d="M${cx - r * 0.707} ${cy - r * 0.707}A${r} ${r} 0 0 1 ${cx + r * 0.707} ${cy - r * 0.707}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" opacity="${o}"/>`,
      )
      .join("");
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1536 1024" width="1536" height="1024" role="img" aria-label="Voucher ${esc(kode)}">
<defs>
<linearGradient id="${uid}b" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#1b1b1d"/><stop offset="1" stop-color="#0a0a0a"/></linearGradient>
<linearGradient id="${uid}y" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffdd55"/><stop offset="1" stop-color="#ffb400"/></linearGradient>
<radialGradient id="${uid}g" cx=".1" cy="1" r=".7"><stop offset="0" stop-color="#ffc81e" stop-opacity=".15"/><stop offset="1" stop-color="#ffc81e" stop-opacity="0"/></radialGradient>
<pattern id="${uid}d" width="32" height="32" patternUnits="userSpaceOnUse"><circle cx="16" cy="16" r="2.4" fill="#fff" opacity=".07"/></pattern>
<filter id="${uid}o" x="-4%" y="-6%" width="108%" height="112%"><feMorphology in="SourceAlpha" operator="dilate" radius="5" result="d"/><feFlood flood-color="#fff"/><feComposite in2="d" operator="in" result="w"/><feMerge><feMergeNode in="w"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
<clipPath id="${uid}c"><rect width="1536" height="1024"/></clipPath>
</defs>
<g clip-path="url(#${uid}c)">
<rect width="1536" height="1024" fill="url(#${uid}b)"/>
<rect width="1090" height="1024" fill="url(#${uid}d)"/>
<rect width="1090" height="1024" fill="url(#${uid}g)"/>
${arcs(900, 1010, "#ffc81e", 22, 0.1)}
<g filter="url(#${uid}o)">${logo}</g>
<text x="556" y="150" ${F} font-size="54" font-weight="800" fill="#fff">Internet Cepat</text>
<text x="556" y="218" ${F} font-size="54" font-weight="800" fill="#ffc81e">&amp; Stabil</text>
<text x="70" y="404" ${F} font-size="30" font-weight="800" fill="#ffc81e" letter-spacing="12">KODE VOUCHER</text>
<text x="66" y="638" ${F} font-size="${fsCode}" font-weight="900" fill="#fff" textLength="${codeW}" lengthAdjust="spacingAndGlyphs">${esc(kode)}</text>
<rect x="70" y="684" width="170" height="12" rx="6" fill="url(#${uid}y)"/>
<rect x="64" y="790" width="962" height="130" rx="65" fill="#fff" fill-opacity=".07" stroke="#fff" stroke-opacity=".14" stroke-width="2"/>
<g fill="none" stroke="#ffc81e" stroke-width="10" stroke-linecap="round"><path d="M112 838a38 38 0 0 1 56 0M122 858a22 22 0 0 1 36 0"/></g><circle cx="140" cy="878" r="7" fill="#ffc81e"/>
<text x="204" y="872" ${F} font-size="46" font-weight="800" font-style="italic" fill="#fff">Tetap Terhubung, Kapan Saja!</text>
<rect x="1090" y="0" width="446" height="1024" fill="url(#${uid}y)"/>
<circle cx="1313" cy="-110" r="220" fill="#fff" fill-opacity=".14"/>
<circle cx="1090" cy="0" r="40" fill="#fff"/><circle cx="1090" cy="1024" r="40" fill="#fff"/>
<path d="M1090 52V972" stroke="#111" stroke-opacity=".5" stroke-width="4" stroke-dasharray="4 18" stroke-linecap="round"/>
<g text-anchor="middle">
<text x="1313" y="196" ${F} font-size="30" font-weight="800" fill="#111" fill-opacity=".7" letter-spacing="10">HARGA</text>
<text x="1313" y="290" ${F} font-size="62" font-weight="900" fill="#111">Rp</text>
<text x="1313" y="420" ${F} font-size="${fsH}" font-weight="900" fill="#111" textLength="${hW}" lengthAdjust="spacingAndGlyphs">${esc(angka)}</text>
<path d="M1170 494H1456" stroke="#111" stroke-opacity=".25" stroke-width="3"/>
<text x="1313" y="590" ${F} font-size="30" font-weight="800" fill="#111" fill-opacity=".7" letter-spacing="8">MASA AKTIF</text>
<text x="1313" y="684" ${F} font-size="${fsMasa}" font-weight="900" fill="#111" textLength="${masaW}" lengthAdjust="spacingAndGlyphs">${esc(masa)}</text>
<circle cx="1313" cy="858" r="68" fill="#111"/>
<g fill="none" stroke="#ffc81e" stroke-width="11" stroke-linecap="round"><path d="M1276 842a52 52 0 0 1 74 0M1291 860a30 30 0 0 1 44 0"/></g><circle cx="1313" cy="884" r="8" fill="#ffc81e"/>
</g>
</g>
</svg>`;
}

function voucherSVG(v, uid = "v", standalone = false) {
  return v.gaya === "hitam"
    ? voucherHitamSVG(v, uid, standalone)
    : voucherModernSVG(v, uid, standalone);
}

function vouchersHTML() {
  const c = voucherStore.cfg;
  return `
    <div class="page-head">
      <div><h1>Voucher</h1><p class="sub">Buat voucher WiFi dengan kode acak, lalu cetak atau unduh sebagai gambar.</p></div>
      <div class="head-actions" id="vHeadActions"></div>
    </div>
    <div class="card pad" style="margin-bottom:16px">
      <form id="vForm">
        <div class="form-grid v-form">
          <label class="field"><span>Jumlah voucher</span><input type="number" name="jumlah" min="1" max="200" value="${esc(c.jumlah)}" required></label>
          <label class="field"><span>Panjang kode (digit)</span><input type="number" name="digit" min="4" max="10" value="${esc(c.digit)}" required></label>
          <label class="field"><span>Masa aktif</span><input name="masa" list="vMasa" value="${esc(c.masa)}" placeholder="Contoh: 1 Hari" required>
            <datalist id="vMasa"><option value="1 Jam"><option value="3 Jam"><option value="1 Hari"><option value="3 Hari"><option value="7 Hari"><option value="30 Hari"></datalist></label>
          <label class="field"><span>Gaya desain</span><select name="gaya"><option value="modern" ${c.gaya !== "hitam" ? "selected" : ""}>Mode kuning</option><option value="hitam" ${c.gaya === "hitam" ? "selected" : ""}>Mode hitam</option></select></label>
          <label class="field"><span>Harga (Rp)</span><input type="number" name="harga" min="0" step="500" value="${esc(c.harga)}" required></label>
        </div>
        <div class="modal-actions" style="margin-top:18px"><button class="btn btn-primary" type="submit">Buat Voucher</button></div>
      </form>
    </div>
    <div id="vResult"></div>`;
}

let vView = "kartu";
function paintVouchers() {
  const list = voucherStore.list;
  const box = $("#vResult");
  const head = $("#vHeadActions");
  if (!box) return;
  if (!list.length) {
    if (head) head.innerHTML = "";
    box.innerHTML = `<div class="card empty-state"><div class="empty-icon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 9a2 2 0 0 0 0 6v3a1 1 0 0 0 1 1h16a1 1 0 0 0 1-1v-3a2 2 0 0 1 0-6V6a1 1 0 0 0-1-1H4a1 1 0 0 0-1 1z"/><path d="M13 5v2M13 17v2M13 11v2"/></svg></div>
      <h2>Belum ada voucher</h2><p class="muted">Isi pengaturan di atas lalu klik “Buat Voucher”.</p></div>`;
    return;
  }
  if (head)
    head.innerHTML = `
    <button class="btn btn-ghost" id="vCsv">Ekspor CSV</button>
    <button class="btn btn-ghost" id="vCopyAll">Salin semua kode</button>
    <button class="btn btn-ghost" id="vClear">Hapus</button>
    <button class="btn btn-primary" id="vPrint">Cetak semua</button>`;
  const first = list[0];
  const total = list.reduce((t, v) => t + (Number(v.harga) || 0), 0);
  const stat = (label, value, sub) =>
    `<div class="card stat"><div class="stat-label">${label}</div><div class="stat-value">${value}</div><div class="stat-sub">${sub}</div></div>`;
  const cards = list
    .map(
      (v, i) => `
    <div class="v-item">
      <button class="v-art" data-zoom="${i}" title="Perbesar">${voucherSVG(v, "p" + i)}</button>
      <div class="v-bar"><span><span class="v-no">#${i + 1}</span><span class="v-code">${esc(v.kode)}</span></span>
        <span class="v-acts">
          <button class="icon-btn" title="Salin kode" data-copy="${i}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V6a2 2 0 0 1 2-2h9"/></svg></button>
          <button class="btn btn-soft btn-sm" data-png="${i}">Unduh PNG</button>
        </span></div>
    </div>`,
    )
    .join("");
  const rows = list
    .map(
      (v, i) => `
    <tr><td class="muted">${i + 1}</td><td><span class="v-code">${esc(v.kode)}</span></td><td>${esc(v.masa)}</td><td class="amt">${rp(v.harga)}</td><td class="muted">${dateLabel(v.dibuat)}</td>
    <td><div class="row-actions"><button class="icon-btn" title="Salin kode" data-copy="${i}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V6a2 2 0 0 1 2-2h9"/></svg></button>
    <button class="btn btn-soft btn-sm" data-png="${i}">PNG</button></div></td></tr>`,
    )
    .join("");
  box.innerHTML = `
    <div class="stat-grid">
      ${stat("Voucher dibuat", list.length, "Dibuat " + dateLabel(first.dibuat))}
      ${stat("Masa aktif", esc(first.masa), "Berlaku untuk semua kode")}
      ${stat("Harga per voucher", rp(first.harga), "Kode " + first.kode.length + " digit")}
      ${stat("Total nilai", rp(total), "Jika semua terjual")}
    </div>
    <div class="card-head" style="margin:4px 2px 12px">
      <h3>Hasil voucher</h3>
      <div class="seg" role="tablist"><button class="${vView === "kartu" ? "on" : ""}" data-vview="kartu">Kartu</button><button class="${vView === "daftar" ? "on" : ""}" data-vview="daftar">Daftar kode</button></div>
    </div>
    ${
      vView === "kartu"
        ? `<div class="v-grid">${cards}</div>`
        : `<div class="card table-wrap"><table style="min-width:560px"><thead><tr><th>#</th><th>Kode</th><th>Masa aktif</th><th>Harga</th><th>Dibuat</th><th></th></tr></thead><tbody>${rows}</tbody></table></div>`
    }
    <p class="muted small" style="margin:12px 2px 0">Cetak: 8 voucher per lembar A4 dengan garis potong.</p>`;
}

function zoomVoucher(i) {
  const v = voucherStore.list[i];
  if (!v) return;
  const root = $("#modal-root");
  root.innerHTML = `<div class="overlay" onclick="if(event.target===this)closeModal()"><div class="modal v-zoom">
    <div class="modal-head"><h2>Voucher ${esc(v.kode)}</h2><button class="icon-btn" onclick="closeModal()" aria-label="Tutup"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div>
    <div class="v-art v-art-lg">${voucherSVG(v, "z")}</div>
    <div class="modal-actions"><button class="btn btn-ghost" data-copy="${i}">Salin kode</button><button class="btn btn-primary" data-png="${i}">Unduh PNG</button></div>
  </div></div>`;
  root.querySelector(".modal").addEventListener("click", (e) => {
    const t = e.target.closest("button");
    if (!t) return;
    if (t.dataset.png !== undefined) downloadVoucherPNG(+t.dataset.png);
    else if (t.dataset.copy !== undefined) copyVoucherCode(+t.dataset.copy);
  });
}

async function copyVoucherCode(i) {
  const kode = voucherStore.list[i].kode;
  try {
    await navigator.clipboard.writeText(kode);
    toast("Kode " + kode + " disalin");
  } catch (err) {
    toast("Kode: " + kode, "warn");
  }
}

function voucherToPNG(v) {
  return new Promise((resolve, reject) => {
    const svg = voucherSVG(v, "x", true);
    const url = URL.createObjectURL(new Blob([svg], { type: "image/svg+xml;charset=utf-8" }));
    const img = new Image();
    img.onload = () => {
      const cv = document.createElement("canvas");
      cv.width = 1536;
      cv.height = 1024;
      cv.getContext("2d").drawImage(img, 0, 0, 1536, 1024);
      URL.revokeObjectURL(url);
      cv.toBlob((b) => (b ? resolve(b) : reject(new Error("png"))), "image/png");
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("svg"));
    };
    img.src = url;
  });
}

async function downloadVoucherPNG(i) {
  const v = voucherStore.list[i];
  if (!v) return;
  try {
    const blob = await voucherToPNG(v);
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `voucher-kimo-${v.kode}.png`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1500);
  } catch (e) {
    toast("Gagal membuat gambar voucher", "err");
  }
}

function printVouchers() {
  const list = voucherStore.list;
  if (!list.length) return;
  $("#print-area").innerHTML =
    `<div class="v-sheet">${list.map((v, i) => `<div class="v-cut">${voucherSVG(v, "r" + i)}</div>`).join("")}</div>`;
  setTimeout(() => window.print(), 80);
}

function exportVoucherCSV() {
  const rows = [["Kode", "Masa Aktif", "Harga", "Tanggal Dibuat"]].concat(
    voucherStore.list.map((v) => [v.kode, v.masa, v.harga, v.dibuat]),
  );
  const csv = rows
    .map((r) => r.map((x) => `"${String(x ?? "").replace(/"/g, '""')}"`).join(","))
    .join("\r\n");
  downloadFile(`voucher-kimo-${todayISO()}.csv`, "\uFEFF" + csv, "text/csv;charset=utf-8");
  toast("Daftar voucher diekspor ke CSV");
}

function bindVouchers() {
  $("#vForm").addEventListener("submit", (e) => {
    e.preventDefault();
    const f = e.target;
    voucherStore.cfg = {
      jumlah: f.jumlah.value,
      digit: f.digit.value,
      masa: f.masa.value,
      harga: f.harga.value,
      gaya: f.gaya.value,
    };
    generateVouchers();
  });
  $("#view").onclick = async (e) => {
    const t = e.target.closest("button");
    if (!t) return;
    if (t.dataset.png !== undefined) downloadVoucherPNG(+t.dataset.png);
    else if (t.dataset.copy !== undefined) copyVoucherCode(+t.dataset.copy);
    else if (t.dataset.zoom !== undefined) zoomVoucher(+t.dataset.zoom);
    else if (t.dataset.vview) {
      vView = t.dataset.vview;
      paintVouchers();
    } else if (t.id === "vPrint") printVouchers();
    else if (t.id === "vCsv") exportVoucherCSV();
    else if (t.id === "vCopyAll") {
      const txt = voucherStore.list.map((v) => v.kode).join("\n");
      try {
        await navigator.clipboard.writeText(txt);
        toast(voucherStore.list.length + " kode disalin");
      } catch (err) {
        toast("Gagal menyalin kode", "warn");
      }
    } else if (t.id === "vClear") {
      const ok = await confirmDialog({
        title: "Hapus voucher?",
        message: "Daftar voucher yang sudah dibuat akan dihapus dari perangkat ini.",
        okText: "Hapus",
      });
      if (ok) {
        voucherStore.list = [];
        saveVoucherStore();
        paintVouchers();
      }
    }
  };
}

const ROUTES = ["dashboard", "pelanggan", "pembayaran", "voucher", "pengaturan"];

function render(view = ui.view) {
  const el = $("#view");
  if (!el) return;
  ui.view = view;
  if (view === "pelanggan") {
    el.innerHTML = customersHTML();
    bindCustomers();
    paintCustomers();
  } else if (view === "pembayaran") {
    el.innerHTML = paymentsHTML();
    bindPayments();
    paintPayments();
  } else if (view === "voucher") {
    el.innerHTML = vouchersHTML();
    bindVouchers();
    paintVouchers();
  } else if (view === "pengaturan") {
    el.innerHTML = settingsHTML();
    bindSettings();
    paintSync();
  } else {
    el.innerHTML = dashboardHTML();
  }
}

function route() {
  const hash = (location.hash || "#/dashboard").replace(/^#\//, "");
  const view = ROUTES.includes(hash) ? hash : "dashboard";
  $$(".nav a").forEach((a) => a.classList.toggle("active", a.dataset.view === view));
  render(view);
  window.scrollTo(0, 0);
}

window.addEventListener("hashchange", route);
if (!location.hash) location.hash = "#/dashboard";
route();

/* ---------- Mulai sinkron ---------- */
paintSync();
if (!syncEnabled()) {
  showLoading("Spreadsheet belum diatur (SYNC_URL kosong)");
} else {
  showLoading();
  pullNow();
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) pullNow();
  });
  setInterval(() => {
    if (!document.hidden) pullNow();
  }, 60000);
}