/* Pemuat: memasang komponen HTML dari folder components/, lalu menjalankan
   skrip di folder js/ satu per satu sesuai urutan. Skrip baru boleh berjalan
   setelah semua komponen terpasang, karena skrip langsung memakai elemennya. */
const SKRIP = ["inti", "akun", "data", "hitung", "tampilan", "catat", "biaya", "simpan", "cadangan", "grup", "pelunasan", "profil", "struk-ai", "split-cepat", "kartu", "peringkat", "riwayat-cepat", "hasil", "mulai"];

async function pasangKomponen(){
  const slot = [...document.querySelectorAll("[data-komponen]")];
  await Promise.all(slot.map(async el=>{
    const r = await fetch("components/" + el.dataset.komponen + ".html");
    if(!r.ok) throw new Error("Komponen " + el.dataset.komponen + " gagal dimuat (" + r.status + ")");
    el.outerHTML = await r.text();
  }));
}
function jalankanSkrip(nama){
  return new Promise((ok, gagal)=>{
    const s = document.createElement("script");
    s.src = "js/" + nama + ".js";
    s.onload = ok; s.onerror = ()=>gagal(new Error("Skrip " + nama + " gagal dimuat"));
    document.body.appendChild(s);
  });
}
(async ()=>{
  try{
    await pasangKomponen();
    for(const n of SKRIP) await jalankanSkrip(n);
  }catch(e){
    document.body.insertAdjacentHTML("afterbegin", '<div class="status err galat-muat">Aplikasi gagal dimuat: ' + String(e.message||e).replace(/[<>&]/g,"") + '</div>');
  }
})();
