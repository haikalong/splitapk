/* ---------- Grup: buat, gabung, pindah, keluar, hapus ---------- */
const HURUF = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
function kodeAcak(){ const a = new Uint32Array(8); crypto.getRandomValues(a); const k = [...a].map(x=>HURUF[x%HURUF.length]).join(""); return k.slice(0,4)+"-"+k.slice(4); }
function rapikanKode(v){ const k = String(v||"").toUpperCase().replace(/[^A-Z0-9]/g,""); return k.length===8 ? k.slice(0,4)+"-"+k.slice(4) : null; }
let BEBAS = false; // pengguna memilih Split cepat tanpa grup
function tampilGrup(mode){
  const g = bacaGrupLokal();
  const kelola = mode==="kelola" || (mode!=="awal" && !!GID);
  $("g-awal").style.display = kelola ? "none" : "flex";
  $("g-kelola").style.display = kelola ? "block" : "none";
  tampilAkun(); rcHitung();
  $("g-daftar").innerHTML = g.daftar.length ? `<h2 class="judul-daftar">Grup saya</h2>` + g.daftar.map(x=>`
    <div class="gitem ${x.gid===GID?"on":""}">
      <div class="gn">${esc(x.nama)}<small>${esc(x.kode||"")}${x.saya?` · sebagai ${esc(x.saya)}`:""}</small></div>
      ${x.gid===GID ? `<span class="small teks-aktif">Aktif</span>` : `<button class="btn btn-teal btn-s" onclick="pindahGrup(${jsArg(x.gid)})">Buka</button>`}
    </div>`).join("") + (GID ? `<div class="row2 mt-10">
      <button class="btn btn-ghost btn-s" onclick="keluarGrup()">Keluar dari grup aktif</button>
      ${bolehHapusGrup() ? `<button class="btn btn-red btn-s" onclick="hapusGrup()">Hapus grup aktif</button>` : `<span></span>`}
    </div>` : "") : "";
  $("layar-grup").style.display = "block";
}
function bukaGrup(){ status("g-status",""); tampilGrup(); }
function tutupGrup(){ if(GID) $("layar-grup").style.display = "none"; }
function lihatKelola(){ tampilGrup("kelola"); $("layar-grup").scrollTo(0,0); }
function kembaliGrup(){ if(GID) tutupGrup(); else tampilGrup("awal"); }
function mulaiCepat(){
  BEBAS = true; $("layar-grup").style.display = "none";
  if(!GID){ $("grup-nama").textContent = "Pilih grup"; $("sub").textContent = "Tanpa grup, tanpa internet"; }
  aturMode(); buka("cepat");
}
// Tanpa grup, Split cepat berdiri sendiri: menu lain disembunyikan
function aturMode(){ document.body.classList.toggle("mode-cepat", BEBAS && !GID); }
function keAwal(){ BEBAS = false; aturMode(); status("g-status",""); tampilGrup("awal"); }
function pindahGrup(gid){ const g = bacaGrupLokal(); g.aktif = gid; simpanGrupLokal(g); $("layar-grup").style.display = "none"; langganan(gid); }
function keluarLokal(gid){
  const g = bacaGrupLokal(); g.daftar = g.daftar.filter(x=>x.gid!==gid); if(g.aktif===gid) g.aktif = g.daftar[0] ? g.daftar[0].gid : null; simpanGrupLokal(g);
  if(GID===gid){ lepasSemua(); GID = null; G = null; bukaAktif(); }
}
async function buatGrup(){
  const nama = $("g-namabaru").value.trim(), saya = $("g-saya").value.trim();
  if(!nama || !saya) return status("g-status","err","Isi nama grup dan nama Anda.");
  if(saya.includes(",")) return status("g-status","err","Nama tidak boleh memakai koma.");
  if(!uid) return status("g-status","err", LOGIN_GOOGLE ? "Masuk dengan Google dulu." : "Belum terhubung ke server. Periksa internet.");
  const btn = $("g-buat"); btn.disabled = true; status("g-status","wait","Membuat grup…");
  try{
    let kode = null;
    for(let i=0;i<5 && !kode;i++){ const k = kodeAcak(); const c = await FB.getDoc(FB.doc(db,"kode",k)); if(!c.exists()) kode = k; }
    if(!kode) throw new Error("Gagal membuat kode, coba lagi.");
    const ref = FB.doc(FB.collection(db, "grup"));
    await FB.setDoc(ref, {nama, kode, pembuat:uid, uids:[uid], anggota:[saya], saya:{[uid]:saya}, dibuat:FB.serverTimestamp(), diubah:FB.serverTimestamp()});
    await FB.setDoc(FB.doc(db,"kode",kode), {gid:ref.id});
    const g = bacaGrupLokal(); g.daftar.push({gid:ref.id, nama, kode, saya}); g.aktif = ref.id; simpanGrupLokal(g);
    $("g-namabaru").value = ""; $("g-saya").value = ""; status("g-status","");
    $("layar-grup").style.display = "none"; BEBAS = false; langganan(ref.id); buka("ringkasan");
    toast(`Grup "${nama}" dibuat ✓ Bagikan kode ${kode} ke teman.`);
  }catch(e){ status("g-status","err","Gagal membuat grup: "+(e.message||e)); }
  finally{ btn.disabled = false; }
}
async function gabungGrup(){
  const kode = rapikanKode($("g-kodegabung").value);
  if(!kode) return status("g-status","err","Kode terdiri dari 8 huruf/angka, contoh KOPI-7Q4M.");
  if(!uid) return status("g-status","err", LOGIN_GOOGLE ? "Masuk dengan Google dulu." : "Belum terhubung ke server. Periksa internet.");
  const btn = $("g-gabung"); btn.disabled = true; status("g-status","wait","Mencari grup…");
  try{
    const c = await FB.getDoc(FB.doc(db,"kode",kode));
    if(!c.exists()) throw new Error("Kode tidak ditemukan. Periksa lagi huruf dan angkanya.");
    const gid = c.data().gid, ref = FB.doc(db,"grup",gid);
    await FB.updateDoc(ref, {uids:FB.arrayUnion(uid)});
    const snap = await FB.getDoc(ref), data = snap.data();
    const g = bacaGrupLokal(); if(!g.daftar.some(x=>x.gid===gid)) g.daftar.push({gid, nama:data.nama, kode:data.kode, saya:(data.saya||{})[uid]}); g.aktif = gid; simpanGrupLokal(g);
    $("g-kodegabung").value = ""; status("g-status","");
    $("layar-grup").style.display = "none"; BEBAS = false; langganan(gid); buka("ringkasan");
    toast(`Bergabung ke "${data.nama}" ✓`);
  }catch(e){ status("g-status","err", e.code==="permission-denied" ? "Tidak bisa bergabung ke grup ini." : (e.message||String(e))); }
  finally{ btn.disabled = false; }
}
async function keluarGrup(){
  if(!G || !GID) return;
  if(!confirm(`Keluar dari grup "${G.nama}"?\n\nData grup tetap ada untuk anggota lain. Anda bisa bergabung lagi dengan kode ${G.kode}.${G.pembuat===uid && (G.uids||[]).length>1 ? "\n\nAnda pembuat grup ini. Setelah Anda keluar, anggota lain bisa menghapus grup." : ""}`)) return;
  const gid = GID;
  const ubah = {uids:FB.arrayRemove(uid)};
  if(LOGIN_GOOGLE){
    ubah["saya."+uid] = FB.deleteField();
    const lain = (G.uids||[]).filter(u=>u!==uid);
    if(G.pembuat===uid && lain.length) ubah.pembuat = lain[0];   // hak hapus grup pindah ke anggota lain
  }
  try{ await FB.updateDoc(FB.doc(db,"grup",gid), ubah); }catch(e){ return toast("Gagal keluar: "+(e.message||e), true); }
  keluarLokal(gid); toast("Anda sudah keluar dari grup.");
}
// Pembuat grup, atau anggota mana pun kalau pembuatnya sudah keluar
const bolehHapusGrup = ()=>!!G && (G.pembuat===uid || !(G.uids||[]).includes(G.pembuat));
async function hapusGrup(){
  if(!GID || !bolehHapusGrup()) return;
  if(!confirm(`Hapus grup "${G.nama}" beserta SEMUA catatannya untuk semua anggota?`)) return;
  if(!confirm("Yakin? Penghapusan ini permanen dan tidak bisa dibatalkan.")) return;
  const gid = GID, kode = G.kode; status("g-status","wait","Menghapus grup…");
  try{
    // Ambil alih dulu dari pembuat yang sudah keluar. Kalau server menolak, belum ada data yang terhapus.
    if(G.pembuat!==uid){
      try{ await FB.updateDoc(FB.doc(db,"grup",gid), {pembuat:uid}); }
      catch(e){ throw e.code==="permission-denied" ? new Error("server belum mengizinkan. Pembuat grup perlu bergabung lagi lalu menghapusnya.") : e; }
    }
    await hapusIsiGrup(gid, kode);
    status("g-status",""); keluarLokal(gid); toast("Grup dan semua datanya sudah dihapus.");
  }catch(e){ status("g-status","err","Gagal menghapus grup: "+(e.message||e)); }
}
// Hapus seluruh isi grup, kode undangan, lalu dokumen grupnya (hanya pembuat grup)
async function hapusIsiGrup(gid, kode){
  for(const k of ["transaksi","transfer","log","profil"]){
    const snap = await FB.getDocs(FB.collection(db,"grup",gid,k));
    for(let i=0;i<snap.docs.length;i+=400){ const b = FB.writeBatch(db); snap.docs.slice(i,i+400).forEach(d=>b.delete(d.ref)); await b.commit(); }
  }
  if(kode) await FB.deleteDoc(FB.doc(db,"kode",kode));
  if(GID===gid) lepasSemua();
  await FB.deleteDoc(FB.doc(db,"grup",gid));
}
async function bagikanKode(){
  if(!G) return;
  const t = `Ayo gabung grup patungan "${G.nama}" di aplikasi Split Bill: Bayar Patungan.\nKode grup: ${G.kode}`;
  try{
    if(isAplikasi()) return await window.Capacitor.Plugins.Share.share({title:"Kode grup", text:t, dialogTitle:"Bagikan kode grup"});
    if(navigator.share) return await navigator.share({text:t});
    await navigator.clipboard.writeText(t); toast("Kode disalin ✓ Tinggal tempel ke teman.");
  }catch(e){ if(e && e.name!=="AbortError" && !/cancel/i.test(e.message||"")){ try{ await navigator.clipboard.writeText(t); toast("Kode disalin ✓"); }catch(x){ toast("Kode grup: "+G.kode); } } }
}
function tanyaSaya(){
  if(!G || $("layar-saya").style.display==="flex") return;
  $("saya-pilih").innerHTML = (G.anggota||[]).map(n=>`<span class="chip" onclick="pilihSaya(${jsArg(n)})">${esc(n)}</span>`).join("") || `<span class="small">Belum ada nama di grup ini.</span>`;
  $("layar-saya").style.display = "flex";
}
function pilihSaya(n){
  const g = bacaGrupLokal(), it = g.daftar.find(x=>x.gid===GID); if(it){ it.saya = n; simpanGrupLokal(g); }
  if(LOGIN_GOOGLE && GID && uid) FB.updateDoc(FB.doc(db,"grup",GID), {["saya."+uid]:n}).catch(()=>{});
  bawaanGid = null; $("layar-saya").style.display = "none"; render(); toast(`Halo, ${n} 👋`);
}
async function sayaBaru(){
  const n = $("saya-baru").value.trim(); if(!n) return;
  if(!(D.anggota||[]).some(a=>a.toLowerCase()===n.toLowerCase())){ if(!(await kirim("anggota", {nama:n}))) return; }
  $("saya-baru").value = ""; pilihSaya((D.anggota||[]).find(a=>a.toLowerCase()===n.toLowerCase()) || n);
}
window.addEventListener("online", ()=>olah()); window.addEventListener("offline", ()=>olah());
