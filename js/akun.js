/* ---------- Akun Google ----------
   SAKLAR: LOGIN_GOOGLE = false → Grup patungan memakai ID anonim seperti versi lama
   (tanpa akun). Ubah ke true setelah Web client ID diisi dan firestore-google.rules
   dipublikasikan di Firebase.
   Split cepat bisa dipakai tanpa akun. Grup patungan wajib masuk dengan Google,
   supaya daftar grup ikut akun (tidak hilang saat ganti HP atau pasang ulang).
   Di aplikasi Android, login memakai plugin SocialLogin (Credential Manager),
   lalu token Google diteruskan ke Firebase. Di website memakai jendela popup. */
const GOOGLE_WEB_CLIENT_ID = "";   // Web client ID dari Firebase → Authentication → Google → Web SDK configuration
const LOGIN_GOOGLE = false;
let AUTH = null, AKUN = null;
document.body.classList.toggle("pakai-google", LOGIN_GOOGLE);

const sedangDiAplikasi = ()=>!!(window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform());
const pluginLogin = ()=>window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.SocialLogin;
const adaGoogle = u=>!!(u && !u.isAnonymous && (u.providerData||[]).some(p=>p.providerId==="google.com"));
const batalLogin = e=>/cancel|batal|closed-by-user|popup-closed|user-cancel|16:|\[16\]/i.test(String((e && (e.code||"")) + " " + (e && e.message||"")));

// Token Google dari aplikasi Android (Credential Manager)
async function kredensialAplikasi(){
  const SL = pluginLogin();
  if(!SL) throw new Error("Plugin login Google belum terpasang di aplikasi ini.");
  if(!GOOGLE_WEB_CLIENT_ID) throw new Error("Login Google belum disetel (Web client ID kosong).");
  await SL.initialize({google:{webClientId: GOOGLE_WEB_CLIENT_ID}});
  const r = await SL.login({provider:"google", options:{}});
  const idToken = r && r.result && r.result.idToken;
  if(!idToken) throw new Error("Google tidak mengirim token login. Coba lagi.");
  return FB.GoogleAuthProvider.credential(idToken);
}
function penyediaWeb(){ const p = new FB.GoogleAuthProvider(); p.setCustomParameters({prompt:"select_account"}); return p; }

async function masukGoogle(){
  if(!FB || !AUTH) return status("g-status","err","Belum terhubung ke server. Periksa internet, lalu buka ulang aplikasi.");
  const btn = $("g-google"); if(btn) btn.disabled = true;
  status("g-status","wait","Membuka login Google…");
  try{
    // Pengguna versi lama punya ID anonim yang sudah jadi anggota grup.
    // ID itu disambungkan ke akun Google supaya keanggotaannya tidak hilang.
    const lama = AUTH.currentUser && AUTH.currentUser.isAnonymous ? AUTH.currentUser : null;
    if(sedangDiAplikasi()){
      const cred = await kredensialAplikasi();
      if(lama){
        try{ await FB.linkWithCredential(lama, cred); await lama.getIdToken(true); await setelahMasuk(lama); }
        catch(e){ if(/credential-already-in-use|email-already-in-use/.test(e.code||"")) await FB.signInWithCredential(AUTH, FB.GoogleAuthProvider.credentialFromError(e) || cred); else throw e; }
      } else await FB.signInWithCredential(AUTH, cred);
    } else {
      if(lama){
        try{ await FB.linkWithPopup(lama, penyediaWeb()); await lama.getIdToken(true); await setelahMasuk(lama); }
        catch(e){
          if(/credential-already-in-use|email-already-in-use/.test(e.code||"")){ const c = FB.GoogleAuthProvider.credentialFromError(e); if(c) await FB.signInWithCredential(AUTH, c); else await FB.signInWithPopup(AUTH, penyediaWeb()); }
          else throw e;
        }
      } else await FB.signInWithPopup(AUTH, penyediaWeb());
    }
    status("g-status","");
  }catch(e){
    if(batalLogin(e)) status("g-status","");
    else if(/unauthorized-domain/.test(e.code||"")) status("g-status","err","Domain ini belum diizinkan untuk login Google di Firebase.");
    else if(/network/.test(e.code||"")) status("g-status","err","Tidak ada koneksi internet. Coba lagi.");
    else status("g-status","err","Login Google gagal: "+(e.message||e));
  }finally{ if(btn) btn.disabled = false; }
}

// Dipanggil saat status login berubah (lihat muat() di data.js)
async function gantiAkun(u){
  if(!LOGIN_GOOGLE){
    // Mode tanpa akun: setiap HP memakai ID anonim
    if(u){ if(uid!==u.uid){ uid = u.uid; bukaAktif(); } }
    else FB.signInAnonymously(AUTH).catch(()=>{ $("sub").textContent = "Tidak terhubung"; status("g-status","err","Butuh koneksi internet untuk membuat atau membuka grup. Split cepat tetap bisa dipakai."); if(!BEBAS && !GID) tampilGrup(); });
    return;
  }
  if(adaGoogle(u)){
    if(uid===u.uid) return;
    await setelahMasuk(u);
  } else {
    uid = null; AKUN = null;
    if(GID){ lepasSemua(); GID = null; G = null; }
    tampilAkun(); bukaAktif();
  }
}
async function setelahMasuk(u){
  if(uid===u.uid && AKUN) return;
  const diKelola = $("layar-grup").style.display==="block" && $("g-kelola").style.display==="block";
  uid = u.uid; AKUN = u; tampilAkun();
  $("sub").textContent = "Memuat grup…";
  await sinkronGrup();
  tampilAkun(); bukaAktif();
  // Login dari halaman Grup patungan: tetap di sana supaya bisa langsung buat atau gabung grup
  if(diKelola && !GID) tampilGrup("kelola");
}

