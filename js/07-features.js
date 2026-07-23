/* 07-features — processing, drag gestures, timeline reorder */
function startProcessing(){
  cleanup();
  state.processing=.02;
  state.processingStartedAt=Date.now();
  save();
  go("processing");
}
function updateProcessingUI(){
  const steps=$$("[data-processing-step]");
  if(!steps.length)return;
  const complete=state.processing>=1;
  const scaled=Math.min(state.processing,.9999)*steps.length;
  const current=Math.floor(scaled);
  steps.forEach((step,i)=>{
    const done=complete||i<current;
    const active=!complete&&i===current;
    step.classList.toggle("completed",done);
    step.classList.toggle("current",active);
    const statusIcon=$(".material-icons-round",step);
    if(statusIcon)statusIcon.textContent=done?"check_circle":active?"radar":"circle";
    const percent=$(".percent",step);
    if(percent)percent.textContent=done?"100%":active?`${Math.floor((scaled-current)*100)}%`:"";
    step.setAttribute("aria-label",`${step.querySelector("span:not(.material-icons-round)")?.textContent||""}${done?"，已完成":active?"，处理中":""}`);
  });
  const progress=$(".processing progress");
  if(progress)progress.value=state.processing;
}
function runProcessing(){
  cleanup();
  updateProcessingUI();
  let timer=setInterval(()=>{
    state.processing=Math.min(1,state.processing+.02);
    saveSoon(1000);
    updateProcessingUI();
    if(state.processing>=1){
      clearInterval(timer);
      state.processingStartedAt=null;
      save();
      setTimeout(()=>go("editor"),450);
    }
  },180);
  cleanup=()=>clearInterval(timer);
}
function enhanceInteractive(root=document){
  $$("[data-go]:not(button), [data-action]:not(button):not(input):not(form)",root).forEach(el=>{
    if(!el.hasAttribute("tabindex")) el.tabIndex=0;
    if(!el.hasAttribute("role")) el.setAttribute("role","button");
  });
}
function reorderTimeline(fromId, toId){
  fromId=Number(fromId); toId=Number(toId);
  if(!Number.isFinite(fromId)||!Number.isFinite(toId)||fromId===toId) return false;
  const arr=state.timelineOrder;
  const fromI=arr.indexOf(fromId);
  const toIOrig=arr.indexOf(toId);
  if(fromI<0||toIOrig<0) return false;
  const [item]=arr.splice(fromI,1);
  const toI=arr.indexOf(toId);
  if(toI<0) return false;
  if(fromI<toIOrig) arr.splice(toI+1,0,item);
  else arr.splice(toI,0,item);
  save();
  return true;
}
function assistantPad(){ return 10; }
function assistantOrbSize(){ return 52; }
function assistantBounds(){
  const phone=$("#phone");
  const pad=assistantPad(), size=assistantOrbSize();
  return {
    phone,
    pad,
    size,
    minX:pad,
    maxX:Math.max(pad, phone.clientWidth-size-pad),
    minY:pad,
    maxY:Math.max(pad, phone.clientHeight-size-pad)
  };
}
function assistantPointFromState(){
  const {pad,size,minX,maxX,minY,maxY,phone}=assistantBounds();
  const side=state.assistantSide==="left"?"left":"right";
  const yRange=Math.max(1, phone.clientHeight-size-pad*2);
  const top=clamp(pad+(state.assistantY??0.52)*yRange, minY, maxY);
  const left=side==="left"?minX:maxX;
  return {left, top, side, pad, size, minX, maxX, minY, maxY};
}
function placeAssistantOrb(el, left, top, {animate=false, side=null}={}){
  if(!el) return;
  const {minX,maxX,minY,maxY}=assistantBounds();
  const x=clamp(left, minX, maxX);
  const y=clamp(top, minY, maxY);
  el.classList.toggle("snapping", !!animate);
  el.classList.toggle("dragging", !animate);
  el.style.left=`${x}px`;
  el.style.top=`${y}px`;
  el.style.right="auto";
  el.style.bottom="auto";
  if(side){
    el.classList.toggle("side-left", side==="left");
    el.classList.toggle("side-right", side==="right");
  }
  return {left:x, top:y};
}
function persistAssistantPos(left, top, side){
  const {pad,size,phone}=assistantBounds();
  const yRange=Math.max(1, phone.clientHeight-size-pad*2);
  state.assistantSide=side;
  state.assistantY=clamp((top-pad)/yRange, 0, 1);
  save();
}
function applyAssistantLayout(el){
  if(!el) return;
  const {left, top, side}=assistantPointFromState();
  placeAssistantOrb(el, left, top, {animate:false, side});
  el.classList.remove("dragging","snapping");
}
function bindAssistantDrag(){
  const el=$("[data-assistant]");
  if(!el) return;
  const handle=el.querySelector(".assistant-handle");
  if(!handle) return;
  applyAssistantLayout(el);
  let drag=null;
  handle.addEventListener("pointerdown", e=>{
    if(e.button!==0) return;
    const rect=el.getBoundingClientRect();
    drag={
      pointerId:e.pointerId,
      grabX:e.clientX-rect.left,
      grabY:e.clientY-rect.top,
      startX:e.clientX,
      startY:e.clientY,
      moved:false,
      history:[{t:performance.now(), x:e.clientX, y:e.clientY}]
    };
    handle.classList.add("is-pressed");
    handle.setPointerCapture(e.pointerId);
  });
  handle.addEventListener("pointermove", e=>{
    if(!drag||drag.pointerId!==e.pointerId) return;
    const phone=$("#phone").getBoundingClientRect();
    const dx=e.clientX-drag.startX, dy=e.clientY-drag.startY;
    if(!drag.moved && Math.hypot(dx,dy)>10){
      drag.moved=true;
      el.classList.add("dragging");
      el.classList.remove("snapping");
      handle.classList.remove("is-pressed");
    }
    if(!drag.moved) return;
    placeAssistantOrb(el, e.clientX-phone.left-drag.grabX, e.clientY-phone.top-drag.grabY, {animate:false});
    drag.history.push({t:performance.now(), x:e.clientX, y:e.clientY});
    if(drag.history.length>5) drag.history.shift();
  });
  const endDrag=e=>{
    if(!drag||drag.pointerId!==e.pointerId) return;
    const moved=drag.moved;
    handle.classList.remove("is-pressed");
    try{ handle.releasePointerCapture(e.pointerId); }catch{}
    if(!moved){
      drag=null;
      return;
    }
    e.preventDefault();
    const phone=$("#phone");
    const phoneRect=phone.getBoundingClientRect();
    let vx=0, vy=0;
    const hist=drag.history;
    if(hist.length>=2){
      const a=hist[0], b=hist[hist.length-1], dt=Math.max(16, b.t-a.t);
      vx=(b.x-a.x)/(dt/1000);
      vy=(b.y-a.y)/(dt/1000);
    }
    const rect=el.getBoundingClientRect();
    const currentLeft=rect.left-phoneRect.left;
    const currentTop=rect.top-phoneRect.top;
    const projectedCenter=currentLeft+assistantOrbSize()/2+projectVelocity(vx);
    const side=projectedCenter<phone.clientWidth/2?"left":"right";
    const {minX,maxX,minY,maxY}=assistantBounds();
    const targetLeft=side==="left"?minX:maxX;
    const targetTop=clamp(currentTop+projectVelocity(vy)*.15, minY, maxY);
    persistAssistantPos(targetLeft, targetTop, side);
    placeAssistantOrb(el, targetLeft, targetTop, {animate:true, side});
    const clearSnap=()=>el.classList.remove("snapping","dragging");
    el.addEventListener("transitionend", clearSnap, {once:true});
    setTimeout(clearSnap, 500);
    cancelledPresses.add(handle);
    drag=null;
  };
  handle.addEventListener("pointerup", endDrag);
  handle.addEventListener("pointercancel", endDrag);
}
function bindSheetDrag(){
  const sheet=$(".modal:not(.dialog)");
  if(!sheet) return;
  let drag=null;
  const setY=y=>{
    sheet.style.transition="none";
    sheet.style.transform=`translateY(${y}px)`;
  };
  sheet.addEventListener("pointerdown", e=>{
    if(e.button!==0) return;
    if(e.target.closest("button, a, input, textarea, [data-action], [data-go]")) return;
    drag={
      pointerId:e.pointerId,
      startY:e.clientY,
      y:0,
      moved:false,
      history:[{t:performance.now(), y:e.clientY}]
    };
    sheet.setPointerCapture(e.pointerId);
  });
  sheet.addEventListener("pointermove", e=>{
    if(!drag||drag.pointerId!==e.pointerId) return;
    const dy=e.clientY-drag.startY;
    if(!drag.moved && Math.abs(dy)>10) drag.moved=true;
    if(!drag.moved) return;
    drag.y=clamp(dy, 0, sheet.clientHeight+80);
    setY(drag.y);
    drag.history.push({t:performance.now(), y:e.clientY});
    if(drag.history.length>5) drag.history.shift();
  });
  const endDrag=e=>{
    if(!drag||drag.pointerId!==e.pointerId) return;
    try{ sheet.releasePointerCapture(e.pointerId); }catch{}
    if(!drag.moved){ drag=null; return; }
    let vy=0;
    const hist=drag.history;
    if(hist.length>=2){
      const a=hist[0], b=hist[hist.length-1], dt=Math.max(16, b.t-a.t);
      vy=(b.y-a.y)/(dt/1000);
    }
    const projected=drag.y+projectVelocity(vy);
    const shouldClose=projected>sheet.clientHeight*0.28 || vy>900;
    sheet.style.transition="transform .42s cubic-bezier(.2,.8,.2,1)";
    if(shouldClose){
      sheet.style.transform=`translateY(${sheet.clientHeight+40}px)`;
      const finish=()=>closeModal();
      sheet.addEventListener("transitionend", finish, {once:true});
      setTimeout(finish, 480);
    }else{
      sheet.style.transform="translateY(0)";
    }
    drag=null;
  };
  sheet.addEventListener("pointerup", endDrag);
  sheet.addEventListener("pointercancel", endDrag);
}
