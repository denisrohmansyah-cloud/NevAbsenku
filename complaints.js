/* NEV Absenku — STAF complaints and HRD review.
 * All data access is authenticated and validated by Google Apps Script.
 */
(function(){
 "use strict";
 const $=id=>document.getElementById(id);
 const esc=value=>String(value??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
 const formatDate=value=>{
  if(!value)return "-";
  const d=new Date(value);
  return Number.isNaN(d.getTime())?String(value):new Intl.DateTimeFormat("id-ID",{dateStyle:"medium",timeStyle:"short",timeZone:"Asia/Jakarta"}).format(d);
 };
 const statusClass=status=>({"Menunggu":"pending","Diproses":"progress","Selesai":"done","Ditolak":"rejected"}[status]||"pending");
 const makeRequestId=()=>{
  try{if(window.crypto&&typeof window.crypto.randomUUID==="function")return window.crypto.randomUUID().replace(/-/g,"");}catch(ignore){}
  return "REQ"+Date.now().toString(36)+Math.random().toString(36).slice(2)+Math.random().toString(36).slice(2);
 };
 let staffBusy=false,hrdBusy=false,pendingRequestId=null;

 function complaintCard(record,showIdentity){
  const identity=showIdentity
   ? '<div class="complaint-meta"><strong>'+esc(record.staffName||"STAF")+'</strong><span>'+esc(record.username||"-")+' · '+esc(record.division||"-")+'</span></div>'
   : "";
  const reply=record.reviewNote
   ? '<div class="complaint-review"><strong>Tanggapan HRD</strong><p>'+esc(record.reviewNote).replace(/\n/g,"<br>")+'</p><small>'+esc(record.reviewedByName||"HRD")+' · '+esc(formatDate(record.reviewedAt))+'</small></div>'
   : "";
  return '<article class="complaint-card"><div class="complaint-card-top"><span class="complaint-category">'+esc(record.category)+'</span><span class="complaint-status '+statusClass(record.status)+'">'+esc(record.status||"Menunggu")+'</span></div>'+identity+'<h4>'+esc(record.subject)+'</h4><p class="complaint-description">'+esc(record.description).replace(/\n/g,"<br>")+'</p><div class="complaint-card-date">Dikirim '+esc(formatDate(record.submittedAt))+'</div>'+reply+'</article>';
 }

 window.renderStaffComplaints=async function(){
  if(typeof currentUser==="undefined"||!currentUser||currentUser.role!=="STAF")return;
  const list=$("staffComplaintList");if(!list||staffBusy)return;
  staffBusy=true;list.innerHTML='<div class="complaint-empty">Memuat riwayat pengaduan…</div>';
  try{
   const result=await cloudPost("getComplaints",{},1);
   if(!result||!result.ok)throw new Error(result?.error||"Riwayat pengaduan tidak dapat dimuat.");
   const records=Array.isArray(result.records)?result.records:[];
   list.innerHTML=records.length?records.map(item=>complaintCard(item,false)).join(""):'<div class="complaint-empty">Belum ada pengaduan. Gunakan formulir di atas untuk mengirim pengaduan baru.</div>';
  }catch(err){
   list.innerHTML='<div class="complaint-empty complaint-error">'+esc(friendlyCloudError(err))+'</div>';
  }finally{staffBusy=false;}
 };

 window.submitStaffComplaint=async function(event){
  event.preventDefault();
  if(typeof currentUser==="undefined"||!currentUser||currentUser.role!=="STAF")return;
  const form=$("staffComplaintForm"),button=$("staffComplaintSubmit");
  if(!form||!form.reportValidity())return;
  if(button){button.disabled=true;button.setAttribute("aria-busy","true");button.innerHTML='<i class="fa-solid fa-spinner fa-spin"></i> Mengirim…';}
  if(!pendingRequestId)pendingRequestId=makeRequestId();
  const payload={
   requestId:pendingRequestId,
   category:$("staffComplaintCategory")?.value||"",
   subject:$("staffComplaintSubject")?.value||"",
   description:$("staffComplaintDescription")?.value||""
  };
  try{
   const result=await cloudPost("submitComplaint",payload,1);
   if(!result||!result.ok)throw new Error(result?.error||"Pengaduan tidak dapat dikirim.");
   pendingRequestId=null;form.reset();
   toast("Pengaduan berhasil dikirim kepada HRD.","success");
   await window.renderStaffComplaints();
  }catch(err){toast("Gagal mengirim pengaduan: "+friendlyCloudError(err)+". Tekan Kirim Pengaduan kembali untuk mencoba ulang tanpa membuat duplikasi.","error");}
  finally{
   if(button){button.disabled=false;button.removeAttribute("aria-busy");button.innerHTML='<i class="fa-solid fa-paper-plane"></i> Kirim Pengaduan';}
  }
 };

 window.renderHrdComplaints=async function(){
  if(typeof currentUser==="undefined"||!currentUser||currentUser.role!=="HRD")return;
  const list=$("hrdComplaintList");if(!list||hrdBusy)return;
  hrdBusy=true;list.innerHTML='<div class="complaint-empty">Memuat pengaduan…</div>';
  try{
   const result=await cloudPost("getComplaints",{},1);
   if(!result||!result.ok)throw new Error(result?.error||"Daftar pengaduan tidak dapat dimuat.");
   const records=Array.isArray(result.records)?result.records:[];
   if(!records.length){list.innerHTML='<div class="complaint-empty">Belum ada pengaduan dari STAF.</div>';return;}
   list.innerHTML=records.map(record=>{
    const options=["Diproses","Selesai","Ditolak"].map(status=>'<option value="'+status+'" '+(record.status===status?"selected":"")+'>'+status+'</option>').join("");
    return '<article class="complaint-card complaint-hrd-card" data-complaint-id="'+esc(record.id)+'">'+
     '<div class="complaint-card-top"><span class="complaint-category">'+esc(record.category)+'</span><span class="complaint-status '+statusClass(record.status)+'">'+esc(record.status||"Menunggu")+'</span></div>'+
     '<div class="complaint-meta"><strong>'+esc(record.staffName||"STAF")+'</strong><span>'+esc(record.username||"-")+' · '+esc(record.division||"-")+'</span></div>'+
     '<h4>'+esc(record.subject)+'</h4><p class="complaint-description">'+esc(record.description).replace(/\n/g,"<br>")+'</p>'+
     '<div class="complaint-card-date">Dikirim '+esc(formatDate(record.submittedAt))+'</div>'+
     (record.reviewNote?'<div class="complaint-review"><strong>Tanggapan sebelumnya</strong><p>'+esc(record.reviewNote).replace(/\n/g,"<br>")+'</p><small>'+esc(record.reviewedByName||"HRD")+' · '+esc(formatDate(record.reviewedAt))+'</small></div>':"")+
     '<div class="complaint-review-form"><label>Status tindak lanjut<select class="form-control complaint-status-select">'+options+'</select></label>'+
     '<label>Catatan untuk STAF<textarea class="form-control complaint-review-note" rows="3" maxlength="1000" placeholder="Tulis tanggapan atau tindak lanjut…">'+esc(record.reviewNote||"")+'</textarea></label>'+
     '<button type="button" class="btn btn-primary complaint-save-button"><i class="fa-solid fa-floppy-disk"></i> Simpan Tindak Lanjut</button></div></article>';
   }).join("");
   list.querySelectorAll(".complaint-save-button").forEach(button=>button.addEventListener("click",()=>saveHrdComplaint(button)));
  }catch(err){
   list.innerHTML='<div class="complaint-empty complaint-error">'+esc(friendlyCloudError(err))+'</div>';
  }finally{hrdBusy=false;}
 };

 async function saveHrdComplaint(button){
  const card=button.closest("[data-complaint-id]");if(!card)return;
  const id=card.dataset.complaintId,status=card.querySelector(".complaint-status-select")?.value||"",reviewNote=card.querySelector(".complaint-review-note")?.value||"";
  button.disabled=true;button.setAttribute("aria-busy","true");
  try{
   const result=await cloudPost("updateComplaint",{id,status,reviewNote},1);
   if(!result||!result.ok)throw new Error(result?.error||"Tindak lanjut tidak dapat disimpan.");
   toast("Tindak lanjut pengaduan berhasil disimpan.","success");
   await window.renderHrdComplaints();
  }catch(err){toast("Gagal menyimpan tindak lanjut: "+friendlyCloudError(err),"error");button.disabled=false;button.removeAttribute("aria-busy");}
 }
})();
