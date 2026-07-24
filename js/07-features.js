/* 07-features — processing, drag gestures, timeline reorder */
let processingCopyState={step:-1,waitIndex:-1,nextWaitAt:0};
function setProcessingCopy(el,text){
  if(!el||el.textContent===text)return;
  el.textContent=text;
  if(!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches&&el.animate){
    el.animate(
      [{opacity:.25,transform:"translateY(4px)"},{opacity:1,transform:"translateY(0)"}],
      {duration:280,easing:"cubic-bezier(.2,.8,.2,1)"}
    );
  }
}
function updateProcessingCopy(current,steps,complete){
  const now=Date.now();
  const main=$("[data-processing-quip]");
  const wait=$("[data-wait-quip]");
  const status=$("[data-processing-status]");
  if(complete){
    setProcessingCopy(main,"大功告成，最后一帧也已经找到最佳角度。");
    if(status)status.textContent="AI 分析完成";
    return;
  }
  if(processingCopyState.step!==current){
    processingCopyState.step=current;
    const pool=processingQuips[current]||processingQuips[0];
    const index=Math.abs(Math.floor((now/1000)+current))%pool.length;
    setProcessingCopy(main,pool[index]);
    const stageName=steps[current]?.querySelector("span:not(.material-icons-round)")?.textContent||"分析素材";
    if(status)status.textContent=`正在${stageName}`;
  }
  if(now>=processingCopyState.nextWaitAt){
    processingCopyState.waitIndex=(processingCopyState.waitIndex+1)%processingWaitQuips.length;
    processingCopyState.nextWaitAt=now+2600;
    setProcessingCopy(wait,processingWaitQuips[processingCopyState.waitIndex]);
  }
}
function startProcessing(){
  cleanup();
  processingCopyState={step:-1,waitIndex:-1,nextWaitAt:0};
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
    const wasDone=step.classList.contains("completed");
    const wasActive=step.classList.contains("current");
    step.classList.toggle("completed",done);
    step.classList.toggle("current",active);
    const statusIcon=$(".material-icons-round",step);
    if(statusIcon)statusIcon.textContent=done?"check_circle":active?"radar":"radio_button_unchecked";
    if(done&&!wasDone){
      step.classList.add("just-completed");
      setTimeout(()=>step.classList.remove("just-completed"),520);
    }else if(!done){
      step.classList.remove("just-completed");
    }
    if(active&&!wasActive){
      step.classList.add("just-activated");
      setTimeout(()=>step.classList.remove("just-activated"),520);
    }else if(!active){
      step.classList.remove("just-activated");
    }
    const percent=$(".percent",step);
    if(percent)percent.textContent=done?"100%":active?`${Math.floor((scaled-current)*100)}%`:"";
    step.setAttribute("aria-label",`${step.querySelector("span:not(.material-icons-round)")?.textContent||""}${done?"，已完成":active?"，处理中":""}`);
  });
  const progress=$(".processing progress");
  let progressWrap=progress?.closest(".processing-progress-wrap");
  if(progress&&!progressWrap){
    progressWrap=document.createElement("div");
    progressWrap.className="processing-progress-wrap";
    progress.before(progressWrap);
    progressWrap.append(progress);
    const check=document.createElement("span");
    check.className="processing-progress-check";
    check.setAttribute("aria-hidden","true");
    check.innerHTML=icon("check");
    progressWrap.append(check);
  }
  if(progress)progress.value=state.processing;
  progressWrap?.classList.toggle("complete",complete);
  const total=$("[data-processing-total]");
  if(total)total.textContent=`${Math.round(state.processing*100)}%`;
  updateProcessingCopy(current,steps,complete);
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
      haptic([12,40,18]);
      setTimeout(()=>go("editor"),motionReduced()?120:780);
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
    haptic(8);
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
  const clearEntrance=event=>{
    if(event.target!==sheet) return;
    sheet.style.animation="none";
    sheet.removeEventListener("animationend",clearEntrance);
  };
  sheet.addEventListener("animationend",clearEntrance);
  const setY=y=>{
    cancelMotion(sheet);
    sheet.style.transition="none";
    sheet.style.transform=`translateY(${y}px)`;
  };
  sheet.addEventListener("pointerdown", e=>{
    if(e.button!==0) return;
    if(e.target.closest("button, a, input, textarea, [data-action], [data-go]")) return;
    const startOffset=currentTranslateY(sheet);
    sheet.style.animation="none";
    sheet.style.transform=`translateY(${startOffset}px)`;
    cancelMotion(sheet);
    drag={
      pointerId:e.pointerId,
      startY:e.clientY,
      startOffset,
      y:startOffset,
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
    const raw=drag.startOffset+dy;
    if(raw<0) drag.y=-rubberBand(-raw, sheet.clientHeight);
    else if(raw>sheet.clientHeight) drag.y=sheet.clientHeight+rubberBand(raw-sheet.clientHeight, sheet.clientHeight);
    else drag.y=raw;
    setY(drag.y);
    drag.history.push({t:performance.now(), y:e.clientY});
    if(drag.history.length>5) drag.history.shift();
  });
  const endDrag=e=>{
    if(!drag||drag.pointerId!==e.pointerId) return;
    try{ sheet.releasePointerCapture(e.pointerId); }catch{}
    if(!drag.moved){
      springTranslateY(sheet,0,{from:drag.startOffset,response:0.3,damping:1});
      drag=null;
      return;
    }
    let vy=0;
    const hist=drag.history;
    if(hist.length>=2){
      const a=hist[0], b=hist[hist.length-1], dt=Math.max(16, b.t-a.t);
      vy=(b.y-a.y)/(dt/1000);
    }
    const projected=drag.y+projectVelocity(vy);
    const shouldClose=e.type!=="pointercancel"&&(projected>sheet.clientHeight*0.28 || vy>900);
    const from=drag.y;
    if(shouldClose){
      haptic(12);
      springTranslateY(sheet, sheet.clientHeight+40, {
        from,
        velocity:Math.max(0,vy),
        response:0.3,
        damping:0.82,
        onComplete:()=>closeModal()
      });
    }else{
      springTranslateY(sheet, 0, {from,velocity:vy,response:0.34,damping:0.9});
    }
    drag=null;
  };
  sheet.addEventListener("pointerup", endDrag);
  sheet.addEventListener("pointercancel", endDrag);
}
