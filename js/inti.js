/* ====== Versi 2: data grup bersama lewat Firebase ====== */
const FIREBASE = {
  apiKey: "AIzaSyCwAg70qJx8flo6_58pzaazleVIPTD2-8c",
  authDomain: "bayar-patungan.firebaseapp.com",
  projectId: "bayar-patungan",
  storageBucket: "bayar-patungan.firebasestorage.app",
  messagingSenderId: "658001409320",
  appId: "1:658001409320:web:e5e97c6400312ee6138c1d"
};
const GRUP_KEY = "bayarPatungan.grup";      // daftar grup yang pernah dibuka di HP ini
const KOSONG = ()=>({anggota:[], transaksi:[], menu:[], transfer:[], log:[], profil:{}});
let bawaanGid = null, FB = null, db = null, uid = null, GID = null, G = null, lepas = [], mentah = {transaksi:[], transfer:[], log:[], profil:[]};
function bacaGrupLokal(){ try{ const g = JSON.parse(localStorage.getItem(GRUP_KEY)||"null"); if(g && Array.isArray(g.daftar)) return g; }catch(e){} return {aktif:null, daftar:[]}; }
function simpanGrupLokal(g){ try{ localStorage.setItem(GRUP_KEY, JSON.stringify(g)); }catch(e){} }
const grupSaya = ()=> bacaGrupLokal().daftar.find(x=>x.gid===GID) || {};


let D = null, cara = "Rata", hitung = null;
const $ = id => document.getElementById(id);
const rp = n => "Rp" + Math.round(n).toLocaleString("id-ID");
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
// Teks sebagai argumen JavaScript di dalam atribut onclick: aman untuk nama yang memuat ' " \ dan sejenisnya.
const jsArg = s => esc(JSON.stringify(String(s ?? "")));
const hariIni = () => { const d = new Date(); d.setMinutes(d.getMinutes()-d.getTimezoneOffset()); return d.toISOString().slice(0,10); };
const fmtTgl = s => { if(!s) return ""; const [y,m,d] = s.split("-"); return `${d}/${m}/${y}`; };
const isSaldoAwal = t => /^saldo awal/i.test(t.tempat||"");

function toast(msg, err){ const t=$("toast"); t.textContent=msg; t.className="toast"+(err?" err":""); t.style.display="block"; clearTimeout(t._h); t._h=setTimeout(()=>t.style.display="none", err?8000:3500); }

function buka(p){
  if(!GID && p!=="cepat" && p!=="riwayat-cepat"){ tampilGrup(); return; }
  if(p==="riwayat-cepat") rcRender();
  document.querySelectorAll(".page").forEach(e=>e.classList.toggle("on", e.id==="p-"+p));
  document.querySelectorAll("nav button").forEach(b=>b.classList.toggle("on", b.dataset.p===p));
  window.scrollTo(0,0);
}
