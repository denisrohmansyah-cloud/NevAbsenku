/* Staff mobile dashboard and real aspiration flows. Existing HRD/KOOR navigation is untouched. */
(function(){
"use strict";
const $=id=>document.getElementById(id);
let aspirations=[];
let aspirationTab="create";
const escapeHtml=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const dateText=s=>{try{return new Intl.DateTimeFormat("id-ID",{timeZone:"Asia/Jakarta",day:"numeric",month:"short",year:"numeric",hour:"2-digit",minute:"2-digit"}).format(new Date(s));}catch(e){return String(s||"");}};
const todayWib=()=>new Intl.DateTimeFormat("en-CA",{timeZone:"Asia/Jakarta",year:"numeric",month:"2-digit",day:"2-digit"}).format(new Date());
function isStaff(){return typeof currentUser!=="undefined"&&currentUser?.role==="STAF";}
window.staffRenderMobileHome=function(attendance,recent){
  if(!isStaff()||!$("staffMobileName"))return;
  $("staffMobileName").textContent="Halo, "+(currentUser.name||"Staf");
  $("staffMobileAvatar").textContent=String(currentUser.name||"S").trim().charAt(0).toUpperCase();
  $("staffMobileMeta").textContent="Staf · "+(currentUser.username||"");
  $("staffMobileDate").textContent=new Intl.DateTimeFormat("id-ID",{timeZone:"Asia/Jakarta",weekday:"long",day:"numeric",month:"long"}).format(new Date());
  const counts={Hadir:0,Izin:0,Sakit:0};
  (attendance||[]).forEach(a=>{if(Object.prototype.hasOwnProperty.call(counts,a.status))counts[a.status]++;});
  $("mobilestafTotalHadir").textContent=counts.Hadir;
  $("mobilestafTotalIzin").textContent=counts.Izin;
  $("mobilestafTotalSakit").textContent=counts.Sakit;
  $("mobilestafRecentAttendance").innerHTML=(recent||[]).length&&typeof attendanceTable==="function"?attendanceTable(recent,false):'<div class="staff-mobile-empty">Belum ada riwayat kehadiran.</div>';
  const sessions=typeof load==="function"&&typeof DB!=="undefined"?load(DB.sessions):[];
  const date=todayWib();
  const todays=(Array.isArray(sessions)?sessions:[]).filter(s=>s.date===date&&s.active!==false&&s.attendanceSubmitted!==true&&(!s.division||s.division==="-"||s.division===currentUser.division)).sort((a,b)=>String(a.start||"").localeCompare(String(b.start||"")));
  $("staffTodaySchedule").innerHTML=todays.length?todays.slice(0,4).map(s=>'<button type="button" class="staff-mobile-schedule-item" data-open-calendar><i class="fa-regular fa-calendar-days"></i><div><strong>'+escapeHtml(s.activity||"Kegiatan")+'</strong><span><i class="fa-regular fa-clock"></i> '+escapeHtml(s.start||"-")+' – '+escapeHtml(s.end||"-")+'</span><span><i class="fa-solid fa-location-dot"></i> '+escapeHtml(s.location||"Lokasi belum ditentukan")+'</span></div><i class="fa-solid fa-chevron-right"></i></button>').join(""):'<div class="staff-mobile-empty">Tidak ada jadwal aktif hari ini.</div>';
  $("staffTodaySchedule").querySelectorAll("[data-open-calendar]").forEach(btn=>btn.addEventListener("click",()=>showPage("staf-calendar")));
  const warnings=typeof load==="function"&&typeof DB!=="undefined"&&DB.warnings?load(DB.warnings):[];
  const unread=(Array.isArray(warnings)?warnings:[]).filter(w=>w.targetId===currentUser.id&&!w.readAt).length;
  const badge=$("staffMobileWarningCount");badge.hidden=!unread;badge.textContent=unread>9?"9+":String(unread);
};
window.staffOpenMore=function(){
  if(!isStaff())return;
  const button=Array.from(document.querySelectorAll("#nevBottomNav .nev-nav-item")).find(x=>/lainnya/i.test(x.getAttribute("aria-label")||""));
  if(button){button.click();return;}
  if(typeof toggleSidebar==="function")toggleSidebar(true);
};
window.staffSetAspirationTab=function(tab){
  if(!isStaff()||!["create","history"].includes(tab))return;
  aspirationTab=tab;
  $("staffAspirationCreate").hidden=tab!=="create";
  $("staffAspirationHistory").hidden=tab!=="history";
  $("staffAspirationDetail").hidden=true;
  document.querySelectorAll("[data-asp-tab]").forEach(b=>{b.classList.toggle("active",b.dataset.aspTab===tab);b.setAttribute("aria-selected",String(b.dataset.aspTab===tab));});
};
window.staffLoadAspirations=async function(){
  if(!isStaff()||!$("staffAspirationList"))return;
  $("staffAspirationList").innerHTML='<div class="staff-aspiration-empty">Memuat riwayat aspirasi…</div>';
  try{
    if(typeof cloudPost!=="function")throw new Error("Koneksi server tidak tersedia.");
    const result=await cloudPost("getAspirations",{},1);
    if(!isStaff())return;
    aspirations=Array.isArray(result.aspirations)?result.aspirations.filter(a=>a.userId===currentUser.id):[];
    renderAspirationList();
  }catch(err){
    $("staffAspirationList").innerHTML='<div class="staff-aspiration-empty">Gagal memuat aspirasi. '+escapeHtml(err.message||"Coba lagi.")+'<br><button type="button" class="btn btn-outline" id="staffRetryAspirations">Coba lagi</button></div>';
    $("staffRetryAspirations")?.addEventListener("click",window.staffLoadAspirations);
  }
};
function renderAspirationList(){
  const el=$("staffAspirationList");if(!el)return;
  if(!aspirations.length){el.innerHTML='<div class="staff-aspiration-empty">Belum ada aspirasi. Buat aspirasi pertama Anda.</div>';return;}
  el.innerHTML=aspirations.map(a=>'<button type="button" class="staff-aspiration-card" data-asp-id="'+escapeHtml(a.id)+'"><span class="staff-aspiration-status" data-status="'+escapeHtml(a.status)+'"><i class="fa-solid fa-circle-check"></i> '+escapeHtml(a.status)+'</span><strong>'+escapeHtml(a.title)+'</strong><small>'+escapeHtml(dateText(a.createdAt))+' · '+escapeHtml(a.category)+'</small><p>'+escapeHtml(String(a.body||"").slice(0,105))+'</p></button>').join("");
  el.querySelectorAll("[data-asp-id]").forEach(btn=>btn.addEventListener("click",()=>window.staffShowAspiration(btn.dataset.aspId)));
}
window.staffShowAspiration=function(id){
  if(!isStaff())return;
  const a=aspirations.find(x=>x.id===id);if(!a)return;
  $("staffAspirationCreate").hidden=true;$("staffAspirationHistory").hidden=true;
  const el=$("staffAspirationDetail");el.hidden=false;
  el.innerHTML='<div class="staff-aspiration-detail"><button type="button" class="btn btn-outline" id="staffAspBack"><i class="fa-solid fa-arrow-left"></i> Kembali ke Riwayat</button><p><span class="staff-aspiration-status" data-status="'+escapeHtml(a.status)+'">'+escapeHtml(a.status)+'</span></p><h3>'+escapeHtml(a.title)+'</h3><small>'+escapeHtml(dateText(a.createdAt))+' · '+escapeHtml(a.category)+'</small><h4>Isi Aspirasi</h4><p class="detail-text">'+escapeHtml(a.body)+'</p>'+(a.hasAttachment?'<h4>Lampiran</h4><button type="button" class="btn btn-outline" id="staffAspDownload"><i class="fa-solid fa-download"></i> '+escapeHtml(a.attachmentName||"Unduh lampiran")+'</button>':'')+'<h4>Tanggapan HRD</h4>'+(a.hrdResponse?'<p class="detail-text reply">'+escapeHtml(a.hrdResponse)+'</p><small>'+escapeHtml(a.respondedBy||"HRD")+' · '+escapeHtml(dateText(a.respondedAt))+'</small>':'<p class="detail-text">Belum ada tanggapan HRD.</p>')+'</div>';
  $("staffAspBack").addEventListener("click",()=>window.staffSetAspirationTab("history"));
  $("staffAspDownload")?.addEventListener("click",()=>window.staffDownloadAspiration(id));
};
window.staffDownloadAspiration=async function(id){
  try{
    const result=await cloudPost("downloadAspirationAttachment",{id},1);
    const binary=atob(result.base64||"");
    const bytes=Uint8Array.from(binary,c=>c.charCodeAt(0));
    const blob=new Blob([bytes],{type:result.mimeType||"application/octet-stream"});
    const url=URL.createObjectURL(blob);
    const link=document.createElement("a");link.href=url;link.download=String(result.fileName||"lampiran").replace(/[\\/]/g,"_");
    document.body.appendChild(link);link.click();link.remove();
    setTimeout(()=>URL.revokeObjectURL(url),1000);
  }catch(err){if(typeof toast==="function")toast(err.message||"Gagal mengunduh lampiran.","error");}
};
function readAttachment(file){
  return new Promise((resolve,reject)=>{
    if(!file){resolve(null);return;}
    if(file.size>3*1024*1024){reject(new Error("Ukuran lampiran maksimal 3 MB."));return;}
    const allowed=["image/jpeg","image/png","application/pdf"];
    if(!allowed.includes(file.type)){reject(new Error("Lampiran harus JPG, PNG, atau PDF."));return;}
    const reader=new FileReader();
    reader.onload=()=>resolve({name:file.name,mimeType:file.type,data:String(reader.result)});
    reader.onerror=()=>reject(new Error("Gagal membaca lampiran."));
    reader.readAsDataURL(file);
  });
}
window.staffSubmitAspiration=async function(event){
  event.preventDefault();if(!isStaff())return;
  const btn=$("staffAspirationSubmit");
  if(btn.disabled)return;
  const category=$("staffAspirationCategory").value,title=$("staffAspirationTitle").value.trim(),body=$("staffAspirationBody").value.trim();
  if(!category||!title||!body){toast("Kategori, judul, dan isi aspirasi wajib diisi.","error");return;}
  btn.disabled=true;btn.textContent="Mengirim aspirasi…";
  try{
    const attachment=await readAttachment($("staffAspirationFile").files[0]);
    const result=await cloudPost("createAspiration",{category,title,body,attachment},0);
    if(!result.aspiration)throw new Error("Server belum mengonfirmasi penyimpanan aspirasi.");
    $("staffAspirationForm").reset();$("staffAspirationCount").textContent="0";$("staffAspirationFileName").textContent="";
    toast("Aspirasi berhasil dikirim.","success");
    window.staffSetAspirationTab("history");
    await window.staffLoadAspirations();
  }catch(err){toast(err.message||"Gagal mengirim aspirasi.","error");}
  finally{btn.disabled=false;btn.innerHTML='<i class="fa-regular fa-paper-plane"></i> Kirim Aspirasi';}
};
window.staffRefreshAspirationBadge=function(){};
document.addEventListener("DOMContentLoaded",()=>{
  $("staffAspirationBody")?.addEventListener("input",event=>{$("staffAspirationCount").textContent=String(event.target.value.length);});
  $("staffAspirationFile")?.addEventListener("change",event=>{$("staffAspirationFileName").textContent=event.target.files[0]?.name||"";});
});
})();
