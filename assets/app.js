let BANK = []; // Chargée depuis Supabase après vérification des droits d’accès.
let STUDY = {}; // Le contenu complet est fourni par Supabase après vérification du compte.
let REV_ORDER=Object.keys(STUDY);
function openRevisionPage(){document.getElementById('correctionsPage').classList.add('hidden');document.getElementById('home').classList.add('hidden');document.getElementById('quiz').classList.add('hidden');document.getElementById('results').classList.add('hidden');document.getElementById('revisionPage').classList.remove('hidden');renderRevision(REV_ORDER[0]);window.scrollTo(0,0)}
function closeRevisionPage(){document.getElementById('revisionPage').classList.add('hidden');if(apsUser)apsShowApp();else document.getElementById('home').classList.remove('hidden');window.scrollTo(0,0)}
function renderRevision(theme){
 if(!Object.prototype.hasOwnProperty.call(STUDY,theme)) theme=REV_ORDER[0];
 const data=STUDY[theme];
 const tabs=document.getElementById('revisionTabs');
 tabs.innerHTML=REV_ORDER.map(t=>`<button type="button" class="revision-tab ${t===theme?'active':''}" data-revision-theme="${t}" aria-pressed="${t===theme?'true':'false'}">${t.replace(' & ',' + ')}</button>`).join('');
 tabs.onclick=function(event){
   const button=event.target.closest('button[data-revision-theme]');
   if(!button || !tabs.contains(button)) return;
   event.preventDefault();
   renderRevision(button.getAttribute('data-revision-theme'));
 };
 const v=THEME_VISUALS[theme]||{};
 document.getElementById('revisionContent').innerHTML=`<div class="revision-banner"><img src="${v.img||''}" alt="Illustration de ${theme}"><div><div class="eyebrow">Fiche de matière</div><h3>${theme}</h3><p>${data.intro}</p></div></div><div class="revision-grid">${data.cards.map(c=>`<article class="revision-card"><h3>${c.title}</h3>${c.repeat?`<span class="repeat-pill">À réviser en priorité</span>`:''}${c.body}${c.refs?`<p class="source-refs">Questions liées dans le PDF : ${c.refs}</p>`:''}</article>`).join('')}`;
}

const THEMES = ["Cadre juridique","Sécurité incendie & technique","Communication & comportement","Risques majeurs & secours"];
let current=[], answers=[], confirmedAnswers=[], index=0, currentMode="", lastConfig=null, guided=false;
let examTimerInterval=null, examDeadline=0;
function stopExamTimer(){if(examTimerInterval!==null){clearInterval(examTimerInterval);examTimerInterval=null;}examDeadline=0;}
function startExamTimer(){stopExamTimer();const box=$("examTimer"),fill=$("examTimerFill"),label=$("examTimerText");if(!lastConfig||lastConfig.type!=="exam"){box.classList.add("hidden");return;}box.classList.remove("hidden","warning");fill.style.width="100%";label.textContent="40 s";examDeadline=Date.now()+40000;examTimerInterval=setInterval(()=>{const left=Math.max(0,examDeadline-Date.now());label.textContent=Math.ceil(left/1000)+" s";fill.style.width=(left/40000*100)+"%";if(left<=10000)box.classList.add("warning");if(left<=0){stopExamTimer();if(index<current.length-1){index++;renderQuestion();}else{finish();}}},100);}

const $=id=>document.getElementById(id);
function shuffle(a){let b=[...a];for(let i=b.length-1;i>0;i--){let j=Math.floor(Math.random()*(i+1));[b[i],b[j]]=[b[j],b[i]]}return b}
const THEME_VISUALS = {
"Cadre juridique": {img:"./assets/theme-cadre-juridique.jpg",title:"Cadre juridique",desc:"Lois, réglementation, déontologie et limites de mission."},
"Sécurité incendie & technique": {img:"./assets/theme-incendie-technique.jpg",title:"Sécurité incendie & technique",desc:"Prévention incendie, équipements et sécurité des installations."},
"Communication & comportement": {img:"./assets/theme-communication.jpg",title:"Communication & comportement",desc:"Posture professionnelle, communication et gestion des conflits."},
"Risques majeurs & secours": {img:"./assets/theme-risques-secours.jpg",title:"Risques majeurs & secours",desc:"Secours, alerte, prévention et gestion des situations d’urgence."}
};
function showThemes(){
 const previous=document.getElementById("apsThemePickerModal");
 if(previous)previous.remove();
 const counts=Object.fromEntries(THEMES.map(t=>[t,BANK.filter(q=>q.theme===t).length]));
 const modal=document.createElement("dialog");
 modal.id="apsThemePickerModal";
 modal.className="aps-theme-dialog";
 modal.setAttribute("aria-labelledby","apsThemeModalTitle");
 modal.innerHTML=`
  <section class="aps-theme-modal-panel">
   <div class="aps-theme-modal-top">
    <div><span class="aps-eyebrow">RÉVISION PERSONNALISÉE</span><h2 id="apsThemeModalTitle">Choisis un thème</h2><p>Sélectionne la matière que tu veux travailler. Une série de 10 questions va démarrer.</p></div>
    <button type="button" class="aps-theme-modal-close" aria-label="Fermer">×</button>
   </div>
   <div class="aps-theme-modal-grid">
    ${THEMES.map((t,i)=>{const v=THEME_VISUALS[t]||THEME_VISUALS["Cadre juridique"];return `
     <button type="button" class="aps-theme-modal-card" data-theme-choice="${t.replace(/&/g,"&amp;").replace(/"/g,"&quot;")}">
      <span class="aps-theme-modal-image"><img src="${v.img}" alt="" loading="lazy"><b>0${i+1}</b></span>
      <span class="aps-theme-modal-copy"><strong>${t}</strong><small>${v.desc}</small><span class="aps-theme-modal-meta">${counts[t]||0} questions disponibles <i>·</i> Série de 10 <b>→</b></span></span>
     </button>`;
    }).join("")}
   </div>
  </section>`;
 document.body.appendChild(modal);
 const close=()=>{if(modal.open)modal.close();modal.remove();};
 modal.querySelector(".aps-theme-modal-close").addEventListener("click",close);
 modal.addEventListener("click",event=>{
  if(event.target===modal){close();return;}
  const choice=event.target.closest("[data-theme-choice]");
  if(choice){const theme=choice.getAttribute("data-theme-choice");close();startTheme(theme);}
 });
 modal.addEventListener("cancel",()=>{modal.remove();});
 if(typeof modal.showModal==="function")modal.showModal();
 else {modal.setAttribute("open","");}
 const first=modal.querySelector("[data-theme-choice]");
 if(first)first.focus();
}
function startTheme(t){guided=false;let pool=shuffle(BANK.filter(q=>q.theme===t));begin(pool.slice(0,Math.min(10,pool.length)),"Thème : "+t,{type:"theme",theme:t})}
function startRandom(){guided=false;begin(shuffle(BANK).slice(0,20),"Entraînement aléatoire · 20 questions",{type:"random"})}
function startGuided(){guided=true;begin(shuffle(BANK).slice(0,10),"Révision guidée · 10 questions",{type:"guided"})}
function startExam(){guided=false;begin(shuffle(BANK).slice(0,40),"Mode examen · 40 questions",{type:"exam"})}
function begin(list,label,config){stopExamTimer();document.getElementById('revisionPage').classList.add('hidden');current=list;answers=Array(list.length).fill(null);confirmedAnswers=Array(list.length).fill(false);index=0;currentMode=label;lastConfig=config;$("home").classList.add("hidden");$("results").classList.add("hidden");$("quiz").classList.remove("hidden");$("modeLabel").textContent=label;renderQuestion();window.scrollTo(0,0)}
function renderQuestion(resetTimer=true){
 let q=current[index],instantRandom=lastConfig?.type==="random"&&confirmedAnswers[index]===true;
 let visual=THEME_VISUALS[q.theme]||THEME_VISUALS["Cadre juridique"];
 $("topicImage").src=visual.img;$("topicImage").alt="Illustration pédagogique : "+q.theme;
 $("topicTitle").textContent=visual.title;$("topicHint").textContent=visual.desc+" L’image est un repère visuel complémentaire au cours.";
 $("explainBox").classList.add("hidden");$("counter").textContent=`Question ${index+1}/${current.length}`;
 $("bar").style.width=((index)/current.length*100)+"%";$("themeLabel").textContent=q.theme+" · Question source n°"+q.id;
 $("question").textContent=q.q;
 $("answers").innerHTML=q.opts.map((o,i)=>{
  let state="";
  if(instantRandom){if(i===q.correct)state=" answer-correct";else if(i===answers[index])state=" answer-wrong";}
  return `<button class="answer ${answers[index]===i?'selected':''}${state}" onclick="choose(${i})" ${instantRandom?'disabled aria-disabled="true"':''}><span class="letter">${"ABCD"[i]}</span><span>${o}</span>${instantRandom&&i===q.correct?'<strong class="answer-feedback-label">Bonne réponse</strong>':''}${instantRandom&&i===answers[index]&&answers[index]!==q.correct?'<strong class="answer-feedback-label">Ta réponse</strong>':''}</button>`;
 }).join("");
 $("nextBtn").disabled=answers[index]===null;
 $("nextBtn").textContent=guided?(index===current.length-1?"Terminer la révision":"Question suivante"):(lastConfig?.type==="random"?(confirmedAnswers[index]?(index===current.length-1?"Terminer la série":"Question suivante"):"Confirmer ma réponse"):(index===current.length-1?"Terminer la série":"Valider et continuer"));
 if(instantRandom){
  const ok=answers[index]===q.correct;
  $("explainBox").classList.remove("hidden");
  $("explainBox").classList.toggle("instant-correct",ok);
  $("explainBox").classList.toggle("instant-wrong",!ok);
  $("explainText").textContent=(ok?"Bonne réponse ! ":"Ce n’est pas la bonne réponse. La bonne réponse est : "+q.opts[q.correct]+". ")+(explanationFor(q)||"");
  $("quizNote").textContent=ok?"Bien joué. Passe à la question suivante.":"Regarde la correction, puis passe à la question suivante.";
 }else{$("quizNote").textContent="Choisis une seule réponse. La correction complète s’affichera à la fin de la série.";}
 if(resetTimer)startExamTimer();
}
function choose(i){
 if(lastConfig?.type==="random"&&confirmedAnswers[index])return;
 answers[index]=i;renderQuestion(false);
 if(guided){$("explainBox").classList.remove("hidden");$("explainText").textContent="Ta réponse sera corrigée à la fin de la série. La correction est vérifiée par Révise APS.";$("nextBtn").textContent=index===current.length-1?"Terminer la révision":"Question suivante";}
}
function nextQuestion(){
 if(answers[index]===null)return;
 if(lastConfig?.type==="random"&&!confirmedAnswers[index]){
  confirmedAnswers[index]=true;renderQuestion(false);return;
 }
 if(index<current.length-1){index++;renderQuestion()}else finish();
}
function finish(){void apsFinishSecure();}
function renderAttemptReview(filter='all'){if(!lastAttempt||!current.length)return;let rows=current.map((q,i)=>({q,i})).filter(({q,i})=>filter==='all'||answers[i]!==q.correct);$('review').innerHTML=rows.length?rows.map(({q,i})=>`<article class="attempt-question"><div class="attempt-qtop"><span class="attempt-number">Question ${i+1} / ${current.length}</span><span class="attempt-status ${answers[i]===q.correct?'status-good':'status-bad'}">${answers[i]===q.correct?'Bonne réponse':'À revoir'}</span></div><h4>${q.q}</h4><div class="attempt-options">${q.opts.map((option,j)=>`<div class="attempt-option ${j===q.correct?'option-correct':''} ${j===answers[i]&&answers[i]!==q.correct?'option-user-wrong':''}"><b>${'ABCD'[j]}</b><span>${option}</span>${j===q.correct?'<strong class="option-label">Bonne réponse</strong>':(j===answers[i]?'<strong class="option-label">Ta réponse</strong>':'')}</div>`).join('')}</div><div class="attempt-explanation"><b>Explication</b><p>${explanationFor(q)||('La réponse attendue est : '+q.opts[q.correct]+'.')}</p></div></article>`).join(''):'<div class="card" style="margin-top:16px"><b>Aucune erreur dans cette série.</b><p style="color:var(--muted);margin-bottom:0">Toutes tes réponses sont correctes.</p></div>';$('showAllAttempt').classList.toggle('active-filter',filter==='all');$('showWrongAttempt').classList.toggle('active-filter',filter==='wrong');}
function retry(){if(!lastConfig)return goHome();if(lastConfig.type==="theme")startTheme(lastConfig.theme);else if(lastConfig.type==="exam")startExam();else if(lastConfig.type==="guided")startGuided();else startRandom()}
function quitQuiz(){if(confirm("Quitter cette série ? Les réponses en cours ne seront pas enregistrées."))goHome()}
function goHome(){stopExamTimer();$("correctionsPage").classList.add("hidden");$("revisionPage").classList.add("hidden");$("quiz").classList.add("hidden");$("results").classList.add("hidden");if(apsUser)apsShowApp();else $("home").classList.remove("hidden");updateStats();window.scrollTo(0,0)}
function updateStats(){let h=JSON.parse(localStorage.getItem("apsHistory")||"[]");$("statDone").textContent=localStorage.getItem("apsDone")||"0";$("statBest").textContent=h.length?Math.max(...h.map(x=>x.score)).toFixed(1).replace(".",",")+"/20":"—";$("history").innerHTML=h.length?h.slice(0,8).map(x=>`<div style="display:flex;justify-content:space-between;gap:12px;padding:8px 0;border-bottom:1px solid var(--line)"><span>${x.date} · ${x.mode}</span><b>${x.correct}/${x.total} · ${x.score.toFixed(1).replace(".",",")}/20</b></div>`).join(""):"Tes résultats apparaîtront ici après tes premières séries. Les données sont sauvegardées sur cet appareil."}
function resetProgress(){if(confirm("Effacer l’historique et les statistiques sur cet appareil ?")){localStorage.removeItem("apsHistory");localStorage.removeItem("apsDone");updateStats()}}

