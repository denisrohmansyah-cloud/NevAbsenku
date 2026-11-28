/* NEV Absenku — navigasi mobile berbasis role.
 * Aksi halaman tetap melewati showPage() agar validasi akses lama tetap berlaku.
 */
(function(){
  "use strict";

  const NAV={
    "STAF":[
      {page:"staf-dashboard",label:"Home",icon:"fa-house"},
      {page:"staf-calendar",label:"Kalender",icon:"fa-calendar-days"},
      {page:"staf-scan",label:"Scan QR",icon:"fa-qrcode"},
      {page:"staf-history",label:"Riwayat",icon:"fa-clock-rotate-left"},
      {action:"more",label:"Lainnya",icon:"fa-ellipsis"}
    ],
    "HRD":[
      {page:"hrd-dashboard",label:"Home",icon:"fa-house"},
      {page:"staff-recap",label:"Anggota",icon:"fa-users"},
      {page:"hrd-permit",label:"Persetujuan",icon:"fa-clipboard-check"},
      {page:"hrd-qr",label:"QR",icon:"fa-qrcode"},
      {action:"more",label:"Lainnya",icon:"fa-ellipsis"}
    ],
    "KOOR KP":[
      {page:"koor-dashboard",label:"Home",icon:"fa-house"},
      {page:"koor-qr",label:"QR",icon:"fa-qrcode"},
      {page:"koor-attendance",label:"Absensi",icon:"fa-clipboard-list"},
      {page:"staff-recap",label:"Anggota",icon:"fa-users"},
      {action:"more",label:"Lainnya",icon:"fa-ellipsis"}
    ]
  };

  let navEl=null;
  let scrimEl=null;
  let lastRole=null;

  function currentRole(){
    const app=document.getElementById("app");
    const role=app && app.dataset.role;
    return role && NAV[role] ? role : null;
  }

  function activePageId(){
    const page=document.querySelector(".page.active");
    return page ? page.id.replace(/^page-/,"") : "";
  }

  function appIsVisible(){
    const app=document.getElementById("app");
    return !!(app && !app.classList.contains("hidden") &&
      getComputedStyle(app).display!=="none");
  }

  function isMobile(){
    return window.matchMedia ? window.matchMedia("(max-width: 800px)").matches : window.innerWidth<=800;
  }

  function ensureElements(){
    if(!navEl){
      navEl=document.createElement("nav");
      navEl.id="nevBottomNav";
      navEl.setAttribute("aria-label","Navigasi utama");
      document.body.appendChild(navEl);
    }
    if(!scrimEl){
      scrimEl=document.createElement("button");
      scrimEl.type="button";
      scrimEl.id="nevSidebarScrim";
      scrimEl.className="nev-sidebar-scrim";
      scrimEl.setAttribute("aria-label","Tutup menu navigasi");
      scrimEl.hidden=true;
      scrimEl.addEventListener("click",()=>window.toggleSidebar && window.toggleSidebar(false));
      document.body.appendChild(scrimEl);
    }
  }

  function closeForLogout(){
    if(navEl) navEl.hidden=true;
    if(scrimEl) scrimEl.hidden=true;
    document.body.classList.remove("nev-mobile-nav-active","nev-sidebar-open");
  }

  function render(){
    const role=currentRole();
    if(!role || !NAV[role] || !appIsVisible()){
      closeForLogout();
      return;
    }

    ensureElements();
    navEl.hidden=false;
    document.body.classList.add("nev-mobile-nav-active");

    if(lastRole!==role){
      navEl.replaceChildren();
      NAV[role].forEach(item=>{
        const button=document.createElement("button");
        button.type="button";
        button.className="nev-nav-item";
        button.dataset.page=item.page || "";
        button.innerHTML='<i class="fa-solid '+item.icon+'" aria-hidden="true"></i><span></span>';
        button.querySelector("span").textContent=item.label;

        if(item.action==="more"){
          button.setAttribute("aria-controls","sidebar");
          button.setAttribute("aria-haspopup","true");
          button.addEventListener("click",()=>{
            if(typeof window.toggleSidebar==="function") window.toggleSidebar();
          });
        }else{
          button.addEventListener("click",()=>{
            if(item.page && typeof window.showPage==="function") window.showPage(item.page);
          });
        }
        navEl.appendChild(button);
      });
      lastRole=role;
    }

    updateActive();
    syncSidebar();
  }

  function updateActive(){
    if(!navEl) return;
    const page=activePageId();
    const pageButtons=Array.from(navEl.querySelectorAll(".nev-nav-item[data-page]"));
    const directActive=pageButtons.some(button=>button.dataset.page===page);
    const moreActive=!!page && !directActive;

    pageButtons.forEach(button=>{
      const active=!!button.dataset.page && button.dataset.page===page;
      button.classList.toggle("is-active",active);
      if(active) button.setAttribute("aria-current","page");
      else button.removeAttribute("aria-current");
    });

    const more=navEl.querySelector('.nev-nav-item[aria-controls="sidebar"]');
    if(more){
      const sidebar=document.getElementById("sidebar");
      const expanded=!!(sidebar && sidebar.classList.contains("open"));
      more.classList.toggle("is-active",moreActive || expanded);
      more.setAttribute("aria-expanded",String(expanded));
      if(moreActive) more.setAttribute("aria-current","page");
      else more.removeAttribute("aria-current");
    }
  }

  function syncSidebar(){
    const sidebar=document.getElementById("sidebar");
    const open=!!(sidebar && sidebar.classList.contains("open"));
    const mobile=open && isMobile() && appIsVisible();
    if(scrimEl) scrimEl.hidden=!mobile;
    const trigger=document.querySelector(".mobile-menu");
    if(trigger) trigger.setAttribute("aria-expanded",String(open));
    document.body.classList.toggle("nev-sidebar-open",mobile);
    updateActive();
  }

  function observe(){
    ensureElements();
    const observer=new MutationObserver(records=>{
      let shouldRender=false;
      for(const record of records){
        if(record.type==="attributes" && record.target.id==="sidebar"){
          syncSidebar();
        }else if(record.type==="attributes" && record.target.id==="app"){
          shouldRender=true;
        }else if(record.type==="childList"){
          shouldRender=true;
        }else if(record.type==="attributes" && record.target.classList &&
          (record.target.classList.contains("page") || record.target.classList.contains("active"))){
          updateActive();
        }
      }
      if(shouldRender) render();
    });
    observer.observe(document.body,{
      subtree:true,childList:true,attributes:true,
      attributeFilter:["class","style"]
    });

    window.addEventListener("resize",()=>{
      if(!isMobile() && window.toggleSidebar) window.toggleSidebar(false);
      render();
    },{passive:true});
    window.addEventListener("pageshow",render);
    document.addEventListener("keydown",event=>{
      if(event.key==="Escape" && document.getElementById("sidebar")?.classList.contains("open")){
        window.toggleSidebar && window.toggleSidebar(false);
      }
    });

    window.nevUpdateMobileNavigation=updateActive;
    window.nevRenderMobileNavigation=render;
    window.nevSyncSidebar=syncSidebar;

    render();
    // Fallback for auth/session restore paths that update currentUser without DOM changes.
    window.setInterval(render,1500);
  }

  if(document.readyState==="loading") document.addEventListener("DOMContentLoaded",observe,{once:true});
  else observe();
})();
