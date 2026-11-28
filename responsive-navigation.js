/* NEV Absenku — Bottom Navigation per role.
 * Uses existing showPage()/toggleSidebar(); does not replace authorization.
 */
(function(){
  "use strict";
  const NAV = {
    "STAF": [
      {page:"staf-dashboard",label:"Home",icon:"fa-house"},
      {page:"staf-calendar",label:"Kalender",icon:"fa-calendar-days"},
      {page:"staf-scan",label:"Scan QR",icon:"fa-qrcode"},
      {page:"staf-history",label:"Riwayat",icon:"fa-clock-rotate-left"},
      {action:"more",label:"Lainnya",icon:"fa-ellipsis"}
    ],
    "HRD": [
      {page:"hrd-dashboard",label:"Home",icon:"fa-house"},
      {page:"staff-recap",label:"Anggota",icon:"fa-users"},
      {page:"hrd-permit",label:"Persetujuan",icon:"fa-clipboard-check"},
      {page:"hrd-qr",label:"QR",icon:"fa-qrcode"},
      {action:"more",label:"Lainnya",icon:"fa-ellipsis"}
    ],
    "KOOR KP": [
      {page:"koor-dashboard",label:"Home",icon:"fa-house"},
      {page:"koor-qr",label:"QR",icon:"fa-qrcode"},
      {page:"koor-attendance",label:"Absensi",icon:"fa-clipboard-list"},
      {page:"staff-recap",label:"Anggota",icon:"fa-users"},
      {action:"more",label:"Lainnya",icon:"fa-ellipsis"}
    ]
  };
  let navEl = null;
  let lastRole = null;

  function appIsVisible(){
    const app = document.querySelector(".app");
    return !!(app && getComputedStyle(app).display !== "none" && !app.classList.contains("hidden"));
  }
  function activePageId(){
    const active = document.querySelector(".page.active");
    return active ? active.id.replace(/^page-/,"") : "";
  }
  function render(){
    const user = window.currentUser;
    const role = user && user.role;
    if(!role || !NAV[role] || !appIsVisible()){
      if(navEl) navEl.hidden = true;
      document.body.classList.remove("nev-mobile-nav-active");
      return;
    }
    if(!navEl){
      navEl = document.createElement("nav");
      navEl.id = "nevBottomNav";
      navEl.setAttribute("aria-label","Navigasi utama");
      document.body.appendChild(navEl);
    }
    navEl.hidden = false;
    document.body.classList.add("nev-mobile-nav-active");
    if(lastRole !== role){
      navEl.replaceChildren();
      NAV[role].forEach(item=>{
        const button = document.createElement("button");
        button.type = "button";
        button.className = "nev-nav-item";
        button.dataset.page = item.page || "";
        button.innerHTML = '<i class="fa-solid '+item.icon+'" aria-hidden="true"></i><span></span>';
        button.querySelector("span").textContent = item.label;
        button.addEventListener("click",()=>{
          if(item.action === "more"){
            if(typeof window.toggleSidebar === "function") window.toggleSidebar();
            return;
          }
          if(item.page && typeof window.showPage === "function"){
            window.showPage(item.page);
            updateActive();
          }
        });
        navEl.appendChild(button);
      });
      lastRole = role;
    }
    updateActive();
  }
  function updateActive(){
    if(!navEl) return;
    const page = activePageId();
    navEl.querySelectorAll(".nev-nav-item").forEach(button=>{
      const active = !!button.dataset.page && button.dataset.page === page;
      if(button.classList.contains("is-active") !== active) button.classList.toggle("is-active",active);
      if(active) button.setAttribute("aria-current","page");
      else button.removeAttribute("aria-current");
    });
  }
  function observe(){
    const observer = new MutationObserver(()=>render());
    observer.observe(document.body,{subtree:true,childList:true,attributes:true,attributeFilter:["class","style"]});
    window.addEventListener("resize",render,{passive:true});
    window.addEventListener("pageshow",render);
    render();
    // Login/session restore may assign currentUser without a DOM mutation.
    window.setInterval(render,1200);
  }
  if(document.readyState === "loading") document.addEventListener("DOMContentLoaded",observe,{once:true});
  else observe();
})();
