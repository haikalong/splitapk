/* ---------- Riwayat Split cepat ----------
   Setiap hasil Split cepat disimpan di HP ini saja (localStorage), tidak dikirim ke server.
   Tersimpan otomatis saat hasil dibagikan atau disimpan sebagai gambar, saat mulai split baru,
   atau lewat tombol "Simpan ke riwayat". */
const RC_KEY = "bayarPatungan.riwayatCepat", RC_MAX = 100;
const rcId = ()=>Date.now().toString(36) + Math.random().toString(36).slice(2,6);
if(!Q.id){ Q.id = rcId(); Q.tgl = hariIni(); qSimpan(); }

function rcBaca(){ try{ const x = JSON.parse(localStorage.getItem(RC_KEY)||"[]"); return Array.isArray(x) ? x : []; }catch(e){ return []; } }
function rcTulis(d){ try{ localStorage.setItem(RC_KEY, JSON.stringify(d.slice(0,RC_MAX))); return true; }catch(e){ toast("Memori HP penuh, riwayat tidak bisa disimpan.", true); return false; } }
// Split dianggap lengkap kalau ada nama, ada struk berisi total, dan tidak ada yang belum beres
function rcLengkap(){ return Q.nama.length>0 && Q.struk.some(s=>s.total>0) && !qTotal().masalah.length; }

function rcSimpan(diam){
  if(!rcLengkap()){ if(!diam) toast("Lengkapi dulu nama dan struknya.", true); return false; }
  const d = qData(), daftar = rcBaca().filter(x=>x.id!==Q.id);
  daftar.unshift({id:Q.id, tgl:Q.tgl||hariIni(), diubah:Date.now(), judul:d.judul, total:d.total, orang:d.orang.length, struk:Q.struk.length,
                  q:JSON.parse(JSON.stringify({nama:Q.nama, struk:Q.struk})), kartu:d});
  if(!rcTulis(daftar)) return false;
  rcHitung();
  if(!diam) toast("Tersimpan di riwayat ✓");
  return true;
}
function rcHitung(){
  const n = rcBaca().length;
  document.querySelectorAll(".rc-jml").forEach(e=>e.textContent = n ? `${n} split tersimpan di HP ini` : "Belum ada split tersimpan");
  const a = $("rc-tautan"); if(a) a.textContent = `Riwayat split cepat${n?` (${n})`:""} ›`;
}
function rcBuka(){
  if(!GID) BEBAS = true;
  $("layar-grup").style.display = "none";
  if(!GID){ $("grup-nama").textContent = "Pilih grup"; $("sub").textContent = "Tanpa grup, tanpa internet"; }
  aturMode(); rcRender(); buka("riwayat-cepat");
}
function rcRender(){
  const d = rcBaca(); rcHitung();
  $("rc-daftar").innerHTML = d.length ? d.map(x=>`
    <div class="rc-item">
      <div class="rc-baris"><div class="rc-judul">${esc(x.judul)}<small>${esc(fmtTgl(x.tgl))} · ${x.orang} orang${x.struk>1?` · ${x.struk} struk`:""}</small></div><b>${rp(x.total)}</b></div>
      <div class="rc-aksi">
        <button class="btn btn-teal btn-s" onclick="rcLihat('${x.id}')">Lihat hasil</button>
        <button class="btn btn-ghost btn-s" onclick="rcLanjut('${x.id}')">Buka lagi</button>
        <button class="btn btn-ghost btn-s rc-hapus" onclick="rcHapus('${x.id}')">Hapus</button>
      </div>
    </div>`).join("")
    : `<div class="empty">Belum ada riwayat. Hasil Split cepat tersimpan di sini setelah dibagikan, disimpan sebagai gambar, atau lewat tombol "Simpan ke riwayat".</div>`;
  $("rc-hapus-semua").style.display = d.length ? "block" : "none";
}
function rcLihat(id){
  const x = rcBaca().find(y=>y.id===id); if(!x) return;
  hasilD = x.kartu;
  $("hasilIsi").innerHTML = qKartuHTML(hasilD);
  $("hasilModal").style.display = "flex"; $("hasilModal").scrollTop = 0;
}
function rcLanjut(id){
  const x = rcBaca().find(y=>y.id===id); if(!x) return;
  const isian = q => JSON.stringify([q.nama, q.struk]);
  if(x.id===Q.id && Q.nama.length && isian(Q)!==isian(x.q)){   // split yang sama sedang diubah: jangan ditimpa versi lama
    qRender(); buka("cepat"); return toast("Split ini masih terbuka. Perubahan terakhir Anda tetap ada.");
  }
  if(x.id!==Q.id && (Q.nama.length || Q.struk.some(s=>s.total||s.items.length))){
    if(rcLengkap()){ if(!rcSimpan(true)) return; }
    else if(!confirm("Split yang sedang dikerjakan belum lengkap dan akan diganti. Lanjutkan?")) return;
  }
  Q = {id:x.id, tgl:x.tgl, nama:JSON.parse(JSON.stringify(x.q.nama)), struk:JSON.parse(JSON.stringify(x.q.struk)), aktif:0};
  qResetFoto(); qRender(); buka("cepat"); toast("Split dibuka. Perubahan tersimpan lagi ke riwayat saat dibagikan.");
}
function rcHapus(id){
  const x = rcBaca().find(y=>y.id===id); if(!x) return;
  if(!confirm(`Hapus "${x.judul}" (${fmtTgl(x.tgl)}) dari riwayat?`)) return;
  rcTulis(rcBaca().filter(y=>y.id!==id)); rcRender(); toast("Dihapus dari riwayat.");
}
function rcHapusSemua(){
  if(!confirm("Hapus semua riwayat Split cepat di HP ini?")) return;
  rcTulis([]); rcRender(); toast("Semua riwayat dihapus.");
}
