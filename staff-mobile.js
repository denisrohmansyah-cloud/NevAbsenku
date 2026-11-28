/* Data adapter for the STAF mobile dashboard. Reads existing app data only. */
(function(){
 "use strict";
 const $=id=>document.getElementById(id);
 const esc=value=>String(value??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
 const dateWIB=()=>new Intl.DateTimeFormat("sv-SE",{timeZone:"Asia/Jakarta",year:"numeric",month:"2-digit",day:"2-digit"}).format(new Date());
 const prettyDate=()=>new Intl.DateTimeFormat("id-ID",{timeZone:"Asia/Jakarta",weekday:"long",day:"numeric",month:"long",year:"numeric"}).format(new Date());
 window.staffRenderMobileHome=function(attendance,recent){
  if(typeof currentUser==="undefined"||!currentUser||currentUser.role!=="STAF")return;
  const name=String(currentUser.name||"Staf").trim();
  if($("staffMobileName"))$("staffMobileName").textContent=name.split(/\s+/)[0];
  if($("staffMobileAvatar"))$("staffMobileAvatar").textContent=(name.charAt(0)||"S").toUpperCase();
  if($("staffMobileMeta"))$("staffMobileMeta").textContent="STAF"+(currentUser.division?" · "+currentUser.division:"");
  if($("staffMobileDate"))$("staffMobileDate").textContent=prettyDate();
  const mine=Array.isArray(attendance)?attendance:[];
  const counts={Hadir:0,Izin:0,Sakit:0};
  mine.forEach(row=>{if(Object.prototype.hasOwnProperty.call(counts,row.status))counts[row.status]++;});
  if($("mobileStafTotalHadir"))$("mobileStafTotalHadir").textContent=counts.Hadir;
  if($("mobileStafTotalIzin"))$("mobileStafTotalIzin").textContent=counts.Izin;
  if($("mobileStafTotalSakit"))$("mobileStafTotalSakit").textContent=counts.Sakit;
  const recentEl=$("mobileStafRecentAttendance");
  if(recentEl)recentEl.innerHTML=(recent||[]).length&&typeof attendanceTable==="function"?attendanceTable(recent,false):'<div class="staff-mobile-empty">Belum ada riwayat kehadiran.</div>';
  const all=typeof load==="function"&&typeof DB!=="undefined"?load(DB.sessions):[];
  const sessions=(Array.isArray(all)?all:[]).filter(s=>s&&s.date===dateWIB()&&(!s.division||s.division==="-"||s.division===currentUser.division))
   .sort((a,b)=>String(a.start||"").localeCompare(String(b.start||"")));
  const mineToday=mine.filter(a=>a.date===dateWIB());
  const schedule=$("staffTodaySchedule");
  if(!schedule)return;
  if(!sessions.length){schedule.innerHTML='<div class="staff-mobile-empty">Tidak ada jadwal kegiatan hari ini.</div>';return;}
  schedule.innerHTML=sessions.slice(0,5).map(s=>{
   const rec=mineToday.find(a=>a.sessionId===s.id);
   const status=rec?.status||"Belum absen";
   return '<div class="staff-mobile-schedule-item"><span class="schedule-icon"><i class="fa-regular fa-calendar-check"></i></span><div class="schedule-main"><strong>'+esc(s.activity||"Kegiatan")+'</strong><span><i class="fa-regular fa-clock"></i> '+esc(s.start||"-")+' – '+esc(s.end||"-")+'</span><span><i class="fa-solid fa-location-dot"></i> '+esc(s.location||"Lokasi belum ditentukan")+'</span><span>Status: '+esc(status)+'</span></div></div>';
  }).join("");
 };
 let moreDialog=null;
 function closeMoreDialog(){if(!moreDialog)return;moreDialog.remove();moreDialog=null;document.body.classList.remove("staff-more-open");}
 window.staffOpenMore=function(){
  if(typeof currentUser==="undefined"||!currentUser||currentUser.role!=="STAF")return;
  if(moreDialog){closeMoreDialog();return;}
  const items=[{page:"staff-evaluation",label:"Penilaian Saya",icon:"fa-star",desc:"Lihat hasil evaluasi staf"},{page:"settings",label:"Pengaturan",icon:"fa-user-gear",desc:"Pengaturan akun dan aplikasi"}];
  moreDialog=document.createElement("div");moreDialog.className="staff-more-overlay";
  moreDialog.innerHTML="<section class=\"staff-more-sheet\" role=\"dialog\" aria-modal=\"true\" aria-labelledby=\"staffMoreTitle\"><header><div><h2 id=\"staffMoreTitle\">Menu Lainnya</h2><p>Fitur tambahan akun STAF</p></div><button type=\"button\" class=\"staff-more-close\" aria-label=\"Tutup menu\"><i class=\"fa-solid fa-xmark\"></i></button></header><div class=\"staff-more-grid\"></div></section>";
  const grid=moreDialog.querySelector(".staff-more-grid");
  items.forEach(item=>{const button=document.createElement("button");button.type="button";button.className="staff-more-item";button.dataset.page=item.page;button.innerHTML="<span class=\"staff-more-icon\"><i class=\"fa-solid "+item.icon+"\"></i></span><span><strong>"+item.label+"</strong><small>"+item.desc+"</small></span><i class=\"fa-solid fa-chevron-right staff-more-arrow\"></i>";grid.appendChild(button);});
  document.body.appendChild(moreDialog);document.body.classList.add("staff-more-open");
  moreDialog.addEventListener("click",event=>{if(event.target===moreDialog||event.target.closest(".staff-more-close")){closeMoreDialog();return;}const button=event.target.closest("[data-page]");if(button){const page=button.dataset.page;closeMoreDialog();if(typeof showPage==="function")showPage(page);}});
  document.addEventListener("keydown",event=>{if(event.key==="Escape")closeMoreDialog();},{once:true});
  moreDialog.querySelector(".staff-more-close").focus();
 };
})();
