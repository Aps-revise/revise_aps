(()=>{
 const key="revise-aps-theme";
 let saved="light";
 try{saved=localStorage.getItem(key)||"light"}catch(e){}
 const apply=mode=>{
  const dark=mode==="dark";
  document.body.dataset.theme=dark?"dark":"light";
  document.documentElement.style.colorScheme=dark?"dark":"light";
  document.querySelectorAll(".aps-theme-toggle").forEach(btn=>{
   btn.setAttribute("aria-label",dark?"Activer le mode clair":"Activer le mode nuit");
   btn.setAttribute("aria-pressed",String(dark));
   btn.innerHTML=dark
    ? '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M4.93 4.93l1.42 1.42m11.3 11.3 1.42 1.42M2 12h2m16 0h2M4.93 19.07l1.42-1.42m11.3-11.3 1.42-1.42"/></svg><span>Mode clair</span>'
    : '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M20.5 14.2A8.5 8.5 0 0 1 9.8 3.5 8.7 8.7 0 1 0 20.5 14.2Z"/></svg><span>Mode nuit</span>';
  });
 };
 const mount=()=>{
  const host=document.querySelector(".nav-right")||document.querySelector(".site-actions")||document.querySelector(".wrap");
  if(!host||document.querySelector(".aps-theme-toggle"))return;
  const btn=document.createElement("button");
  btn.type="button";btn.className="aps-theme-toggle";
  btn.addEventListener("click",()=>{
   const next=document.body.dataset.theme==="dark"?"light":"dark";
   try{localStorage.setItem(key,next)}catch(e){}
   apply(next);
  });
  host.insertBefore(btn,host.firstChild);
  apply(saved);
 };
 if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",mount,{once:true});else mount();
})();