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
 window.staffOpenMore=function(){
  const more=document.querySelector('#nevBottomNav .nev-nav-item[data-action="more"]');
  if(more){more.click();return;}
  if(typeof toggleSidebar==="function")toggleSidebar();
 };
})();
