/* Révise APS — interface en thème clair uniquement */
(()=>{
 const forceLight=()=>{
  document.documentElement.style.colorScheme="light";
  if(document.body) document.body.dataset.theme="light";
  document.querySelectorAll(".aps-theme-toggle").forEach(button=>button.remove());
  try{localStorage.setItem("revise-aps-theme","light")}catch(e){}
 };
 if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",forceLight,{once:true});
 else forceLight();
 window.addEventListener("pageshow",forceLight);
})();