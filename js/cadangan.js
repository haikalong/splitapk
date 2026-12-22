/* ---------- Salinan data grup ---------- */
async function cadangkan(){
  if(!G) return toast("Belum ada grup.", true);
  const isi = JSON.stringify({aplikasi:"bayar-patungan", versi:2, grup:G.nama, kode:G.kode, dibuat:new Date().toISOString(), data:D}, null, 2);
  const nama = `salinan-${String(G.nama).replace(/[^a-z0-9]+/gi,"-").toLowerCase()}-${hariIni()}.json`;
  try{
    if(isAplikasi()){
      const P = window.Capacitor.Plugins;
      const tulis = await P.Filesystem.writeFile({path:nama, data:isi, directory:"CACHE", encoding:"utf8"});
      await P.Share.share({title:"Salinan data grup", files:[tulis.uri], dialogTitle:"Simpan salinan ke…"});
    } else { unduh(URL.createObjectURL(new Blob([isi],{type:"application/json"})), nama); toast("Salinan diunduh ✓"); }
  }catch(e){ if(!/cancel/i.test(e.message||"")) toast("Gagal membuat salinan: "+(e.message||e), true); }
}