let lastAttempt = null;
let correctionReturn = 'home';
let correctionFilter = 'all';
function explanationFor(q){
 const a=q.opts[q.correct]||'Réponse attendue dans le document source.';
 const t=q.theme;
 const common={
  'Cadre juridique':'Cette question porte sur le cadre légal et les limites d’intervention de l’agent. Mémorise le principe, mais vérifie la référence exacte dans le Code de la sécurité intérieure, le Code pénal ou le Code de procédure pénale à jour.',
  'Sécurité incendie & technique':'Cette question concerne la prévention incendie ou les équipements techniques. Retient la fonction du matériel, le signal concerné et la conduite prévue par les consignes du site.',
  'Communication & comportement':'Cette question porte sur la communication, l’observation ou la gestion d’une situation. Retient le comportement professionnel attendu : calme, neutralité, écoute, distance adaptée et transmission factuelle.',
  'Risques majeurs & secours':'Cette question concerne l’alerte, la prévention des risques ou les secours. Retient l’objectif de la procédure et applique les consignes officielles ainsi que ta formation pratique.'
 };
 return `Réponse indiquée dans le PDF : « ${a} ». ${common[t]||'Relie la réponse à la notion du cours et vérifie les consignes de formation.'} Cette explication est un repère pédagogique ; elle ne remplace pas la vérification d’un texte ou d’un protocole officiel.`;
}
function openCorrections(mode='all'){
 correctionReturn=$('results').classList.contains('hidden')?(apsUser?'apsAppShell':'home'):'results';
 stopExamTimer();
 ['home','quiz','results','revisionPage'].forEach(id=>$(id).classList.add('hidden'));
 $('correctionsPage').classList.remove('hidden');
 correctionFilter=mode==='wrong'?'wrong':'all';
 $('filterAll').classList.toggle('active',correctionFilter==='all');
 $('filterWrong').classList.toggle('active',correctionFilter==='wrong');
 $('correctionSearch').value='';$('correctionTheme').value='all';
 renderCorrections();window.scrollTo(0,0);
}
function closeCorrections(){ $('correctionsPage').classList.add('hidden'); if(correctionReturn==='apsAppShell'&&apsUser)apsShowApp();else $(correctionReturn).classList.remove('hidden'); window.scrollTo(0,0); }
function setCorrectionFilter(mode){correctionFilter=mode;$('filterAll').classList.toggle('active',mode==='all');$('filterWrong').classList.toggle('active',mode==='wrong');renderCorrections()}
function renderCorrections(){
 const search=($('correctionSearch').value||'').trim().toLocaleLowerCase('fr');
 const theme=$('correctionTheme').value;
 let list=BANK.filter(q=>(theme==='all'||q.theme===theme)&&(!search||(`${q.id} ${q.q} ${q.opts.join(' ')} ${q.theme}`).toLocaleLowerCase('fr').includes(search)));
 if(correctionFilter==='wrong')list=lastAttempt?list.filter(q=>lastAttempt.items.some(x=>x.id===q.id&&x.answer!==q.correct)):[];
 $('correctionCount').textContent=`${list.length} question(s) affichée(s) sur ${BANK.length}.`;
 $('correctionList').innerHTML=list.length?list.map(q=>{
  const attempt=lastAttempt?.items.find(x=>x.id===q.id);
  const wasWrong=attempt&&attempt.answer!==q.correct;
  return `<article class="correction-item"><div class="correction-meta">Question source n°${q.id} · ${q.theme}${wasWrong?' · <span class="wrong">Erreur à revoir</span>':''}</div><h3>${q.q}</h3><div class="correction-answer"><b>Réponse attendue dans le PDF : ${'ABCD'[q.correct]}</b><br>${q.opts[q.correct]}</div>${attempt?`<p class="correction-meta">Ta réponse à la dernière série : ${attempt.answer===null?'Aucune réponse':('ABCD'[attempt.answer]+' — '+q.opts[attempt.answer])}</p>`:''}<div class="correction-explain"><b>Explication</b><br>${explanationFor(q)}</div></article>`;
 }).join(''):'<p class="correction-meta">Aucune question ne correspond à ces filtres. Si tu n’as pas encore terminé de série, le filtre « Mes erreurs » sera disponible après ton premier questionnaire.</p>';
}

updateStats();

