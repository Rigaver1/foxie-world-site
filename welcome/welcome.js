
(()=>{
const a=document.querySelector('#arrival'),v=a.querySelector('video');
const idle=document.getElementById('idleMia'),yes=document.getElementById('sayYes'),nameInput=document.getElementById('arrivalName'),form=document.getElementById('arrivalForm'),reply=document.getElementById('arrivalNext'),copy=a.querySelector('.arrival-copy'),storyArt=document.getElementById('arrivalStoryArt'),choices=document.getElementById('arrivalChoices'),measure=document.getElementById('arrivalMeasure'),typed=document.getElementById('arrivalTyped'),live=document.getElementById('arrivalLive'),transition=document.getElementById('arrivalTransition');
const initialText=measure.textContent;
const answerArt=document.getElementById('arrivalAnswerArt');
const secretArt1=document.getElementById('arrivalSecretArt1');
const secretArt2=document.getElementById('arrivalSecretArt2');
const poses={neutral:storyArt,character:answerArt,secret1:secretArt1,secret2:secretArt2};
const storyQuestion='Даже не знаю, с чего начать. Наверное, у каждого есть что-то, что делает его особенным. Что бы тебе хотелось узнать обо мне?';
const characterAnswer='Я люблю быть собой и никогда не стараюсь казаться удобной для других. Иногда бываю дерзкой, иногда слишком уверенной в себе. Но разве без этого со мной было бы так интересно?';
const secretAnswer1='У меня есть маленькое увлечение — покорять сердца. Иногда для этого достаточно одной улыбки.';
const secretAnswer2='Мне нравится очаровывать людей. Особенно тех, кто уверен, что на них мои чары не действуют.';
const farewell='Думаю, для первой встречи я рассказала достаточно. А теперь хочу показать тебе место, где начинается самое интересное.';
const HOME='https://miafan.ru/';
const STORAGE_KEY='foxie.welcome.v1';
const REPLAY=new URLSearchParams(window.location.search).get('replay')==='1';
function loadProgress(){
 try{
  if(REPLAY){localStorage.removeItem(STORAGE_KEY);return null;}
  const value=JSON.parse(localStorage.getItem(STORAGE_KEY)||'null');
  if(!value||value.version!==1||!['named','story','completed'].includes(value.phase))return null;
  if(value.phase!=='completed'&&(typeof value.name!=='string'||!value.name.trim()))return null;
  return {phase:value.phase,name:typeof value.name==='string'?value.name.trim().slice(0,28):'',read:Array.isArray(value.read)?value.read.filter(key=>key==='character'||key==='secret'):[]};
 }catch{return null;}
}
const saved=loadProgress();
if(REPLAY){
 try{
  const clean=new URL(window.location.href);
  clean.searchParams.delete('replay');
  window.history.replaceState(null,'',clean.pathname+clean.search+clean.hash);
 }catch{/* Replay still works if browser history is unavailable. */}
}
if(saved?.phase==='completed'){
 window.location.replace(HOME);
 return;
}
const completedChoices=new Set(saved?.read||[]);
let playerName=saved?.name||'';
function saveProgress(phase){
 try{
  localStorage.setItem(STORAGE_KEY,JSON.stringify({version:1,phase,name:phase==='completed'?'':playerName,read:[...completedChoices]}));
 }catch{/* Blocked storage must never stop the story or the exit. */}
}

const panelFade=720,artFade=1050,readPause=8000;
let branchTimer;
const reducedMotion=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
let done=false,ready=false,timeout,storyStep=0,transitioning=false,transitionTimer,typing=false,typeTimer,typeTarget='',typeDone=null;
document.body.style.overflow='hidden';
function finishTyping(){
 if(!typing)return;
 clearTimeout(typeTimer);typed.textContent=typeTarget;typing=false;a.classList.remove('typing');
 [form,choices,reply].forEach(el=>{if(!el.hidden)el.classList.add('arrival-control-in')});
 const cb=typeDone;typeDone=null;if(cb)cb();
}
function typeMessage(text,onComplete,startDelay=220){
 clearTimeout(typeTimer);[form,choices,reply].forEach(el=>el.classList.remove('arrival-control-in'));copy.classList.remove('new-message');typeTarget=text;typeDone=onComplete||null;
 measure.textContent=text;typed.textContent='';live.textContent=text;typing=true;a.classList.add('typing');
 if(reducedMotion){finishTyping();return;}
 const characters=Array.from(text);let i=0;
 const delay=46;
 function tick(){
  if(!typing||done)return;
  typed.textContent+=characters[i]||'';i++;
  if(i>=characters.length){finishTyping();return;}
  typeTimer=setTimeout(tick,delay+(/[.!?…]/.test(characters[i-1])?125:characters[i-1]===','?70:0));
 }
 typeTimer=setTimeout(tick,startDelay);
}
copy.addEventListener('click',finishTyping);
window.addEventListener('pageshow',event=>{
 if(event.persisted&&done)window.location.replace(HOME);
});
function reveal(){
 if(done||storyStep||ready)return;
 ready=true;clearTimeout(timeout);a.classList.add('live','talk');
 a.querySelector('.line').hidden=true;
 typeMessage(initialText,()=>{yes.disabled=false;nameInput.disabled=false;},640);
}
function fallback(){
 if(done||storyStep)return;
 v.pause();idle.pause();idle.style.opacity=0;v.style.opacity=1;
 reveal();
}
function startLoop(){
 if(done||storyStep)return;
 reveal();
 idle.muted=true;idle.preload="auto";
 idle.onplaying=()=>{if(!done&&!storyStep){idle.style.opacity=1;v.style.opacity=0}};
 idle.play().catch(fallback);
}
function next(){
 if(done||!ready||typing||transitioning)return;
 done=true;clearTimeout(timeout);clearTimeout(transitionTimer);clearTimeout(typeTimer);clearTimeout(branchTimer);idle.pause();v.pause();
 saveProgress('completed');
 reply.disabled=true;
 a.classList.add('site-exit');
 // Keep the prototype hidden while the final scene fades to its dark background.
 setTimeout(()=>window.location.replace(HOME),reducedMotion?0:750);
}
nameInput.addEventListener('input',()=>nameInput.setCustomValidity(''));
form.addEventListener('submit',e=>{
 e.preventDefault();
 if(typing||!ready||form.hidden)return;
 const name=nameInput.value.trim().slice(0,28);
 if(!name){nameInput.setCustomValidity('Введи имя или никнейм');nameInput.reportValidity();return;}
 playerName=name;saveProgress('named');
 form.hidden=true;reply.hidden=false;
 typeMessage(name+'… Какое красивое имя. Теперь, когда мы познакомились, хочешь, я немного расскажу о себе?',()=>reply.focus({preventScroll:true}));
});
function storyMessage(text,button,startDelay=220){
 reply.hidden=!button;
 if(button)reply.textContent=button;
 typeMessage(text,()=>{if(button)reply.focus({preventScroll:true});else{const first=choices.querySelector('button:not(:disabled)');if(first)first.focus({preventScroll:true});}},startDelay);
}
function beginStory(){
 if(done||!ready||storyStep||transitioning||typing)return;
 storyStep=1;saveProgress('story');transitioning=true;clearTimeout(timeout);
 transition.setAttribute('aria-hidden','false');a.classList.add('changing');v.pause();idle.pause();reply.hidden=true;
 transitionTimer=setTimeout(()=>{
  if(done)return;
  a.classList.add('story','story-enter');storyArt.setAttribute('aria-hidden','false');
  a.classList.remove('changing');transition.setAttribute('aria-hidden','true');
  transitionTimer=setTimeout(()=>{
   if(done)return;
   choices.hidden=false;
   storyMessage(storyQuestion,null,640);
   a.classList.remove('story-enter');transitioning=false;
  },reducedMotion?0:900);
 },3000);
}
function setPose(pose){
 a.dataset.pose=pose;
 Object.entries(poses).forEach(([key,art])=>art.setAttribute('aria-hidden',String(pose!==key)));
}
// Fade the dialogue, crossfade the portrait, then reveal and type the next line.
function switchScene(pose,text,onComplete,buttonLabel=null){
 transitioning=true;a.classList.add('branch-changing');
 branchTimer=setTimeout(()=>{
  if(done)return;
  choices.hidden=true;reply.hidden=true;
  const changePose=a.dataset.pose!==pose;
  setPose(pose);
  branchTimer=setTimeout(()=>{
   if(done)return;
   if(buttonLabel){reply.hidden=false;reply.textContent=buttonLabel;}
   a.classList.remove('branch-changing');
   typeMessage(text,onComplete,reducedMotion?0:500);
  },reducedMotion?0:(changePose?artFade:0));
 },reducedMotion?0:panelFade);
}
function markRead(button){
 completedChoices.add(button.dataset.choice);
 button.disabled=true;button.classList.add('completed');
 button.setAttribute('aria-label',button.textContent+' — уже прочитано');
 saveProgress('story');
}
// Either choice may be read first. Finish only after both choices are complete.
function finishBranch(button){
 markRead(button);
 const allRead=completedChoices.size===choices.querySelectorAll('button[data-choice]').length;
 branchTimer=setTimeout(allRead?beginFarewell:restoreQuestion,readPause);
}
function beginFarewell(){
 storyStep=4;
 switchScene('secret2',farewell,()=>{
  transitioning=false;
  reply.focus({preventScroll:true});
 },'Пойти в мой мир');
}
function restoreQuestion(){
 a.classList.add('branch-changing');transitioning=true;
 branchTimer=setTimeout(()=>{
  if(done)return;
  setPose('neutral');
  branchTimer=setTimeout(()=>{
   if(done)return;
   measure.textContent=storyQuestion;typed.textContent=storyQuestion;live.textContent=storyQuestion;
   storyStep=1;
   choices.hidden=false;
   reply.hidden=true;
   choices.classList.remove('arrival-control-in');reply.classList.remove('arrival-control-in');
   a.classList.remove('branch-changing');
   choices.classList.add('arrival-control-in');
   transitioning=false;
   const focus=choices.querySelector('button:not(:disabled)');
   if(focus)focus.focus({preventScroll:true});
  },reducedMotion?0:artFade);
 },reducedMotion?0:panelFade);
}
choices.addEventListener('click',e=>{
 const button=e.target.closest('button[data-choice]');
 if(!button||button.disabled||storyStep!==1||typing||transitioning)return;
 const key=button.dataset.choice;
 if(completedChoices.has(key))return;
 if(key==='character'){
  switchScene('character',characterAnswer,()=>{
   finishBranch(button);
  });
 }else if(key==='secret'){
  storyStep=2;
  switchScene('secret2',secretAnswer1,()=>{
   branchTimer=setTimeout(()=>{
    storyStep=3;
    switchScene('secret1',secretAnswer2,()=>{
     finishBranch(button);
    });
   },readPause);
  });
 }
});
reply.onclick=()=>{
 if(typing||transitioning)return;
 if(!storyStep){beginStory();return;}
 if(storyStep===4)next();
};
function resumeProgress(){
 if(!saved)return false;
 ready=true;form.hidden=true;nameInput.value=playerName;
 a.classList.add('live','talk');a.querySelector('.line').hidden=true;
 if(saved.phase==='named'){
  reply.hidden=false;
  startLoop();
  typeMessage(playerName+'… Какое красивое имя. Теперь, когда мы познакомились, хочешь, я немного расскажу о себе?',()=>reply.focus({preventScroll:true}),640);
  return true;
 }
 storyStep=1;
 a.classList.add('story');setPose('neutral');v.pause();idle.pause();
 choices.querySelectorAll('button[data-choice]').forEach(button=>{
  if(completedChoices.has(button.dataset.choice)){
   button.disabled=true;button.classList.add('completed');
   button.setAttribute('aria-label',button.textContent+' — уже прочитано');
  }
 });
 if(completedChoices.size===choices.querySelectorAll('button[data-choice]').length){
  beginFarewell();
 }else{
  choices.hidden=false;
  storyMessage(storyQuestion,null,640);
 }
 return true;
}
v.onended=startLoop;
v.ontimeupdate=()=>{a.querySelector('.line').style.width=(100*v.currentTime/(v.duration||6))+'%';};
v.onplaying=()=>{if(done||ready)return;clearTimeout(timeout);a.classList.add('live');idle.preload='auto';timeout=setTimeout(fallback,Math.max(8000,(v.duration||6)*1000+2000));};
v.onerror=fallback;idle.onerror=fallback;
v.muted=true;
if(!resumeProgress()){
 timeout=setTimeout(fallback,3500);
 if(v.error)fallback();else v.play().catch(fallback);
}
})();
