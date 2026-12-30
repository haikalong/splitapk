/* ---------- Menyimpan (lokal) ---------- */
function status(id, kelas, teks){ const e=$(id); if(!e) return; e.className="status "+(kelas||""); e.textContent=teks||""; }
async function panggil(){ toast("Fitur ini tidak tersedia di versi ini.", true); return null; }
const idBaru = ()=>{ D.seq = (D.seq||0)+1; return D.seq; };
function wajibNama(n){ if(!D.anggota.includes(String(n).trim())) throw new Error(`Nama "${n}" tidak ada di daftar anggota.`); }
function lokal(aksi, d){
  if(aksi==="transaksi"){
    if(!d.tanggal || !String(d.tempat||"").trim()) throw new Error("Isi tanggal dan tempat.");
    if(!(Number(d.total)>0)) throw new Error("Total harus lebih dari 0.");
    wajibNama(d.pembayar);
    let peserta = "";
    if(d.cara==="Rata"){
      const list = (d.peserta||[]).map(x=>String(x).trim()).filter(Boolean);
      if(!list.length) throw new Error("Pilih minimal satu peserta.");
      list.forEach(wajibNama); peserta = list.join(", ");
    } else if(d.cara==="Per menu"){
      if(!(d.menu||[]).length) throw new Error("Isi minimal satu menu.");
      d.menu.forEach(m=>{ wajibNama(m.nama); if(!(Number(m.harga)>0)) throw new Error("Harga menu harus lebih dari 0."); });
    } else throw new Error("Cara bagi tidak dikenal.");
    const n = idBaru(), id = "T" + String(n).padStart(3,"0");
    const tx = {baris:n, id, tanggal:d.tanggal, tempat:String(d.tempat).trim(), pembayar:d.pembayar, total:Number(d.total), cara:d.cara, peserta};
    if(d.cara==="Per menu"){
      if(d.servis!=null){ tx.servis = Number(d.servis); tx.servisUnit = d.servisUnit==="rp" ? "rp" : "%"; }
      if(d.pajak!=null){ tx.pajak = Number(d.pajak); tx.pajakUnit = d.pajakUnit==="rp" ? "rp" : "%"; }
    }
    D.transaksi.push(tx);
    if(d.cara==="Per menu") d.menu.forEach(m=>D.menu.push({id, nama:m.nama, menu:String(m.menu||""), harga:Number(m.harga)}));
  }
  else if(aksi==="transfer"){
    wajibNama(d.dari); wajibNama(d.ke);
    if(d.dari===d.ke) throw new Error("Pengirim dan penerima tidak boleh sama.");
    if(!(Number(d.jumlah)>0)) throw new Error("Jumlah harus lebih dari 0.");
    D.transfer.push({baris:idBaru(), tanggal:d.tanggal||hariIni(), dari:d.dari, ke:d.ke, jumlah:Number(d.jumlah), catatan:String(d.catatan||"")});
  }
  else if(aksi==="anggota"){
    const nama = String(d.nama||"").trim();
    if(!nama) throw new Error("Nama kosong.");
    if(nama.includes(",")) throw new Error("Nama tidak boleh memakai koma.");
    if(nama.length>30) throw new Error("Nama terlalu panjang (maksimal 30 huruf).");
    if(D.anggota.some(a=>a.toLowerCase()===nama.toLowerCase())) throw new Error("Nama sudah ada.");
    D.anggota.push(nama);
  }
  else if(aksi==="profil"){
    wajibNama(d.nama);
    if((d.rekening||[]).length>2) throw new Error("Maksimal 2 rekening/e-wallet.");
    for(const x of d.rekening||[]){
      if(!x.jenis || x.jenis.length>30) throw new Error("Nama bank/e-wallet wajib diisi (maksimal 30 huruf).");
      if(!/^\+?[0-9][0-9 .\-]{4,29}$/.test(x.nomor)) throw new Error("Nomor hanya boleh angka (5 sampai 30 digit).");
      if(String(x.atasNama||"").length>60) throw new Error("Nama pemilik terlalu panjang.");
    }
  }
  else if(aksi==="hapusAnggota"){
    const n = d.nama;
    const dipakai = D.transaksi.some(t=>t.pembayar===n || String(t.peserta).split(",").map(x=>x.trim()).includes(n))
      || D.menu.some(m=>m.nama===n) || D.transfer.some(t=>t.dari===n || t.ke===n);
    if(dipakai) throw new Error(`${n} sudah dipakai di catatan, jadi tidak bisa dihapus.`);
    D.anggota = D.anggota.filter(a=>a!==n);
  }
  else if(aksi==="hapusTransaksi"){
    const t = D.transaksi.find(x=>x.id===d.id && x.baris===d.baris);
    if(!t) throw new Error("Catatan tidak ditemukan.");
    D.transaksi = D.transaksi.filter(x=>x!==t);
    D.menu = D.menu.filter(m=>m.id!==t.id);
  }
  else if(aksi==="hapusTransfer"){
    const t = D.transfer.find(x=>x.baris===d.baris);
    if(!t) throw new Error("Pembayaran tidak ditemukan.");
    D.transfer = D.transfer.filter(x=>x!==t);
  }
  else throw new Error("Aksi tidak dikenal.");
}
// Satu dokumen rekening per nama. Awalan dan encodeURIComponent membuat nama apa pun sah sebagai ID dokumen.
const refProfil = nama => FB.doc(db, "grup", GID, "profil", "n_" + encodeURIComponent(nama));
// Simpan ke Firestore. Pemeriksaan isian memakai aturan yang sama dengan versi 1 (fungsi lokal) pada salinan data.
// Penulisan tidak ditunggu sampai server membalas: tampilan langsung berubah dari salinan di HP, lalu tersinkron.
async function kirim(aksi, data, tombol){
  if(!G || !GID){ toast("Pilih atau buat grup dulu.", true); tampilGrup(); return false; }
  const d = JSON.parse(JSON.stringify(data||{}));
  const asli = D;
  try{ D = JSON.parse(JSON.stringify(asli)); lokal(aksi, JSON.parse(JSON.stringify(d))); }
  catch(e){ D = asli; toast(e.message||String(e), true); return false; }
  D = asli;
  const ref = FB.doc(db, "grup", GID), saya = grupSaya().saya || "", now = Date.now();
  const gagal = e=>toast("Gagal menyimpan ke server: "+(e.code==="permission-denied" ? "Anda bukan anggota grup ini lagi." : (e.message||e)), true);
  try{
    if(aksi==="transaksi"){
      const tx = {tanggal:d.tanggal, tempat:String(d.tempat).trim(), pembayar:d.pembayar, total:Number(d.total), cara:d.cara,
        peserta: d.cara==="Rata" ? (d.peserta||[]).map(x=>String(x).trim()).filter(Boolean).join(", ") : "",
        oleh:saya, waktu:now, dibuat:FB.serverTimestamp()};
      if(d.cara==="Per menu"){
        tx.menu = d.menu.map(m=>({nama:m.nama, menu:String(m.menu||""), harga:Number(m.harga)}));
        if(d.servis!=null){ tx.servis = Number(d.servis); tx.servisUnit = d.servisUnit==="rp" ? "rp" : "%"; }
        if(d.pajak!=null){ tx.pajak = Number(d.pajak); tx.pajakUnit = d.pajakUnit==="rp" ? "rp" : "%"; }
      }
      FB.addDoc(FB.collection(db, "grup", GID, "transaksi"), tx).catch(gagal);
    } else if(aksi==="transfer"){
      FB.addDoc(FB.collection(db, "grup", GID, "transfer"), {tanggal:d.tanggal||hariIni(), dari:d.dari, ke:d.ke, jumlah:Number(d.jumlah), catatan:String(d.catatan||""), oleh:saya, waktu:now, dibuat:FB.serverTimestamp()}).catch(gagal);
    } else if(aksi==="anggota"){
      FB.updateDoc(ref, {anggota:FB.arrayUnion(String(d.nama).trim()), diubah:FB.serverTimestamp()}).catch(gagal);
    } else if(aksi==="profil"){
      const nama = String(d.nama).trim();
      const ringkas = l => l.length ? l.map(x=>`${x.jenis} ${x.nomor}${x.atasNama?" a.n. "+x.atasNama:""}`).join(" ; ") : "(kosong)";
      FB.addDoc(FB.collection(db, "grup", GID, "log"), {jenis:"Rekening", isi:`${nama}: ${ringkas(profilDari(nama).rekening)} → ${ringkas(d.rekening)}`, oleh:saya, waktu:now}).catch(gagal);
      FB.setDoc(refProfil(nama), {nama, rekening:d.rekening, oleh:saya, waktu:now}).catch(gagal);
    } else if(aksi==="hapusAnggota"){
      FB.deleteDoc(refProfil(d.nama)).catch(gagal);   // nomor rekening ikut terhapus
      FB.updateDoc(ref, {anggota:D.anggota.filter(a=>a!==d.nama), diubah:FB.serverTimestamp()}).catch(gagal);
    } else if(aksi==="hapusTransaksi"){
      const t = D.transaksi.find(x=>x.id===d.id && x.baris===d.baris);
      FB.addDoc(FB.collection(db, "grup", GID, "log"), {jenis:"Makan bersama", isi:`${t.tempat} · ${rp(t.total)} · dibayar ${t.pembayar} · ${fmtTgl(t.tanggal)}`, oleh:saya, waktu:now}).catch(gagal);
      FB.deleteDoc(FB.doc(db, "grup", GID, "transaksi", t.doc)).catch(gagal);
    } else if(aksi==="hapusTransfer"){
      const t = D.transfer.find(x=>x.baris===d.baris);
      FB.addDoc(FB.collection(db, "grup", GID, "log"), {jenis:"Pembayaran", isi:`${t.dari} → ${t.ke} · ${rp(t.jumlah)} · ${fmtTgl(t.tanggal)}`, oleh:saya, waktu:now}).catch(gagal);
      FB.deleteDoc(FB.doc(db, "grup", GID, "transfer", t.doc)).catch(gagal);
    } else throw new Error("Aksi tidak dikenal.");
    return true;
  }catch(e){ toast(e.message||String(e), true); return false; }
}
async function hapusAnggota(n){
  if(!confirm(`Hapus ${n} dari daftar anggota?`)) return;
  const ok = await kirim("hapusAnggota", {nama:n});
  if(ok) toast("Anggota dihapus ✓");
  return ok;
}


/* Anggota */
async function tambahAnggota(){
  const nama = $("namaBaru").value.trim(); if(!nama) return;
  if(await kirim("anggota", {nama}, document.querySelector(".addm button"))){ $("namaBaru").value=""; toast("Anggota ditambahkan ✓"); }
}