// Daftar grup diambil dari server (grup yang mencantumkan akun ini sebagai anggota)
async function sinkronGrup(){
  const g = bacaGrupLokal();
  try{
    const snap = await FB.getDocs(FB.query(FB.collection(db,"grup"), FB.where("uids","array-contains",uid)));
    const ada = new Set();
    snap.docs.forEach(d=>{
      const x = d.data(), saya = (x.saya||{})[uid]; ada.add(d.id);
      const it = g.daftar.find(y=>y.gid===d.id);
      if(it){ it.nama = x.nama; it.kode = x.kode; if(saya) it.saya = saya; }
      else g.daftar.push({gid:d.id, nama:x.nama, kode:x.kode, saya});
    });
    // Grup yang tercatat di HP tapi belum tersambung ke akun ini (misalnya dari versi tanpa akun): gabung ulang.
    for(const it of [...g.daftar]){
      if(ada.has(it.gid)) continue;
      try{ await FB.updateDoc(FB.doc(db,"grup",it.gid), {uids:FB.arrayUnion(uid)}); }
      catch(e){ g.daftar = g.daftar.filter(y=>y.gid!==it.gid); }
    }
  }catch(e){ /* offline: pakai daftar yang tersimpan di HP */ }
  if(g.aktif && !g.daftar.some(x=>x.gid===g.aktif)) g.aktif = null;
  if(!g.aktif && g.daftar.length) g.aktif = g.daftar[0].gid;
  simpanGrupLokal(g);
}

function tampilAkun(){
  const masuk = LOGIN_GOOGLE ? !!AKUN : true;
  $("g-masuk").style.display = masuk ? "none" : "block";
  $("g-isi").style.display = masuk ? "block" : "none";
  $("g-akun").style.display = LOGIN_GOOGLE && AKUN ? "flex" : "none";
  if(!AKUN){ $("g-akun").innerHTML = ""; return; }
  const nama = AKUN.displayName || (AKUN.email||"Akun Google").split("@")[0];
  $("g-akun").innerHTML = `<span class="akun-inisial">${esc(nama.charAt(0).toUpperCase())}</span>
    <span class="akun-info"><b>${esc(nama)}</b><small>${esc(AKUN.email||"")}</small></span>
    <button class="btn btn-ghost btn-s" onclick="keluarAkun()">Keluar</button>`;
}

async function keluarAkun(){
  if(!confirm("Keluar dari akun Google di HP ini?\n\nGrup dan catatan tetap tersimpan di akun Anda. Masuk lagi kapan saja untuk membukanya.")) return;
  lepasSemua(); GID = null; G = null; simpanGrupLokal({aktif:null, daftar:[]});
  try{ if(sedangDiAplikasi() && pluginLogin()) await pluginLogin().logout({provider:"google"}); }catch(e){}
  try{ await FB.signOut(AUTH); toast("Anda sudah keluar dari akun."); }catch(e){ toast("Gagal keluar: "+(e.message||e), true); }
}

// Hapus akun: wajib ada di dalam aplikasi (aturan Google Play)
async function hapusAkun(){
  if(!AKUN) return;
  if(!confirm("Hapus akun Anda dari Split Bill?\n\n• Anda dikeluarkan dari semua grup.\n• Grup yang anggotanya hanya Anda ikut dihapus beserta seluruh catatannya.\n• Catatan di grup bersama tetap ada untuk anggota lain.\n\nTindakan ini tidak bisa dibatalkan.")) return;
  if(!confirm("Yakin hapus akun sekarang?")) return;
  status("g-status","wait","Menghapus akun…");
  try{
    const snap = await FB.getDocs(FB.query(FB.collection(db,"grup"), FB.where("uids","array-contains",uid)));
    lepasSemua(); GID = null; G = null;
    for(const d of snap.docs){
      const x = d.data(), lain = (x.uids||[]).filter(u=>u!==uid);
      if(!lain.length && x.pembuat===uid) await hapusIsiGrup(d.id, x.kode);
      else {
        const ubah = {uids:FB.arrayRemove(uid), ["saya."+uid]:FB.deleteField(), diubah:FB.serverTimestamp()};
        if(x.pembuat===uid) ubah.pembuat = lain[0];
        await FB.updateDoc(d.ref, ubah);
      }
    }
    await hapusPengguna();
    simpanGrupLokal({aktif:null, daftar:[]});
    status("g-status",""); toast("Akun Anda sudah dihapus.");
  }catch(e){
    if(batalLogin(e)) status("g-status","err","Penghapusan akun dibatalkan.");
    else status("g-status","err","Gagal menghapus akun: "+(e.message||e));
  }
}
async function hapusPengguna(){
  const u = AUTH.currentUser;
  try{ await FB.deleteUser(u); }
  catch(e){
    if(!/requires-recent-login/.test(e.code||"")) throw e;
    // Google meminta login ulang sebelum akun boleh dihapus
    if(sedangDiAplikasi()) await FB.reauthenticateWithCredential(u, await kredensialAplikasi());
    else await FB.reauthenticateWithPopup(u, penyediaWeb());
    await FB.deleteUser(u);
  }
  try{ if(sedangDiAplikasi() && pluginLogin()) await pluginLogin().logout({provider:"google"}); }catch(e){}
}