// ===== Révise APS accounts, subscriptions and administration =====
const APS_SUPABASE_URL = "https://sujzndjgpvpplilcuhfl.supabase.co";
const APS_SUPABASE_KEY = "sb_publishable_cSoJHISC5kUJaMJBQC26KA_9vyRwXqZ";
const apsClient = window.supabase.createClient(APS_SUPABASE_URL, APS_SUPABASE_KEY, {
  auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true }
});
let apsUser = null, apsContext = null, apsSelectedOrgId = null, apsHasAccess = false;
let apsQuestionCacheOrg=null, apsQuestionCacheWithAnswers=false, apsVerifiedReview=[], apsFinishBusy=false;
const apsEl = id => document.getElementById(id);
function apsResetPrivateContent(){BANK=[];STUDY={};REV_ORDER=[];apsQuestionCacheOrg=null;apsQuestionCacheWithAnswers=false;apsVerifiedReview=[];lastAttempt=null;goHome();}
function apsToast(message) {
  const el=apsEl("apsAccountToast"); if(!el)return;
  el.textContent=message;el.classList.add("show");
  clearTimeout(apsToast._timer);apsToast._timer=setTimeout(()=>el.classList.remove("show"),6500);
}
function apsMessage(message) { const el=apsEl("apsAccountMessage"); if(!el)return;el.textContent=message;el.classList.add("show"); }
function apsSetSignedInUI(signedIn) {
  const authenticated=!!signedIn;
  apsEl("apsAccountOpen").hidden=!authenticated;
  document.querySelectorAll(".aps-nav-login,.aps-nav-cta").forEach(button=>button.hidden=authenticated);
  document.body.classList.toggle("aps-authenticated",authenticated);
  if(!authenticated) document.body.classList.remove("aps-dashboard-mode");
}
apsSetSignedInUI(false);
function apsOpenAccount() {
  apsEl("apsAccountOverlay").classList.add("open");
  apsEl("apsAccountOverlay").setAttribute("aria-hidden","false");
  if(apsUser){document.body.classList.add("aps-dashboard-mode");apsEl("apsAuthView").hidden=true;apsEl("apsAccountView").hidden=false;}
  else apsSetAuthMode("login");
}
function apsCloseAccount() {
  apsEl("apsAccountOverlay").classList.remove("open");
  apsEl("apsAccountOverlay").setAttribute("aria-hidden","true");
  document.body.classList.remove("aps-dashboard-mode","aps-signup-mode","aps-school-invite-mode");
}
function apsShowSignupChoices(){
 apsEl("apsSignupChoiceView").hidden=false;
 apsEl("apsSignupForm").hidden=true;
}
function apsShowSignupForm(type){
 if(!["individual","training_center","student"].includes(type))type="individual";
 apsEl("apsSignupType").value=type;
 apsEl("apsSignupChoiceView").hidden=true;
 apsEl("apsSignupForm").hidden=false;
 apsUpdateSignupTypeUI();
}
function apsSetAuthMode(mode) {
  const login=mode==="login";
  apsEl("apsAuthView").hidden=false;
  if(apsEl("apsRecoveryView"))apsEl("apsRecoveryView").hidden=true;
  if(login){
   apsEl("apsLoginForm").hidden=false;
   apsEl("apsStudentLoginForm").hidden=true;
  }
  apsEl("apsLoginView").hidden=!login;
  apsEl("apsSignupView").hidden=login;
  document.body.classList.toggle("aps-signup-mode",!login);
  if(!login)apsShowSignupChoices();
  apsEl("apsAccountTitle").textContent=login?"Connexion à ton compte":"Créer ton compte";
  apsEl("apsAuthSubtitle").textContent=login?"Accède à tes espaces et retrouve ta progression.":"Choisis un parcours pour configurer ton espace.";
}
function apsUpdateSignupTypeUI(){
 const type=apsEl("apsSignupType").value;
 const company=type==="training_center",student=type==="student";
 const credentials=apsEl("apsSignupCredentials");
 const email=apsEl("apsSignupEmail"),password=apsEl("apsSignupPassword");
 const code=apsEl("apsStudentClassCode");
 const titles={
  individual:{step:"ÉTAPE 2 · COMPTE PERSONNEL",title:"Créer mon compte personnel",description:"Renseigne tes coordonnées pour ouvrir ton espace de révision."},
  training_center:{step:"ÉTAPE 2 · COMPTE ÉCOLE",title:"Créer le compte de mon école",description:"Crée l'espace de ton établissement pour gérer les formateurs et les élèves."},
  student:{step:"ÉTAPE 2 · REJOINDRE UNE ÉCOLE",title:"Rejoindre mon école",description:"Renseigne ton prénom, ton nom et le code donné par ton école."}
 };
 const config=titles[type]||titles.individual;
 apsEl("apsSignupStepLabel").textContent=config.step;
 apsEl("apsSignupFormTitle").textContent=config.title;
 apsEl("apsSignupFormDescription").textContent=config.description;
 apsEl("apsCenterNameWrap").hidden=!company;
 credentials.hidden=student;
 email.disabled=student;email.required=!student;
 password.disabled=student;password.required=!student;
 apsEl("apsStudentClassCodeWrap").hidden=!student;
 code.disabled=!student;code.required=student;
 apsEl("apsSignupButtonText").textContent=student?"Créer / retrouver mon compte élève":company?"Créer le compte de l'école":"Créer mon compte personnel";
 apsEl("apsSignupTypeHint").textContent=company
  ?"Le compte de ton école disposera de son espace de gestion."
  :student
   ?"Le code sera vérifié et ton compte sera rattaché à l'école correspondante."
   :"Ton espace personnel sera créé automatiquement. Aucun code d'école n'est nécessaire.";
 document.querySelectorAll("#apsSignupAccountChoices [data-aps-signup-type]").forEach(button=>{
  button.classList.toggle("is-selected",button.dataset.apsSignupType===type);
 });
}
function apsUpdateWorkspaceTypeUI(){
 const type=apsEl("apsWorkspaceType").value;
 const company=type==="training_center";
 apsEl("apsWorkspaceNameWrap").hidden=!company;
 document.querySelectorAll("#apsWorkspaceAccountChoices [data-aps-workspace-type]").forEach(button=>{
  const selected=button.dataset.apsWorkspaceType===type;
  button.classList.toggle("is-selected",selected);
  button.setAttribute("aria-pressed",String(selected));
 });
}
function apsOpenSignup() {
  apsOpenAccount();
  if(apsUser){void apsRefreshContext();return;}
  apsEl("apsAuthView").hidden=false;apsEl("apsAccountView").hidden=true;
  apsSetAuthMode("signup");
  apsShowSignupChoices();
}
function apsOpenLogin() {
  apsOpenAccount();
  if(apsUser){void apsRefreshContext();return;}
  apsSetAuthMode("login");
  setTimeout(()=>apsEl("apsLoginEmail").focus(),80);
}
async function apsResetPassword(){
 const email=apsEl("apsLoginEmail").value.trim();
 if(!email){apsToast("Saisis ton adresse e-mail avant de demander la réinitialisation.");return;}
 try{
  const redirectTo=location.origin+location.pathname;
  const {error}=await apsClient.auth.resetPasswordForEmail(email,{redirectTo});
  if(error)throw error;
  apsToast("Un e-mail de réinitialisation vient de t'être envoyé.");
 }catch(e){apsToast("Impossible d'envoyer l'e-mail : "+e.message);}
}
async function apsSaveNewPassword(ev){
 ev.preventDefault();
 const password=apsEl("apsRecoveryPassword").value;
 try{
  const {error}=await apsClient.auth.updateUser({password});
  if(error)throw error;
  apsEl("apsRecoveryView").hidden=true;
  apsToast("Mot de passe modifié. Tu peux maintenant utiliser ton compte.");
  await apsRefreshContext();
 }catch(e){apsToast("Modification impossible : "+e.message);}
}
function apsSwitchLocalProgress(userId) {
  const key="apsLocalUser", prev=localStorage.getItem(key)||"guest";
  if(prev===userId)return;
  localStorage.setItem("apsHistory:"+prev,localStorage.getItem("apsHistory")||"[]");
  localStorage.setItem("apsDone:"+prev,localStorage.getItem("apsDone")||"0");
  localStorage.setItem("apsHistory",localStorage.getItem("apsHistory:"+userId)||"[]");
  localStorage.setItem("apsDone",localStorage.getItem("apsDone:"+userId)||"0");
  localStorage.setItem(key,userId);
  if(typeof updateStats==="function")updateStats();
}
function apsCurrentOrg() { return (apsContext?.organizations||[]).find(x=>x.id===apsSelectedOrgId)||null; }
function apsAccountMode(){
 const org=apsCurrentOrg(), role=org?.member_role;
 if(apsContext?.platform_admin)return "platform_admin";
 if(org?.organization_type==="training_center"&&role==="student")return "student";
 if(org?.organization_type==="training_center")return "company";
 if(org?.organization_type==="individual")return "individual";
 return "unconfigured";
}
function apsIsCompanyAccount(){return apsAccountMode()==="company";}
function apsCanUseLearning(){const mode=apsAccountMode();return mode==="individual"||mode==="student"||mode==="platform_admin";}

