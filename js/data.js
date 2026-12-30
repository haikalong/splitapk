/* ---------- Data ---------- */
async function muat(){
  D = KOSONG(); render();
  { const g = bacaGrupLokal(); if(!(g.aktif && g.daftar.some(x=>x.gid===g.aktif))) tampilGrup("awal"); }
  try{
    FB = await import(new URL("vendor/firebase.mjs", document.baseURI).href);
    const app = FB.initializeApp(FIREBASE);
    try{ db = FB.initializeFirestore(app, {localCache: FB.persistentLocalCache({tabManager: FB.persistentMultipleTabManager()})}); }
    catch(e){ db = FB.initializeFirestore(app, {}); }
    AUTH = FB.getAuth(app);
    FB.onAuthStateChanged(AUTH, u=>{ gantiAkun(u); });
  }catch(e){ $("sub").textContent = "Gagal memuat"; toast("Gagal memuat: "+(e.message||e), true); }
}
function bukaAktif(){
  const g = bacaGrupLokal();
  if(!uid){ G = null; GID = null; D = KOSONG(); render(); $("grup-nama").textContent = "Pilih grup"; $("sub").textContent = BEBAS ? "Tanpa grup, tanpa internet" : (LOGIN_GOOGLE ? "Belum masuk akun" : "Menghubungkan…"); aturMode(); if(!BEBAS) tampilGrup(); return; }
  if(g.aktif && g.daftar.some(x=>x.gid===g.aktif)) langganan(g.aktif);
  else { G = null; GID = null; D = KOSONG(); render(); if(!BEBAS) tampilGrup(); else $("sub").textContent = "Split cepat · tanpa grup"; }
}
function lepasSemua(){ lepas.forEach(f=>{ try{ f(); }catch(e){} }); lepas = []; }
function langganan(gid){
  lepasSemua(); GID = gid; aturMode(); G = null; mentah = {transaksi:[], transfer:[], log:[], profil:[]}; D = KOSONG();
  const info = grupSaya();
  $("grup-nama").textContent = info.nama || "Grup"; $("sub").textContent = "Memuat data grup…"; render();
  const ref = FB.doc(db, "grup", gid);
  const gagal = e=>{
    if(GID!==gid) return;
    if(e && e.code==="permission-denied"){ keluarLokal(gid); toast("Grup ini sudah dihapus atau Anda bukan anggotanya lagi.", true); }
    else toast("Gagal memuat grup: "+(e.message||e), true);
  };
  lepas.push(FB.onSnapshot(ref, snap=>{
    if(GID!==gid) return;
    if(!snap.exists()){ keluarLokal(gid); toast("Grup ini sudah dihapus.", true); return; }
    G = snap.data();
    if(!(G.uids||[]).includes(uid)){ keluarLokal(gid); return; }
    const g = bacaGrupLokal(), it = g.daftar.find(x=>x.gid===gid), sayaServer = (G.saya||{})[uid];
    if(it && (it.nama!==G.nama || it.kode!==G.kode || (sayaServer && it.saya!==sayaServer))){ it.nama = G.nama; it.kode = G.kode; if(sayaServer) it.saya = sayaServer; simpanGrupLokal(g); }
    olah();
    if(!grupSaya().saya) tanyaSaya();
  }, gagal));
  for(const k of ["transaksi","transfer","log","profil"]){
    lepas.push(FB.onSnapshot(FB.collection(db, "grup", gid, k), {includeMetadataChanges:true}, snap=>{
      if(GID!==gid) return;
      mentah[k] = snap.docs.map(d=>({doc:d.id, ...d.data()}));
      mentah.tunda = snap.metadata.hasPendingWrites; mentah.cache = snap.metadata.fromCache;
      olah();
    }, gagal));
  }
}
const waktuLokal = ms => { const d = new Date(ms); d.setMinutes(d.getMinutes()-d.getTimezoneOffset()); return d.toISOString().slice(0,16).replace("T"," "); };
// Ubah data mentah Firestore ke bentuk yang dipakai tampilan (sama seperti versi 1)
function olah(){
  if(!G) return;
  const urut = (a,b)=>(a.waktu||0)-(b.waktu||0) || String(a.doc).localeCompare(String(b.doc));
  const tx = [...mentah.transaksi].sort(urut), menu = [];
  D = {anggota:[...(G.anggota||[])], transaksi:[], menu, transfer:[], log:[...mentah.log].sort((a,b)=>(b.waktu||0)-(a.waktu||0)), profil:{}};
  for(const p of mentah.profil) if(p.nama) D.profil[p.nama] = {rekening:p.rekening||[], diubah:p.waktu ? waktuLokal(p.waktu) : ""};
  tx.forEach((t,i)=>{
    const id = "T" + String(i+1).padStart(3,"0");
    D.transaksi.push({baris:i+1, id, doc:t.doc, tanggal:t.tanggal, tempat:t.tempat, pembayar:t.pembayar, total:Number(t.total)||0, cara:t.cara, peserta:t.peserta||"",
      servis:t.servis, servisUnit:t.servisUnit, pajak:t.pajak, pajakUnit:t.pajakUnit, oleh:t.oleh});
    (t.menu||[]).forEach(m=>menu.push({id, nama:m.nama, menu:m.menu||"", harga:Number(m.harga)||0}));
  });
  [...mentah.transfer].sort(urut).forEach((t,i)=>D.transfer.push({baris:i+1, doc:t.doc, tanggal:t.tanggal, dari:t.dari, ke:t.ke, jumlah:Number(t.jumlah)||0, catatan:t.catatan||"", oleh:t.oleh}));
  $("grup-nama").textContent = G.nama || "Grup";
  $("sub").textContent = `${(G.uids||[]).length} anggota pakai aplikasi · ${mentah.tunda ? "menyimpan…" : (mentah.cache && !navigator.onLine ? "offline, tersimpan di HP" : "tersinkron")}`;
  render();
}
