/* ---------- Form makan ---------- */
let mKetik = null;   // total yang diketik sendiri; null = ikut jumlah harga menu
function mPakaiMenu(){ mKetik = null; preview(); }
function setCara(c){
  cara = c;
  if(c==="Rata" && mKetik>0) $("m-tot").value = mKetik;
  $("seg-rata").classList.toggle("on", c==="Rata"); $("seg-menu").classList.toggle("on", c!=="Rata");
  $("box-rata").style.display = c==="Rata"?"block":"none"; $("box-menu").style.display = c==="Rata"?"none":"block";
  preview();
}
function tambahBarisMenu(){
  const div = document.createElement("div"); div.className="menu-row";
  const ke = $("menu-rows").children.length, ang = D?D.anggota:[];
  div.innerHTML = `<select oninput="preview()">${ang.map((n,i)=>`<option ${ang.length&&i===ke%ang.length?"selected":""}>${esc(n)}</option>`).join("")}</select>
    <input placeholder="Menu" oninput="preview()"><input type="number" inputmode="numeric" placeholder="Harga" oninput="preview()">
    <button class="x" onclick="this.parentElement.remove();preview()">×</button>`;
  $("menu-rows").appendChild(div); preview();
}
function bacaMenu(){
  if(itemsStruk){
    const out = [];
    itemsStruk.forEach(it=>{
      const h = Number(it.harga)||0, u = it.untuk||[];
      if(h>0 && u.length) u.forEach(n=>out.push({nama:n, menu:(it.menu||"")+(u.length>1?` (dibagi ${u.length})`:""), harga:h/u.length}));
    });
    return out;
  }
  return [...document.querySelectorAll("#menu-rows .menu-row")].map(r=>{
    const [s,m,h] = r.querySelectorAll("select,input");
    return {nama:s.value, menu:m.value.trim(), harga:Number(h.value)};
  }).filter(x=>x.harga>0);
}
function preview(){
  if(!D) return;
  let biaya = null, tot = Number($("m-tot").value)||0;
  const sub = itemsStruk ? itemsStruk.reduce((t,it)=>t+(Number(it.harga)||0),0) : bacaMenu().reduce((t,r)=>t+r.harga,0);
  const t = totalPerMenu(sub, mKetik, opsiForm());
  tampilTotal("m-tot", cara!=="Rata", sub, t, "mPakaiMenu()");
  if(cara!=="Rata"){ biaya = t.b; tot = t.total; }
  const byr = $("m-byr").value;
  let html = "";
  if(cara==="Rata"){
    const p = [...document.querySelectorAll("#m-peserta .chip.on")].map(e=>e.dataset.n);
    $("m-jml").textContent = p.length ? `${p.length} dari ${D.anggota.length} orang ikut` : "Belum ada yang dipilih. Ketuk nama yang ikut.";
    if(!p.length) html = `<span class="warn">Pilih minimal satu peserta.</span>`;
    else { const s = tot/p.length; html = p.map(n=>`<div><span>${esc(n)}${n===byr?" (yang bayar)":""}</span><b>${rp(s)}</b></div>`).join(""); }
  } else {
    const rows = bacaMenu(), sum = rows.reduce((s,r)=>s+r.harga,0);
    const belum = itemsStruk ? itemsStruk.filter(it=>Number(it.harga)>0 && !(it.untuk||[]).length).length : 0;
    if(belum) html = `<span class="warn">${belum} menu belum dipilih siapa yang makan.</span>`;
    if(!rows.length) html = `<span class="warn">Isi minimal satu menu beserta harganya.</span>`;
    else {
      const sumAll = itemsStruk ? itemsStruk.reduce((s,it)=>s+(Number(it.harga)||0),0) : sum;
      const f = tot>0 ? tot/(belum ? sumAll : sum) : 1, by = {};
      rows.forEach(r=>by[r.nama]=(by[r.nama]||0)+r.harga*f);
      html = Object.entries(by).map(([n,v])=>`<div><span>${esc(n)}${n===byr?" (yang bayar)":""}</span><b>${rp(v)}</b></div>`).join("");
      if(!belum && tot>0){
        const rin = rincianBiaya(sum, biaya);
        if(rin.length>1) html += `<div class="rincian-biaya">${rin.map(x=>`<div class="small"><span>${esc(x.ket)}</span><span>${rp(x.jml)}</span></div>`).join("")}<div class="small tebal"><span>Total</span><span>${rp(tot)}</span></div></div>`;
      }
      if(tot>0 && sub-tot>=1) html += `<span class="warn">Total struk lebih kecil dari jumlah harga menu. Periksa lagi.</span>`;
      if(belum) html = `<span class="warn">${belum} menu belum dipilih siapa yang makan.</span>` + html;
    }
  }
  $("m-prev").innerHTML = tot>0 ? `<div class="prev-judul"><span>Bagian masing-masing</span></div>`+html : `<span class="small">${cara==="Rata" ? "Isi total struk" : "Isi menu dan harganya"} untuk melihat bagian masing-masing.</span>`;
}
document.addEventListener("input", e=>{
  if(e.target.id==="m-tot"){ mKetik = Number(e.target.value) || null; preview(); }
  else if(e.target.id==="m-byr") preview();
});
$("m-tot").addEventListener("blur", preview);   // kolom yang dikosongkan kembali diisi otomatis


const mTotal = ()=>totalPerMenu(itemsStruk ? itemsStruk.reduce((t,it)=>t+(Number(it.harga)||0),0) : bacaMenu().reduce((t,r)=>t+r.harga,0), mKetik, opsiForm()).total;

/* Simpan catatan makan */
async function kirimMakan(){
  preview();
  const data = {tanggal:$("m-tgl").value, tempat:$("m-tmp").value.trim(), pembayar:$("m-byr").value, total: cara==="Rata" ? Number($("m-tot").value) : mTotal(), cara};
  if(!data.tanggal||!data.tempat||!(data.total>0)) return toast(cara==="Rata" ? "Isi tanggal, tempat, dan total." : "Isi tanggal, tempat, dan harga menu.", true);
  if(cara==="Rata"){ data.peserta = [...document.querySelectorAll("#m-peserta .chip.on")].map(e=>e.dataset.n); if(!data.peserta.length) return toast("Pilih peserta.", true); }
  else {
    if(itemsStruk && itemsStruk.some(it=>Number(it.harga)>0 && !(it.untuk||[]).length)) return toast("Masih ada menu yang belum dipilih siapa yang makan.", true);
    data.menu = bacaMenu().map(m=>({...m, harga: Math.round(m.harga*100)/100}));
    data.servis = persen($("m-servis").value); data.pajak = persen($("m-pajak").value);
    data.servisUnit = $("m-servis-u").value; data.pajakUnit = $("m-pajak-u").value;
    if(!data.menu.length) return toast("Isi menu dan harga.", true);
  }
  if(await kirim("transaksi", data, $("m-kirim"))){
    toast("Tersimpan ✓"); document.querySelectorAll("#m-peserta .chip.on").forEach(e=>e.classList.remove("on")); $("m-tmp").value=""; $("m-tot").value=""; mKetik=null; $("m-servis").value=""; $("m-pajak").value=""; $("menu-rows").innerHTML=""; tambahBarisMenu(); tambahBarisMenu();
    tutupStruk(); buka("ringkasan");
  }
}
function pilihSemuaPeserta(){
  const c = [...document.querySelectorAll("#m-peserta .chip")], semua = c.length && c.every(e=>e.classList.contains("on"));
  c.forEach(e=>e.classList.toggle("on", !semua)); preview();
}