async function apsInvoke(name,body={}) {
  const {data,error}=await apsClient.functions.invoke(name,{body});
  if(error) throw new Error(error.message||"Erreur serveur");
  if(data?.error) throw new Error(data.error);
  return data;
}
async function apsRefreshContext() {
  const {data:{session}}=await apsClient.auth.getSession();
  apsUser=session?.user||null;
  if(!apsUser){
    apsContext=null;apsHasAccess=false;apsResetPrivateContent();apsEl("apsAuthView").hidden=false;apsEl("apsAccountView").hidden=true;if(apsEl("apsRecoveryView"))apsEl("apsRecoveryView").hidden=true;
    apsSetSignedInUI(false);apsEl("apsAccountOpen").textContent="Mon espace";return null;
  }
  apsSetSignedInUI(true);
  apsSwitchLocalProgress(apsUser.id);
  const ctx=await apsInvoke("get-account-context");apsContext=ctx;
  const old=apsSelectedOrgId||localStorage.getItem("apsSelectedOrgId");
  apsSelectedOrgId=(ctx.organizations||[]).some(x=>x.id===old)?old:(ctx.organizations||[]).find(x=>x.has_access)?.id||(ctx.organizations||[])[0]?.id||null;
  if(apsSelectedOrgId)localStorage.setItem("apsSelectedOrgId",apsSelectedOrgId);
  apsHasAccess=!!ctx.platform_admin||!!(ctx.organizations||[]).find(x=>x.id===apsSelectedOrgId&&x.has_access);
  apsEl("apsAuthView").hidden=true;apsEl("apsAccountView").hidden=false;
  apsSetSignedInUI(true);apsEl("apsAccountOpen").textContent="Mon espace";
  const fullName=[ctx.profile?.first_name,ctx.profile?.last_name].filter(Boolean).join(" ")||"Compte Révise APS";
  apsEl("apsAccountName").textContent=fullName;apsEl("apsAccountEmail").textContent=String(ctx.user?.email||"").endsWith("@students.reviseaps.invalid")?"Connexion par code école":(ctx.user?.email||"");
  apsEl("apsAvatar").textContent=(ctx.profile?.first_name?.[0]||"A")+(ctx.profile?.last_name?.[0]||"P");
  apsEl("apsAccountRole").textContent=ctx.platform_admin?(ctx.platform_admin.admin_level==="super_admin"?"Super administrateur Révise APS":"Administrateur Révise APS"):("Membre Révise APS");
  apsOpenAccount();
  const roleLabels={owner:"Responsable",admin:"Administrateur",instructor:"Formateur",student:"Élève"};
  const orgs=ctx.organizations||[];
  apsEl("apsOrgList").innerHTML=orgs.length?orgs.map(o=>`<div class="aps-org-card"><strong>${apsEsc(o.name)}</strong><span>${apsEsc(o.organization_type==="training_center"?"Compte entreprise":"Compte personnel")} · ${apsEsc(roleLabels[o.member_role]||"Membre")} · ${apsEsc(o.has_access?"Accès actif":"Accès à vérifier")}</span></div>`).join(""):'<p class="aps-empty-state">Aucun espace configuré pour le moment.<br><span>Choisis un compte personnel ou entreprise dans la section « Configuration de l’espace ».</span></p>';
  apsEl("apsOrgSelect").innerHTML=orgs.map(o=>`<option value="${o.id}" ${o.id===apsSelectedOrgId?"selected":""}>${apsEsc(o.name)} — ${apsEsc(o.organization_type==="training_center"?"Entreprise":"Personnel")}</option>`).join("");
  apsEl("apsOrgSelectorWrap").hidden=orgs.length<2;
  const current=apsCurrentOrg();
  const role=current?.member_role;
  apsEl("apsAccountRole").textContent=ctx.platform_admin
   ?(ctx.platform_admin.admin_level==="super_admin"?"Super administrateur Révise APS":"Administrateur Révise APS")
   :current
    ?(current.organization_type==="training_center"?(role==="student"?"Élève dans un centre":"Compte entreprise · "+(roleLabels[role]||"Membre")):"Compte personnel")
    :"Compte à configurer";
  const isCompany=current?.organization_type==="training_center"&&role!=="student";
  const isStudent=current?.organization_type==="training_center"&&role==="student";
  const isIndividual=current?.organization_type==="individual";
  const profileMode=ctx.platform_admin?"platform_admin":isStudent?"student":isCompany?"company":isIndividual?"individual":"unconfigured";
  apsEl("apsLearnerHomeBlock").hidden=!(isIndividual||isStudent);
  apsEl("apsStudentSchoolBlock").hidden=!isStudent;
  apsEl("apsCompanyHomeBlock").hidden=!isCompany;
  if(isStudent){
   apsEl("apsStudentSchoolName").textContent=current.name||"Ton centre de formation";
   apsEl("apsLearnerTitle").textContent="Mon espace élève";
   apsEl("apsLearnerDescription").textContent="Révise avec les outils de ton établissement et retrouve ta progression.";
  }else if(isIndividual){
   apsEl("apsLearnerTitle").textContent="Mon espace personnel";
   apsEl("apsLearnerDescription").textContent="Retrouve tes entraînements, tes fiches et tes résultats personnels.";
  }else if(isCompany){
   apsEl("apsCompanyTitle").textContent=current.name||"Espace de gestion du centre";
  }
  apsEl("apsSpacesBlock").hidden=!!(isIndividual||isStudent);
  apsEl("apsWorkspaceTools").hidden=!!current;
  apsEl("apsSubscriptionBlock").hidden=isStudent;
  apsEl("apsAdminBlock").hidden=!(ctx.platform_admin||(isCompany&&["owner","admin","instructor"].includes(role)));
  apsEl("apsWorkspaceSetupBlock").hidden=orgs.length>0;
  apsEl("apsWorkspaceTools").hidden=orgs.length>0;
  const sub=current?.subscription||null;
  const billingInfo=apsEl("apsSubscriptionInfo");
  const billingDetails=apsEl("apsBillingDetails");
  const statusLabels={active:"Abonnement actif",trialing:"Période d’essai",past_due:"Paiement à régulariser",canceled:"Abonnement résilié",unpaid:"Paiement impayé",paused:"Abonnement en pause",incomplete:"Inscription incomplète",incomplete_expired:"Souscription expirée"};
  if(!current){billingInfo.textContent="Aucun espace sélectionné. Configure ton espace pour consulter ses accès.";billingDetails.hidden=true;}
  else if(isStudent){billingInfo.textContent="Ton accès est géré par ton centre de formation.";billingDetails.hidden=true;}
  else if(sub){
   billingInfo.textContent=statusLabels[sub.status]||"Statut de l’abonnement";
   const end=sub.current_period_end?new Date(sub.current_period_end).toLocaleDateString("fr-FR"):"Non communiqué";
   const plan=apsEsc(sub.plan_code||"Offre non renseignée");
   const seats=sub.seat_limit?'<div><span>Places incluses</span><strong>'+Number(sub.seat_limit)+'</strong></div>':"";
   const cancellation=sub.cancel_at_period_end?'<p class="aps-billing-note">La résiliation est programmée à la fin de la période en cours.</p>':"";
   billingDetails.innerHTML='<div><span>Formule</span><strong>'+plan+'</strong></div><div><span>Prochaine échéance / fin de période</span><strong>'+end+'</strong></div>'+seats+cancellation;
   billingDetails.hidden=false;
  }else{billingInfo.textContent=current?.has_access?"Accès ouvert à la plateforme.":"Aucun accès actif pour cet espace.";billingDetails.hidden=true;}
  const planActions=apsEl("apsSubscriptionBlock").querySelector(".aps-plan-actions");
  planActions.hidden=true;
  apsEl("apsManageBilling").hidden=true;
  const canManage=!!ctx.platform_admin||["owner","admin"].includes(role);
  const isAdmin=!!ctx.platform_admin||(isCompany&&["owner","admin","instructor"].includes(role));
  apsEl("apsAdminBlock").hidden=!isAdmin;
  let toolsHtml="";
  if(ctx.platform_admin?.admin_level==="super_admin") toolsHtml+=`<form id="apsPlatformInviteForm" class="aps-admin-tools"><input type="email" id="apsPlatformInviteEmail" placeholder="E-mail du nouvel administrateur" required><button type="submit" class="btn">Inviter un administrateur</button></form>`;
  if(current?.organization_type==="training_center"&&canManage) toolsHtml+=`<form id="apsCenterInviteForm" class="aps-admin-tools"><input type="email" id="apsCenterInviteEmail" placeholder="E-mail du formateur" required><select id="apsCenterInviteRole"><option value="instructor">Formateur</option><option value="admin">Administrateur du centre</option></select><button type="submit" class="btn">Inviter</button></form><button type="button" class="btn" id="apsCreateClassCode">Générer le code de classe</button>`;
  apsEl("apsAdminTools").innerHTML=toolsHtml||'<span class="aps-muted">Lecture des résultats et progression autorisée.</span>';
  const pform=apsEl("apsPlatformInviteForm");if(pform)pform.addEventListener("submit",apsInvitePlatformAdmin);
  const cform=apsEl("apsCenterInviteForm");if(cform)cform.addEventListener("submit",apsInviteCenterMember);
  const codeBtn=apsEl("apsCreateClassCode");if(codeBtn)codeBtn.addEventListener("click",apsCreateClassCode);
  void apsRegisterDevice();
  if(typeof updateStats==="function")updateStats();
  if(!current&&!ctx.platform_admin)apsMessage("Ton compte est bien connecté. Choisis maintenant un compte personnel ou entreprise pour configurer ton espace.");
  else if(apsHasAccess)apsMessage("Ton accès est actif. Tes résultats peuvent être enregistrés dans ton espace.");
  else apsMessage("Ton compte est connecté. Un espace actif ou un code de classe valide est nécessaire pour accéder aux entraînements.");
  apsEl("apsPublicAppLink").hidden=false;
  apsCloseAccount();apsShowApp();
  return ctx;
}

function apsOpenLearnerTraining(){
 if(!apsUser||!apsCurrentOrg()||apsCurrentOrg().member_role!=="student")return;
 apsCloseAccount();
 apsShowApp();
 const target=apsEl("training");
 if(target)requestAnimationFrame(()=>target.scrollIntoView({behavior:"smooth",block:"start"}));
}

function apsShowPublicHome(){
 apsEl("home").hidden=false;apsEl("apsAppShell").hidden=true;
 ["correctionsPage","revisionPage","quiz","results"].forEach(id=>apsEl(id).classList.add("hidden"));
 window.scrollTo(0,0);
}
function apsShowApp(){
 if(!apsUser)return apsOpenLogin();
 const current=apsCurrentOrg(),role=current?.member_role;
 const isSchool=current?.organization_type==="training_center"&&role!=="student";
 const isLearner=!!current&&(current.organization_type==="individual"||role==="student");
 const isPlatform=!!apsContext?.platform_admin;
 apsEl("home").hidden=true;apsEl("apsAppShell").hidden=false;
 ["correctionsPage","revisionPage","quiz","results"].forEach(id=>apsEl(id).classList.add("hidden"));
 apsEl("apsLearnerApp").hidden=!(isLearner||isPlatform);
 apsEl("apsLearnerNav").hidden=!(isLearner||isPlatform);
 apsEl("apsSchoolApp").hidden=!isSchool;
 apsEl("apsNoAccess").hidden=isLearner||isPlatform||isSchool;
 apsEl("apsAppTitle").textContent=isSchool?"Espace établissement":isLearner?"Espace apprenant":"Mon espace";
 apsEl("apsAppSubtitle").textContent=isSchool?"Administration et suivi de ton centre.":isLearner?"Tes révisions, tes examens et ta progression.":"Configuration de ton compte.";
 apsEl("apsAppIdentity").textContent=[apsContext?.profile?.first_name,apsContext?.profile?.last_name].filter(Boolean).join(" ")||"Compte connecté";
 if(isSchool){apsEl("apsSchoolHeading").textContent=current?.name||"Pilotage de ton centre";apsEl("apsSchoolAdminMount").appendChild(apsEl("apsAdminBlock"));apsEl("apsAdminBlock").hidden=false;}
 window.scrollTo(0,0);
}
function apsEsc(v){return String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
async function apsRegisterDevice(){
 if(!apsUser)return;
 try{
  let deviceId=localStorage.getItem("apsDeviceId");if(!deviceId){deviceId=crypto.randomUUID();localStorage.setItem("apsDeviceId",deviceId);}
  const ua=navigator.userAgent||"Navigateur";const deviceName=/iPhone|iPad|Android/i.test(ua)?"Mobile / tablette":/Mac/i.test(ua)?"Mac":/Windows/i.test(ua)?"Windows":"Navigateur web";
  await apsClient.from("registered_devices").upsert({user_id:apsUser.id,device_id:deviceId,device_name:deviceName,last_seen_at:new Date().toISOString()},{onConflict:"user_id,device_id"});
 }catch(e){console.warn("Enregistrement appareil",e);}
}
let apsCreateWorkspacePromise=null;
async function apsCreateWorkspace(type,name){
 if(apsCreateWorkspacePromise)return apsCreateWorkspacePromise;
 apsCreateWorkspacePromise=(async()=>{
  const result=await apsInvoke("create-workspace",{organization_type:type,name});
  localStorage.removeItem("apsPendingWorkspaceType");localStorage.removeItem("apsPendingWorkspaceName");
  await apsRefreshContext();
  if(!apsHasAccess)apsMessage("Espace créé. Tu peux maintenant accéder à tes outils de révision.");
  return result;
 })();
 try{return await apsCreateWorkspacePromise;}
 finally{apsCreateWorkspacePromise=null;}
}
async function apsEnsurePendingWorkspace(){
 if(!apsUser)return null;
 const organizations=apsContext?.organizations||[];
 if(organizations.length){
  localStorage.removeItem("apsPendingWorkspaceType");localStorage.removeItem("apsPendingWorkspaceName");
  return null;
 }
 const metadata=apsUser.user_metadata||{};
 const type=localStorage.getItem("apsPendingWorkspaceType")||metadata.aps_account_type;
 if(type!=="individual"&&type!=="training_center")return null;
 const first=String(apsContext?.profile?.first_name||metadata.first_name||"").trim();
 const last=String(apsContext?.profile?.last_name||metadata.last_name||"").trim();
 const savedName=String(localStorage.getItem("apsPendingWorkspaceName")||metadata.aps_organization_name||"").trim();
 const name=type==="individual"?(savedName||[first,last].filter(Boolean).join(" ")||"Compte individuel"):savedName;
 if(name.length<2||name.length>120)throw new Error("Nom d'espace invalide");
 return apsCreateWorkspace(type,name);
}
async function apsLogin(ev){
 ev.preventDefault();const email=apsEl("apsLoginEmail").value.trim();const password=apsEl("apsLoginPassword").value;
 try{const {error}=await apsClient.auth.signInWithPassword({email,password});if(error)throw error;await apsRefreshContext();apsToast("Connexion réussie.");}
 catch(e){apsToast("Connexion impossible : "+e.message);}
}
async function apsStudentLogin(ev){
 ev.preventDefault();
 const first=apsEl("apsStudentLoginFirst").value.trim(),last=apsEl("apsStudentLoginLast").value.trim(),code=apsEl("apsStudentLoginCode").value.trim().toUpperCase();
 const submit=apsEl("apsStudentLoginSubmit");
 if(!first||!last||code.length<6){apsToast("Renseigne ton prénom, ton nom et le code de ton école.");return;}
 submit.disabled=true;submit.textContent="Recherche de ton compte…";
 try{
  const {data,error}=await apsClient.functions.invoke("create-student-account",{body:{first_name:first,last_name:last,code,mode:"login"}});
  if(error){let payload=null;try{payload=await error.context?.json();}catch{}throw new Error(payload?.message||data?.message||"Impossible de retrouver ton compte. Vérifie tes informations.");}
  if(data?.error)throw new Error(data.message||"Compte élève introuvable.");
  if(!data?.session?.access_token||!data?.session?.refresh_token)throw new Error("La session de ton compte n'a pas pu être ouverte.");
  const {error:sessionError}=await apsClient.auth.setSession({access_token:data.session.access_token,refresh_token:data.session.refresh_token});
  if(sessionError)throw sessionError;
  await apsRefreshContext();
  apsOpenLearnerTraining();
  apsToast("Connexion réussie. Ta progression a été retrouvée.");
 }catch(e){apsToast("Connexion école impossible : "+e.message);}
 finally{submit.disabled=false;submit.innerHTML='Retrouver mon espace <span>→</span>';}
}
async function apsSignup(ev){
 ev.preventDefault();
 const first=apsEl("apsFirstName").value.trim(),last=apsEl("apsLastName").value.trim();
 const type=apsEl("apsSignupType").value,center=apsEl("apsCenterName").value.trim();
 const email=apsEl("apsSignupEmail").value.trim(),password=apsEl("apsSignupPassword").value;
 const submit=apsEl("apsSignupForm").querySelector('button[type="submit"]');
 if(submit?.disabled)return;
 if(!first||!last){apsToast("Renseigne ton prénom et ton nom.");return;}
 if(!["individual","training_center","student"].includes(type)){apsToast("Choisis un type de compte valide.");return;}
 if(type==="training_center"&&center.length<2){apsToast("Indique le nom de ton centre.");return;}
 const code=apsEl("apsStudentClassCode").value.trim().toUpperCase();
 if(type==="student"&&(code.length<6||code.length>80)){apsToast("Saisis le code communiqué par ton école.");return;}
 if(type!=="student"&&password.length<8){apsToast("Le mot de passe doit contenir au moins 8 caractères.");return;}
 if(submit){submit.disabled=true;}
 try{
  if(type==="student"){
   apsEl("apsSignupButtonText").textContent="Création du compte élève…";
   const {data,error}=await apsClient.functions.invoke("create-student-account",{body:{first_name:first,last_name:last,code}});
   if(error){
    let payload=null;
    try{payload=await error.context?.json();}catch{}
    throw new Error(payload?.message||data?.message||"Impossible de créer le compte élève. Vérifie le code de ton école.");
   }
   if(data?.error)throw new Error(data.message||"Code école invalide.");
   if(!data?.session?.access_token||!data?.session?.refresh_token)throw new Error("La session du compte élève n'a pas pu être créée.");
   const {error:sessionError}=await apsClient.auth.setSession({access_token:data.session.access_token,refresh_token:data.session.refresh_token});
   if(sessionError)throw sessionError;
   localStorage.removeItem("apsPendingWorkspaceType");localStorage.removeItem("apsPendingWorkspaceName");
   await apsRefreshContext();
   apsOpenLearnerTraining();
   apsToast(data.existing_account?"Ton compte élève a été retrouvé.":"Ton compte élève a été créé et rattaché à ton école.");
   return;
  }

  apsEl("apsSignupButtonText").textContent="Création du compte…";
  const workspaceName=type==="individual"?([first,last].filter(Boolean).join(" ")||"Compte individuel"):center;
  localStorage.setItem("apsPendingWorkspaceType",type);
  localStorage.setItem("apsPendingWorkspaceName",workspaceName);
  const {data,error}=await apsClient.auth.signUp({
   email,password,
   options:{
    emailRedirectTo:location.origin+location.pathname,
    data:{
     first_name:first,last_name:last,
     aps_account_type:type,
     aps_organization_name:workspaceName
    }
   }
  });
  if(error)throw error;
  if(data.session){
   await apsRefreshContext();
   if(type==="individual"||type==="training_center")await apsEnsurePendingWorkspace();
   apsToast("Compte créé. Ton espace est prêt.");
  }else{
   apsToast("Compte créé. Vérifie ta boîte e-mail, valide le lien reçu, puis connecte-toi. Ton espace sera créé automatiquement.");
   apsSetAuthMode("login");
  }
 }catch(e){apsToast("Inscription impossible : "+e.message);}
 finally{if(submit){submit.disabled=false;apsUpdateSignupTypeUI();}}
}
async function apsCreateWorkspaceForm(ev){
 ev.preventDefault();const type=apsEl("apsWorkspaceType").value;const name=type==="individual"?([apsContext?.profile?.first_name,apsContext?.profile?.last_name].filter(Boolean).join(" ")||"Mon compte individuel"):apsEl("apsWorkspaceName").value.trim();
 try{await apsCreateWorkspace(type,name);apsToast("Espace créé.");}catch(e){apsToast("Création impossible : "+e.message);}
}
async function apsStartCheckout(planCode){
 apsToast("Les achats et abonnements ne sont pas ouverts sur la plateforme.");return;
 const org=apsCurrentOrg();if(!org){apsToast("Crée un espace ou rejoins une classe avant de choisir un abonnement.");return;}
 const center=org.organization_type==="training_center";
 if((planCode.startsWith("center_")&&!center)||(planCode.startsWith("individual_")&&center)){apsToast("Cette offre ne correspond pas au type de ton espace.");return;}
 const quantity=center?Number(apsEl("apsSeatCount")?.value||5):1;
 try{const data=await apsInvoke("create-checkout-session",{organization_id:org.id,plan_code:planCode,quantity});if(data.url)location.href=data.url;}
 catch(e){apsToast(e.message==="plan_not_available"?"Les paiements ne sont pas disponibles sur la plateforme.":"Impossible d'ouvrir le paiement : "+e.message);}
}
async function apsManageBilling(){apsToast("La gestion des abonnements n’est pas ouverte sur la plateforme.");}
async function apsInvitePlatformAdmin(ev){ev.preventDefault();try{const email=apsEl("apsPlatformInviteEmail").value.trim();await apsInvoke("invite-platform-admin",{email});apsEl("apsPlatformInviteEmail").value="";apsToast("Invitation administrateur envoyée.");}catch(e){apsToast("Invitation impossible : "+e.message);}}
async function apsInviteCenterMember(ev){ev.preventDefault();try{const org=apsCurrentOrg();const email=apsEl("apsCenterInviteEmail").value.trim(),role=apsEl("apsCenterInviteRole").value;await apsInvoke("invite-member",{organization_id:org.id,email,role});apsEl("apsCenterInviteEmail").value="";apsToast("Invitation envoyée.");}catch(e){apsToast("Invitation impossible : "+e.message);}}
async function apsCreateClassCode(){try{const org=apsCurrentOrg();const data=await apsInvoke("create-class-code",{organization_id:org.id});apsToast("Code de classe : "+data.code+" — copie-le maintenant, il ne sera affiché qu'une fois.");}
 catch(e){apsToast("Impossible de créer le code : "+e.message);}}
async function apsOpenAdminDashboard(){
 const box=apsEl("apsAdminDashboard");box.hidden=false;box.innerHTML='<p class="aps-muted">Chargement du tableau de bord…</p>';
 try{
  const data=await apsInvoke("get-admin-dashboard");
  const seatSummary=(data.seat_usage||[]).map(s=>`${apsEsc((data.organizations||[]).find(o=>o.id===s.organization_id)?.name||"Centre")} : ${s.seats_used}/${s.seat_limit??"—"} places`).join(" · ");
  const rows=(data.students||[]).map(s=>{
   const last=s.last_activity?new Date(s.last_activity).toLocaleDateString("fr-FR"):"Aucun examen";
   const device=s.latest_device?`${apsEsc(s.latest_device)} · ${s.last_device_seen?new Date(s.last_device_seen).toLocaleDateString("fr-FR"):""}`:"Aucun appareil";
   return `<div class="aps-admin-row"><div><strong>${apsEsc(s.first_name)} ${apsEsc(s.last_name)}</strong><span class="aps-admin-submeta">${apsEsc(s.organization)} · Activité : ${last}</span></div><span>${apsEsc(s.estimated_level||"Non évalué")}</span><span>${s.attempts_count}</span><span>${s.best_exam_score==null?"—":Number(s.best_exam_score).toFixed(1).replace(".",",")+"/20"}</span><span>${device}</span></div>`;
  }).join("");
  const supportRows=(data.support_tickets||[]).map(t=>'<details class="aps-support-row"><summary><strong>'+apsEsc(t.subject)+'</strong><span>'+apsEsc(t.email)+' · '+new Date(t.created_at).toLocaleString("fr-FR")+'</span></summary><p>'+apsEsc(t.message)+'</p><a href="mailto:'+encodeURIComponent(t.email)+'?subject='+encodeURIComponent("Réponse à votre demande Révise APS")+'" class="btn btn-secondary">Répondre par e-mail</a><small>Référence : '+apsEsc(t.id)+' · Catégorie : '+apsEsc(t.category)+'</small></details>').join("");
  const privacyRows=(data.privacy_requests||[]).map(r=>'<div class="aps-support-row"><strong>'+apsEsc(r.request_type==="deletion"?"Suppression du compte":"Demande de données")+'</strong><span>'+new Date(r.created_at).toLocaleString("fr-FR")+' · '+apsEsc(r.user_id)+'</span><p>'+apsEsc(r.details||"Aucun détail complémentaire.")+'</p><small>Référence : '+apsEsc(r.id)+' · Statut : '+apsEsc(r.status)+'</small></div>').join("");
  const requestsPanel=data.scope==="platform"?'<section class="aps-admin-requests"><h3>Assistance utilisateurs ('+(data.support_tickets||[]).length+')</h3>'+(supportRows||'<p class="aps-muted">Aucune demande en attente.</p>')+'<h3>Demandes relatives aux données ('+(data.privacy_requests||[]).length+')</h3>'+(privacyRows||'<p class="aps-muted">Aucune demande en attente.</p>')+'</section>':"";
  box.innerHTML=(seatSummary?'<p class="aps-muted">Places utilisées : '+seatSummary+'</p>':"")+'<div class="aps-admin-row aps-admin-head"><strong>Élève / centre</strong><span>Niveau estimé</span><span>Essais</span><span>Meilleur examen</span><span>Dernier appareil</span></div>'+(rows||'<p class="aps-muted">Aucun élève ou résultat enregistré pour le moment.</p>')+'<p class="aps-muted">'+(data.students||[]).length+' élève(s) dans le périmètre autorisé. Le niveau est calculé à partir du meilleur examen blanc enregistré.</p>'+requestsPanel;
 }catch(e){box.innerHTML='<p class="aps-muted">Tableau de bord indisponible : '+apsEsc(e.message)+'</p>';}
}
async function apsLoadQuestionBank(withAnswers=false){
 const org=apsCurrentOrg();if(!apsCanUseLearning())throw new Error("company_account_no_learning");if(!org||(!org.has_access&&!apsContext?.platform_admin))throw new Error("subscription_required");
 if(apsQuestionCacheOrg===org.id&&(!withAnswers||apsQuestionCacheWithAnswers)&&BANK.length)return BANK;
 const endpoint=withAnswers?"get-question-corrections":"get-questions";
 const data=await apsInvoke(endpoint,{organization_id:org.id});
 BANK=(data.questions||[]).map(q=>({id:Number(q.id),q:q.question,opts:q.options,theme:q.theme,...(withAnswers?{correct:Number(q.correct_index)}:{})}));
 apsQuestionCacheOrg=org.id;apsQuestionCacheWithAnswers=withAnswers;
 if(!BANK.length)throw new Error("question_bank_unavailable");
 return BANK;
}
async function apsLoadStudyContent(){
 const org=apsCurrentOrg();if(!apsCanUseLearning())throw new Error("company_account_no_learning");if(!org||(!org.has_access&&!apsContext?.platform_admin))throw new Error("subscription_required");
 if(!Object.keys(STUDY).length){
  const data=await apsInvoke("get-study-content",{organization_id:org.id});
  STUDY=data.study||{};REV_ORDER=data.order||Object.keys(STUDY);
 }
}
async function apsRenderRevisionPriorities(){
 const summary=$("apsPrioritySummary"),chart=$("apsPriorityChart"),rows=$("apsPriorityRows"),advice=$("apsPriorityAdvice");
 if(!summary||!chart||!rows||!advice)return;
 const themes=["Cadre juridique","Sécurité incendie & technique","Communication & comportement","Risques majeurs & secours"];
 const counts=Object.fromEntries(themes.map(t=>[t,{total:0,correct:0}]));
 let attempts=[];
 try{
  const org=apsCurrentOrg();
  if(apsUser&&org){
   const {data,error}=await apsClient.from("quiz_attempts").select("answers,completed_at").eq("organization_id",org.id).eq("user_id",apsUser.id).order("completed_at",{ascending:false}).limit(100);
   if(error)throw error;
   attempts=data||[];
  }
 }catch(e){console.warn("Analyse des priorités",e);}
 const themeById=new Map((BANK||[]).map(q=>[Number(q.id),q.theme]));
 if(attempts.length){
  for(const attempt of attempts){
   for(const a of (attempt.answers||[])){
    const theme=themeById.get(Number(a.id));
    if(!counts[theme])continue;
    counts[theme].total++;
    if(Number(a.selected)===Number(a.correct_index))counts[theme].correct++;
   }
  }
 }else{
  for(const q of (apsVerifiedReview||[])){
   const theme=q.theme;if(!counts[theme])continue;
   counts[theme].total++;
   if(q.selected===q.correct_index)counts[theme].correct++;
  }
 }
 const data=themes.map(theme=>({theme,...counts[theme],rate:counts[theme].total?Math.round(counts[theme].correct/counts[theme].total*100):0}))
  .filter(x=>x.total).sort((a,b)=>(a.rate-b.rate)||(b.total-a.total));
 if(!data.length){
  summary.innerHTML="<p class='sub'>Pas encore assez de réponses enregistrées pour établir tes priorités.</p>";
  chart.innerHTML="";rows.innerHTML="";advice.textContent="Termine quelques QCU pour obtenir une analyse fiable par thème.";return;
 }
 const weakest=data[0],all=data.reduce((n,x)=>n+x.total,0),good=data.reduce((n,x)=>n+x.correct,0);
 summary.innerHTML=`<div class="aps-priority-kpi"><strong>${Math.round(good/all*100)}%</strong><span>Réussite globale</span></div><div class="aps-priority-kpi"><strong>${all}</strong><span>Réponses analysées</span></div><div class="aps-priority-kpi"><strong>${data.length}</strong><span>Thèmes évalués</span></div>`;
 chart.innerHTML=data.map(x=>`<div class="aps-priority-barrow"><div><b>${apsEsc(x.theme)}</b><span>${x.rate}%</span></div><div class="aps-priority-track"><i style="width:${x.rate}%"></i></div></div>`).join("");
 rows.innerHTML=data.map((x,i)=>`<tr><td>${apsEsc(x.theme)}</td><td>${x.rate}%</td><td>${x.total-x.correct}</td><td><span class="aps-priority-tag ${i===0?"is-high":x.rate<75?"is-medium":"is-low"}">${i===0?"À travailler en premier":x.rate<75?"À renforcer":"Bien maîtrisé"}</span></td></tr>`).join("");
 advice.textContent=`Priorité conseillée : ${weakest.theme} (${weakest.rate}% de réussite sur ${weakest.total} réponse(s)). Reprends ce thème, puis refais un QCU pour mesurer ta progression.`;
}
function apsRenderVerifiedAttemptReview(filter="all"){
 const rows=apsVerifiedReview.filter(q=>filter!=="wrong"||q.selected!==q.correct_index);
 $("review").innerHTML=rows.length?rows.map((q,i)=>{
  const wrong=q.selected!==q.correct_index;
  return `<article class="attempt-question"><div class="attempt-qtop"><span class="attempt-number">Question ${i+1} / ${apsVerifiedReview.length}</span><span class="attempt-status ${wrong?'status-bad':'status-good'}">${wrong?'À revoir':'Bonne réponse'}</span></div><h4>${apsEsc(q.question)}</h4><div class="attempt-options">${q.options.map((option,j)=>`<div class="attempt-option ${j===q.correct_index?'option-correct':''} ${j===q.selected&&wrong?'option-user-wrong':''}"><b>${'ABCD'[j]}</b><span>${apsEsc(option)}</span>${j===q.correct_index?'<strong class="option-label">Bonne réponse</strong>':(j===q.selected?'<strong class="option-label">Ta réponse</strong>':'')}</div>`).join('')}</div><div class="attempt-explanation"><b>Explication</b><p>${apsEsc(q.explanation||'Révise cette notion dans la fiche de cours.')}</p></div></article>`;
 }).join(''):'<div class="card" style="margin-top:16px"><b>Aucune erreur dans cette série.</b><p style="color:var(--muted);margin-bottom:0">Toutes tes réponses sont correctes.</p></div>';
 $("showAllAttempt").classList.toggle("active-filter",filter==="all");$("showWrongAttempt").classList.toggle("active-filter",filter==="wrong");
}
renderAttemptReview=apsRenderVerifiedAttemptReview;
async function apsFinishSecure(){
 if(apsFinishBusy)return;apsFinishBusy=true;stopExamTimer();
 try{
  const org=apsCurrentOrg();if(!apsCanUseLearning())throw new Error("company_account_no_learning");if(!apsUser||!org||!org.has_access)throw new Error("subscription_required");
  const payload={organization_id:org.id,mode:lastConfig?.type==="guided"?"random":(lastConfig?.type||"random"),topic:lastConfig?.theme||null,answers:current.map((q,i)=>({id:q.id,answer:Number.isInteger(answers[i])?answers[i]:null})),duration_seconds:null};
  const data=await apsInvoke("save-attempt",payload);
  const correct=Number(data.attempt.correct_answers),total=Number(data.attempt.total_questions),score20=Number(data.attempt.score),passed=!!data.passed;
  apsVerifiedReview=data.review||[];
  lastAttempt={mode:currentMode,items:apsVerifiedReview.map(q=>({id:q.id,answer:q.selected,correct:q.correct_index}))};
  const history=JSON.parse(localStorage.getItem("apsHistory")||"[]");
  history.unshift({date:new Date().toLocaleDateString("fr-FR"),mode:currentMode,score:score20,correct,total});
  localStorage.setItem("apsHistory",JSON.stringify(history.slice(0,20)));
  localStorage.setItem("apsDone",String(Number(localStorage.getItem("apsDone")||0)+total));
  $("quiz").classList.add("hidden");$("results").classList.remove("hidden");
  $("score").textContent=`${correct}/${total} · ${score20.toFixed(1).replace('.',',')}/20`;
  $("score").className="resultscore "+(lastConfig.type==="exam"?(passed?"pass":"fail"):"");
  $("resultText").textContent=lastConfig.type==="exam"?(passed?"Admis — seuil atteint":"Non admis — seuil de 12/20 non atteint"):(score20>=12?"Très bon travail":"Continue tes révisions");
  $("resultDetail").textContent=`${correct} bonne(s) réponse(s) sur ${total}. ${lastConfig.type==="exam"?"Il fallait au moins 24 bonnes réponses sur 40.":""}`;
  renderAttemptReview("all");updateStats();await apsRefreshRemoteStats();await apsRenderRevisionPriorities();window.scrollTo(0,0);
 }catch(e){apsToast("Correction serveur impossible : "+e.message+". Tes réponses restent affichées ; réessaie quand la connexion fonctionne.");}
 finally{apsFinishBusy=false;}
}

async function apsRefreshRemoteStats(){
 const doneEl=apsEl("statDone"),bestEl=apsEl("statBest");
 if(doneEl)doneEl.textContent="0";
 if(bestEl)bestEl.textContent="—";
 if(!apsUser||!apsHasAccess)return;
 const org=apsCurrentOrg();if(!org)return;
 try{
  const {data,error}=await apsClient.from("quiz_attempts").select("score,correct_answers,total_questions,completed_at,mode").eq("organization_id",org.id).eq("user_id",apsUser.id).order("completed_at",{ascending:false}).limit(100);
  if(error)throw error;
  if(!data?.length)return;
  const done=data.reduce((n,x)=>n+Number(x.total_questions),0);
  const best=Math.max(...data.map(x=>Number(x.score)));
  if(doneEl)doneEl.textContent=String(done);
  if(bestEl)bestEl.textContent=best.toFixed(1).replace(".",",")+"/20";
 }catch(e){console.warn("Statistiques serveur",e);}
}
function apsProtect(fn,loadStudy=false,keepAppShell=false,withAnswers=false){return async function(...args){if(!apsUser){apsOpenAccount();apsToast("Connecte-toi pour accéder aux entraînements.");return;}if(!apsCanUseLearning()){apsShowApp();apsToast("Les outils de révision sont réservés aux comptes apprenants.");return;}if(!apsHasAccess){apsOpenAccount();apsToast("Un espace actif ou un code de classe valide est nécessaire.");return;}try{if(loadStudy)await apsLoadStudyContent();else await apsLoadQuestionBank(withAnswers);if(!keepAppShell){apsEl("apsAppShell").hidden=true;apsEl("home").hidden=false;}return fn.apply(this,args);}catch(e){console.error("Révision APS",e);apsToast("Impossible de charger les questions : "+e.message);}};}
startTheme=apsProtect(startTheme);startRandom=apsProtect(startRandom,false,false,true);startExam=apsProtect(startExam);startGuided=apsProtect(startGuided);openRevisionPage=apsProtect(openRevisionPage,true);showThemes=apsProtect(showThemes,false,true);
const apsOriginalOpenCorrections=openCorrections;
openCorrections=async function(mode="all"){if(!apsUser){apsOpenAccount();apsToast("Connecte-toi pour consulter les corrigés.");return;}if(!apsCanUseLearning()){apsShowApp();apsToast("Les corrigés sont réservés aux comptes apprenants.");return;}if(!apsHasAccess){apsOpenAccount();apsToast("Un abonnement actif ou un code de classe est nécessaire.");return;}try{await apsLoadQuestionBank(true);apsEl("apsAppShell").hidden=true;apsEl("home").hidden=false;return apsOriginalOpenCorrections(mode);}catch(e){apsOpenAccount();apsToast("Corrigés indisponibles : "+e.message);}};
finish=function(){void apsFinishSecure();};

apsEl("apsPublicAppLink").addEventListener("click",apsShowApp);
apsEl("apsAppAccount").addEventListener("click",()=>apsOpenAccount());
apsEl("apsConfigureAccount").addEventListener("click",()=>{apsOpenAccount();});
apsEl("apsSchoolDashboard").addEventListener("click",apsOpenAdminDashboard);
apsEl("apsSchoolManage").addEventListener("click",()=>apsEl("apsSchoolAdminMount").scrollIntoView({behavior:"smooth"}));
apsEl("apsSchoolBilling").addEventListener("click",()=>{apsOpenAccount();});
document.querySelectorAll("[data-aps-app-scroll]").forEach(b=>b.addEventListener("click",()=>{document.getElementById(b.dataset.apsAppScroll)?.scrollIntoView({behavior:"smooth"});}));
document.querySelectorAll("[data-aps-app-action]").forEach(b=>b.addEventListener("click",()=>{const a=b.dataset.apsAppAction;if(a==="revision")openRevisionPage();if(a==="corrections")openCorrections("all");if(a==="logout")apsEl("apsSignOut").click();}));

apsEl("apsAccountOpen").addEventListener("click",()=>apsOpenAccount());
apsEl("apsGoToLearning").addEventListener("click",()=>{apsCloseAccount();const target=document.getElementById("training");if(target)target.scrollIntoView({behavior:"smooth",block:"start"});else goHome();});
apsEl("apsAccountClose").addEventListener("click",apsCloseAccount);apsEl("apsAccountDone").addEventListener("click",apsCloseAccount);
apsEl("apsAccountOverlay").addEventListener("click",e=>{if(e.target===apsEl("apsAccountOverlay"))apsCloseAccount();});

apsEl("apsShowSignupInline").addEventListener("click",()=>apsSetAuthMode("signup"));apsEl("apsShowLoginInline").addEventListener("click",()=>apsSetAuthMode("login"));
apsEl("apsForgotPassword").addEventListener("click",apsResetPassword);

apsEl("apsRecoveryForm").addEventListener("submit",apsSaveNewPassword);
apsEl("apsRecoveryBack").addEventListener("click",()=>apsSetAuthMode("login"));
document.querySelectorAll("[data-aps-open-login]").forEach(btn=>btn.addEventListener("click",apsOpenLogin));
document.querySelectorAll("[data-aps-open-signup]").forEach(btn=>btn.addEventListener("click",()=>apsOpenSignup(btn.dataset.apsOpenSignup)));
document.addEventListener("keydown",ev=>{if(ev.key==="Escape"&&apsEl("apsAccountOverlay").classList.contains("open"))apsCloseAccount();});

apsEl("apsLoginForm").addEventListener("submit",apsLogin);apsEl("apsSignupForm").addEventListener("submit",apsSignup);apsEl("apsWorkspaceForm").addEventListener("submit",apsCreateWorkspaceForm);
document.querySelectorAll("[data-aps-signup-type]").forEach(button=>button.addEventListener("click",()=>{
 apsShowSignupForm(button.dataset.apsSignupType);
}));
apsEl("apsSignupBack").addEventListener("click",apsShowSignupChoices);
apsEl("apsShowLoginFromSignup").addEventListener("click",()=>apsSetAuthMode("login"));
apsEl("apsStudentAccessFromLogin").addEventListener("click",()=>{apsEl("apsLoginForm").hidden=true;apsEl("apsStudentLoginForm").hidden=false;});
apsEl("apsStudentLoginBack").addEventListener("click",()=>{apsEl("apsStudentLoginForm").hidden=true;apsEl("apsLoginForm").hidden=false;});
apsEl("apsStudentLoginForm").addEventListener("submit",apsStudentLogin);
apsEl("apsWorkspaceType").addEventListener("change",apsUpdateWorkspaceTypeUI);
document.querySelectorAll("[data-aps-workspace-type]").forEach(button=>button.addEventListener("click",()=>{
 apsEl("apsWorkspaceType").value=button.dataset.apsWorkspaceType;apsUpdateWorkspaceTypeUI();
}));
apsUpdateSignupTypeUI();apsUpdateWorkspaceTypeUI();
// Lien d'invitation école : parcours simplifié, sans choix de compte ni saisie du code.
const apsInviteParams=new URLSearchParams(location.search);
const apsIsSchoolInviteLink=apsInviteParams.get("inscription")==="eleve"&&!!apsInviteParams.get("code");
(function apsHandleSchoolInviteLink(){
 const params=apsInviteParams;
 if(!apsIsSchoolInviteLink)return;
 const inviteCode=params.get("code").trim().toUpperCase();
 if(inviteCode.length<6||inviteCode.length>80)return;
 apsOpenAccount();
 if(apsUser)return;
 document.body.classList.add("aps-school-invite-mode");
 apsSetAuthMode("signup");
 apsShowSignupForm("student");
 const codeInput=apsEl("apsStudentClassCode");
 codeInput.value=inviteCode;
 codeInput.disabled=true;
 codeInput.required=false;
 apsEl("apsStudentClassCodeWrap").hidden=true;
 apsEl("apsInviteNotice").hidden=false;
 apsEl("apsSignupStepLabel").textContent="INSCRIPTION ÉLÈVE";
 apsEl("apsSignupFormTitle").textContent="Créer mon accès élève";
 apsEl("apsSignupFormDescription").textContent="Ton centre t’a transmis un accès élève à Révise APS. Complète les informations demandées pour rejoindre ton espace.";
 apsEl("apsSignupButtonText").textContent="Créer mon accès élève";
 apsEl("apsSignupTypeHint").hidden=true;
 apsEl("apsAccountTitle").textContent="Bienvenue dans ta classe FGF FORMATIONS";
 apsEl("apsAuthSubtitle").textContent="Ton accès est rattaché à l’établissement qui t’a invité.";
 const back=apsEl("apsSignupBack");
 if(back)back.hidden=true;
 apsEl("apsFirstName").focus({preventScroll:true});
})();
apsEl("apsOrgSelect").addEventListener("change",async()=>{apsSelectedOrgId=apsEl("apsOrgSelect").value;localStorage.setItem("apsSelectedOrgId",apsSelectedOrgId);await apsRefreshContext();});
apsEl("apsManageBilling").addEventListener("click",apsManageBilling);apsEl("apsOpenDashboard").addEventListener("click",apsOpenAdminDashboard);
apsEl("apsSignOut").addEventListener("click",async()=>{await apsClient.auth.signOut();apsUser=null;apsContext=null;apsHasAccess=false;apsEl("apsPublicAppLink").hidden=true;apsEl("home").hidden=false;apsEl("apsAppShell").hidden=true;apsSwitchLocalProgress("guest");apsResetPrivateContent();apsEl("apsAuthView").hidden=false;apsEl("apsAccountView").hidden=true;apsSetAuthMode("login");apsSetSignedInUI(false);apsCloseAccount();apsEl("apsAccountOpen").textContent="Mon compte";apsToast("Déconnexion effectuée.");});
document.querySelectorAll("[data-aps-plan]").forEach(btn=>btn.addEventListener("click",()=>{if(!apsUser){apsOpenAccount();apsSetAuthMode("signup");return;}void apsStartCheckout(btn.dataset.apsPlan);}));
apsClient.auth.onAuthStateChange((_event,session)=>{
 apsSetSignedInUI(!!session?.user);
 if(_event==="PASSWORD_RECOVERY"){
  setTimeout(()=>{apsOpenAccount();apsEl("apsAuthView").hidden=true;apsEl("apsAccountView").hidden=true;apsEl("apsRecoveryView").hidden=false;apsEl("apsAccountTitle").textContent="Nouveau mot de passe";apsEl("apsAuthSubtitle").textContent="Choisis un mot de passe sécurisé.";},0);
 }
 if(session?.user){setTimeout(async()=>{try{await apsRefreshContext();await apsEnsurePendingWorkspace();await apsRefreshRemoteStats();}catch(e){console.warn("Compte Révise APS",e);apsToast("Compte connecté, mais la configuration de l'espace n'a pas abouti : "+e.message);}},0);}
 else{apsUser=null;apsContext=null;apsHasAccess=false;apsSetSignedInUI(false);apsEl("apsPublicAppLink").hidden=true;apsEl("home").hidden=false;apsEl("apsAppShell").hidden=true;if(!apsIsSchoolInviteLink){apsCloseAccount();apsResetPrivateContent();}}
});
// Supabase émet INITIAL_SESSION via onAuthStateChange : pas besoin d’un second getSession().
// Cela évite de charger deux fois le contexte, les appareils et les statistiques au démarrage.

/* ===== Extracted script section ===== */

if("serviceWorker" in navigator && (location.protocol === "https:" || location.hostname === "localhost")){window.addEventListener("load",()=>navigator.serviceWorker.register("./sw.js").catch(()=>{}));}

/* ===== Extracted script section ===== */

(()=>{const params=new URLSearchParams(location.search);const action=params.get("open");if(!action)return;const type=params.get("type");setTimeout(()=>{if(action==="signup"&&typeof apsOpenSignup==="function"){apsOpenSignup();if(type==="school"&&typeof apsShowSignupForm==="function")apsShowSignupForm("training_center");else if(type==="individual"&&typeof apsShowSignupForm==="function")apsShowSignupForm("individual");else if(type==="student"&&typeof apsShowSignupForm==="function")apsShowSignupForm("student");}else if(action==="login"&&typeof apsOpenLogin==="function"){apsOpenLogin();}},180);})();