/* 08-app — render, events, actions, bootstrap */
function render(){
  try{
    cleanup(); cleanup=()=>{};
    const name=route(), page=pages[name]||pages.home;
    const routeChanged=name!==renderedRoute;
    $("#app").innerHTML=page();
    applySharedTransitionTarget();
    enhanceInteractive();
    enhanceMedia($("#app"));
    bindScrollEdges($("#app"));
    paintRanges($("#app"));
    $("#app").classList.remove("route-enter","route-forward","route-back");
    if(routeChanged){
      if(!routeViewTransitionActive)requestAnimationFrame(()=>{
        $("#app").classList.add("route-enter",routeMotionDirection==="back"?"route-back":"route-forward");
        routeMotionDirection="forward";
      });
      else routeMotionDirection="forward";
      requestAnimationFrame(()=>{
        const heading=$("#app .topbar h1, #app .title, #app .account-name, #app .homebar b");
        if(heading){heading.tabIndex=-1;heading.focus({preventScroll:true})}
      });
    }
    renderedRoute=name;
    if(routeChanged && $("#modal-root").children.length) closeModal({fromRoute:true});
    if(name==="processing"&&state.processing>0&&state.processing<1) runProcessing();
    if(name==="home") bindAssistantDrag();
    applyTheme();
    window.scrollTo(0,0);
  }catch(error){
    reportError(error);
    $("#app").innerHTML=`<div class="screen content center" style="padding-top:80px"><h1 class="title">出错了</h1><p class="small muted">页面渲染失败，可重置演示后重试。</p><div style="margin-top:24px">${btn("重置演示","reset-demo","primary")}</div></div>`;
  }
}

let activePress=null;
const cancelledPresses=new WeakSet();
function pressTarget(node){ return node.closest("button:not(:disabled), [data-go], [data-action]"); }
function selectTimelineClip(clip){
  const timeline=clip?.closest("[role='listbox']");
  if(!timeline) return;
  $$("[role='option']",timeline).forEach(option=>{
    const selected=option===clip;
    option.setAttribute("aria-selected",String(selected));
    option.tabIndex=selected?0:-1;
  });
}
document.addEventListener("focusin",e=>{
  const clip=e.target.closest?.("[data-clip][role='option']");
  if(clip) selectTimelineClip(clip);
});
document.addEventListener("pointerdown",e=>{
  if(e.button!==0)return;
  const timelineClip=e.target.closest?.("[data-clip][role='option']");
  if(timelineClip) selectTimelineClip(timelineClip);
  if(e.target.closest(".assistant-handle")) return;
  if(e.target.closest(".modal:not(.dialog)")) return;
  const target=pressTarget(e.target);
  if(!target)return;
  activePress={target,pointerId:e.pointerId,rect:target.getBoundingClientRect(),inside:true};
  target.classList.add("is-pressed");
  target.setPointerCapture?.(e.pointerId);
});
document.addEventListener("pointermove",e=>{
  if(!activePress||activePress.pointerId!==e.pointerId)return;
  const {rect,target}=activePress;
  const inside=e.clientX>=rect.left-10&&e.clientX<=rect.right+10&&e.clientY>=rect.top-10&&e.clientY<=rect.bottom+10;
  activePress.inside=inside;
  target.classList.toggle("is-pressed",inside);
});
function finishPress(e,cancel=false){
  if(!activePress||activePress.pointerId!==e.pointerId)return;
  const {target,inside}=activePress;
  target.classList.remove("is-pressed");
  if(cancel||!inside)cancelledPresses.add(target);
  activePress=null;
}
document.addEventListener("pointerup",e=>finishPress(e));
document.addEventListener("pointercancel",e=>finishPress(e,true));

function animateSaved(target,onComplete){
  if(!target||target.disabled)return;
  state.savedToAlbum=true;
  save();
  haptic([10,35,14]);
  target.disabled=true;
  target.classList.add("is-saving");
  target.setAttribute("aria-label","已保存到相册");
  target.innerHTML=icon("check");
  const reduced=window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;
  setTimeout(onComplete,reduced?80:620);
}

function runAction(a, target, v, id){
  const actions={
    "assistant-toggle":()=>{
      const card=target.closest("[data-assistant]")?.querySelector(".assistant-card")||$(".assistant-card");
      if(state.assistantExpanded&&card){
        card.classList.add("is-closing");
        setTimeout(()=>update({assistantExpanded:false}),motionReduced()?20:260);
      }else update({assistantExpanded:true});
    },
    "learn-assistant":()=>{update({assistantExpanded:false,onboardingStep:0},false);go("onboarding")},
    "home-search":()=>{
      modal(`<h2>搜索相册</h2><label class="search-field" for="home-search-input">${icon("search")}<input id="home-search-input" type="search" aria-label="搜索相册素材" placeholder="搜索旅行、视频或日期" autocomplete="off"></label><div id="home-search-results" class="search-results" role="region" aria-live="polite">${mediaSearchResults()}</div>`);
      $("#home-search-input")?.focus({preventScroll:true});
    },
    "home-menu":()=>modal(`<h2>更多操作</h2><div class="list-item" data-go="picker">${icon("add_photo_alternate")}<span>选择素材</span></div><div class="list-item" data-go="preferences">${icon("tune")}<span>创作偏好</span></div>`),
    "start-create":()=>state.permissionGranted?go(state.preferenceDone?"picker":"preferences"):modal(`<h2>让 AI 帮你发现精彩时刻</h2><p class="muted">允许访问你选择的照片和视频，用于识别高光片段并生成作品。</p>${btn("选择照片并继续","grant-permission","primary full")}`),
    "grant-permission":()=>{update({permissionGranted:true},false);closeModal();go(state.preferenceDone?"picker":"preferences")},
    "view-materials":()=>go("picker"),
    "open-media":()=>{
      if(!state.selected.includes(id))state.selected.push(id);
      prepareSharedMediaTransition(target,id);
      save();
      go("picker");
    },
    "toggle-media":()=>{state.selected.includes(id)?state.selected.splice(state.selected.indexOf(id),1):state.selected.push(id);save();render()},
    "media-filter":()=>update({mediaFilter:v}),
    "live-filter":()=>update({liveFilter:v}),
    "picker-next":()=>state.selected.length&&go("settings"),
    "picker-menu":()=>modal(`<h2>更多操作</h2><div class="list-item" data-go="settings">${icon("tune")}<span>创作设置</span></div><div class="list-item" data-go="preferences">${icon("person")}<span>创作偏好</span></div>`),
    "cloud":()=>update({cloudAssist:v==="true"}),
    "setting-toast":()=>toast(v),
    "toggle-pref":()=>{const [key,item]=v.split("|");const arr=state[key]||=[];arr.includes(item)?arr.splice(arr.indexOf(item),1):arr.push(item);save();render()},
    "clear-cache":()=>{
      state.undoSnapshot=structuredClone({
        cacheSize:state.cacheSize,
        selected:state.selected,
        captions:state.captions,
        chatMessages:state.chatMessages,
        timelineOrder:state.timelineOrder
      });
      update({cacheSize:"0 MB"},false);
      toast("缓存已清理",{action:"undo-cache",label:"撤销"});
      render();
    },
    "undo-cache":()=>{
      if(!state.undoSnapshot){toast("没有可撤销的清理");return}
      Object.assign(state, structuredClone(state.undoSnapshot));
      state.undoSnapshot=null;
      save();
      toast("已撤销清理");
      render();
    },
    "reset-demo":()=>{
      cleanup();
      state=normalizeState({});
      previousRoute="home";
      renderedRoute=null;
      save();
      applyTheme();
      go("home");
      toast("演示已重置");
    },
    "open-theme":()=>{
      const themes=[["system","跟随系统","devices"],["light","浅色","light_mode"],["dark","深色","dark_mode"]];
      modal(`<h2>外观</h2>${themes.map(([value,label,glyph])=>`<div class="list-item" data-action="theme" data-value="${value}">${icon(glyph)}<span>${label}</span>${state.theme===value?icon("check"):""}</div>`).join("")}`);
    },
    "theme":()=>{update({theme:v},false);haptic(8);closeModal();applyThemeTransition(()=>render())},
    "begin-processing":()=>{state.videoLengthPref=Number($("#length-range")?.value||state.videoLengthPref);startProcessing()},
    "background-task":()=>{save();go("profile")},
    "cancel-processing":()=>modal(`<h2>取消当前任务？</h2><p class="muted">已完成的分析进度将不会保留。取消后将返回相册。</p><div class="actions">${btn("继续生成","close-modal","outline")}${btn("确认取消","confirm-cancel","primary")}</div>`,{dialog:true}),
    "confirm-cancel":()=>{state.processing=0;state.processingStartedAt=null;save();closeModal();go("home")},
    "toggle-play":()=>{
      const i=target.querySelector(".material-icons-round")||target;
      const playing=!i.textContent.includes("pause");
      target.dataset.playIcon||=i.textContent;
      i.textContent=playing?"pause":target.dataset.playIcon;
      target.classList.toggle("is-playing",playing);
      $(".wave")?.classList.toggle("is-playing",playing);
      target.setAttribute("aria-label",playing?"暂停":"播放");
      target.setAttribute("aria-pressed",String(playing));
    },
    "version":()=>update({editorVersion:Number(v)}),
    "editor-next":()=>go("result"),
    "music-sheet":()=>modal(`<h2>选择音乐</h2>${["午夜都市节奏","风经过山谷","夏日公路","温柔时光"].map(x=>`<div class="list-item" data-action="choose-music" data-value="${x}">${icon("music_note")}<span><b>${x}</b><br><small class="muted">AI 推荐 · 02:38</small></span>${x===state.chosenMusic?icon("radio_button_checked"):icon("radio_button_unchecked")}</div>`).join("")}`),
    "choose-music":()=>{state.chosenMusic=v;save();closeModal();render()},
    "rebeat":()=>toast("已根据新节拍重新卡点"),
    "caption-tool":()=>toast(`${target.textContent}已应用`),
    "edit-caption":()=>{
      const i=Number(target.dataset.index),old=state.captions[i]?.text??"";
      target.textContent="";
      const textarea=document.createElement("textarea");
      textarea.value=old;
      const saveButton=document.createElement("button");
      saveButton.type="button";
      saveButton.className="btn primary";
      saveButton.style.marginTop="5px";
      saveButton.textContent="保存";
      target.append(textarea,saveButton);
      textarea.focus();
      saveButton.onclick=ev=>{
        ev.stopPropagation();
        const next=textarea.value;
        if(next!==old){
          pushCaptionUndo({index:i,before:old,after:next});
          state.captions[i].text=next;
          save();
        }
        render();
      };
    },
    "caption-undo":()=>{
      const change=popCaptionUndo();
      if(!change){toast("没有可撤销的修改");return}
      state.captions[change.index].text=change.before;
      save();render();toast("已撤销字幕修改");
    },
    "caption-redo":()=>{
      const change=popCaptionRedo();
      if(!change){toast("没有可重做的修改");return}
      state.captions[change.index].text=change.after;
      save();render();toast("已重做字幕修改");
    },
    "save-result":()=>animateSaved(target,()=>go("export")),
    "continue-edit":()=>go("editor"),
    "regenerate":()=>{state.savedToAlbum=false;save();startProcessing()},
    "export-menu":()=>modal(`<h2>更多操作</h2><div class="list-item" data-go="profile">${icon("video_library")}<span>查看作品</span></div><div class="list-item" data-go="editor">${icon("edit")}<span>继续编辑</span></div>`),
    "download-demo":()=>{
      const blob=new Blob(["AI Moments Studio 演示文件"],{type:"text/plain"}),url=URL.createObjectURL(blob),a=document.createElement("a");
      a.href=url;a.download=`周末旅行高光_${state.videoLengthPref}s-demo.txt`;a.click();URL.revokeObjectURL(url);
      animateSaved(target,()=>{toast("已保存到相册");render()});
    },
    "done-export":()=>go("studio"),
    "choose-version":()=>{state.editorVersion=Number(v);save();go("editor")},
    "preference":()=>update({[target.dataset.key]:v}),
    "save-preferences":()=>{state.videoLengthPref=Number($("#preference-length")?.value||state.videoLengthPref);state.preferenceDone=true;save();go(state.permissionGranted?(previousRoute==="profile"||state.lastRoute==="profile"?"profile":"picker"):"home")},
    "onboard-back":()=>state.onboardingStep?update({onboardingStep:state.onboardingStep-1}):go("home"),
    "skip-onboard":()=>{update({onboardingStep:5,highlightAssistantEnabled:true,showNextDayReminder:true},false);go("studio")},
    "onboard-next":()=>state.onboardingStep<5?update({onboardingStep:state.onboardingStep+1}):(update({highlightAssistantEnabled:true,showNextDayReminder:true},false),go("studio")),
    "direction":()=>{const arr=state.creationDirections;arr.includes(v)?arr.splice(arr.indexOf(v),1):arr.push(v);save();render()},
    "toggle-key":()=>update({[target.dataset.key]:!state[target.dataset.key]}),
    "review-range":()=>update({reviewRange:v}),
    "case-category":()=>update({caseCategory:v}),
    "case-preview":()=>modal(`<h2>预览播放中…</h2>${cover(23,"",`<button class="play is-playing" aria-label="暂停" aria-pressed="true" data-action="toggle-play">${icon("pause")}</button>`)}<progress value=".7" max="1" aria-label="案例播放进度"></progress>`),
    "cover-frame":()=>update({coverFrame:Number(v)}),
    "cover-speed":()=>{update({coverSpeed:v},false);toast(`播放速度已设为 ${v}`);render()},
    "share":share,
    "save-cover":()=>{toast("封面设置已保存");setTimeout(()=>go("liveDetail"),500)},
    "task-tab":()=>update({taskTab:v}),
    "retry-task":()=>{state.taskProgress=67;startProcessing()},
    "close-modal":closeModal
  };
  actions[a]?.();
}

document.addEventListener("click", e=>{
  const target=e.target.closest("[data-go],[data-back],[data-action]");
  if(!target)return;
  if(cancelledPresses.has(target)){cancelledPresses.delete(target);e.preventDefault();return;}
  if(target.classList.contains("modal-backdrop")&&e.target.closest("[data-modal]"))return;
  try{
    if(target.dataset.go){ go(target.dataset.go); return; }
    if("back" in target.dataset){ back(); return; }
    const a=target.dataset.action, v=target.dataset.value, id=Number(target.dataset.id);
    runAction(a, target, v, id);
  }catch(error){
    reportError(error);
  }
});

document.addEventListener("keydown",e=>{
  if(e.key==="Escape"&&$("#modal-root").children.length){closeModal();return;}
  if(e.key==="Tab"){
    const dialog=$("#modal-root .modal");
    if(dialog){
      const focusable=$$("button:not(:disabled), [href], input:not(:disabled), textarea:not(:disabled), [tabindex]:not([tabindex='-1'])",dialog);
      if(focusable.length){
        const first=focusable[0],last=focusable[focusable.length-1];
        if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus()}
        else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus()}
      }
    }
  }
  if((e.key==="Enter"||e.key===" ")&&e.target.matches('[role="button"]:not(button)')){
    e.preventDefault();
    e.target.click();
  }
  const clip=e.target.closest?.("[data-clip][role='option']");
  if(clip && ["ArrowLeft","ArrowRight","Home","End"].includes(e.key)){
    e.preventDefault();
    const order=[...state.timelineOrder];
    const fromId=Number(clip.dataset.clip);
    const index=order.indexOf(fromId);
    if(index<0) return;
    let toId=fromId;
    if(e.key==="ArrowLeft"&&index>0) toId=order[index-1];
    if(e.key==="ArrowRight"&&index<order.length-1) toId=order[index+1];
    if(e.key==="Home") toId=order[0];
    if(e.key==="End") toId=order[order.length-1];
    if(toId===fromId) return;
    if(reorderTimeline(fromId, toId)){
      render();
      const next=$(`.clip[data-clip="${fromId}"]`);
      if(next){next.classList.add("just-dropped");selectTimelineClip(next);next.focus({preventScroll:true})}
    }
  }
});

document.addEventListener("submit",e=>{
  if(e.target.dataset.action!=="chat-send")return;
  e.preventDefault();const input=$("#chat-prompt"), text=input.value.trim();if(!text)return;
  state.chatMessages.push({me:true,text},{me:false,text:`好的，我会按照「${text}」调整这支视频的剪辑。`});
  save();render();
});
function updateWaveMixLevel(value){
  const scale=.25+clamp(Number(value)||0,0,100)*.0075;
  $(".wave")?.style.setProperty("--mix-scale",scale.toFixed(3));
}
document.addEventListener("input",e=>{
  if(e.target.type==="range") paintRange(e.target);
  if(e.target.id==="home-search-input"){
    const results=$("#home-search-results");
    if(results){
      results.innerHTML=mediaSearchResults(e.target.value);
      enhanceInteractive(results);
      enhanceMedia(results);
    }
  }
  if(e.target.id==="length-range")$("#length-label").textContent=`${e.target.value}秒`;
  if(e.target.id==="preference-length"){
    state.videoLengthPref=Number(e.target.value);
    const label=$("#preference-length-label");
    if(label) label.textContent=`${e.target.value}秒`;
    saveSoon();
  }
  if(e.target.id==="original-volume"){
    state.originalVolume=Number(e.target.value);
    updateWaveMixLevel(e.target.value);
    const label=$("#original-volume-label");
    if(label) label.textContent=`${e.target.value}%`;
    saveSoon();
  }
  if(e.target.id==="music-volume"){
    state.musicVolume=Number(e.target.value);
    updateWaveMixLevel(e.target.value);
    const label=$("#music-volume-label");
    if(label) label.textContent=`${e.target.value}%`;
    saveSoon();
  }
  if(e.target.id==="reminder-time"){state.reminderTime=e.target.value;saveSoon()}
});
let dragged;
document.addEventListener("dragstart",e=>{
  const c=e.target.closest("[data-clip]");
  if(c){
    dragged=Number(c.dataset.clip);
    selectTimelineClip(c);
    c.classList.add("dragging");
    c.closest(".timeline")?.classList.add("is-reordering");
  }
});
document.addEventListener("dragover",e=>{
  const c=e.target.closest("[data-clip]");
  if(!c)return;
  e.preventDefault();
  $$(".clip.drop-target",c.closest(".timeline")).forEach(clip=>clip.classList.remove("drop-target"));
  if(Number(c.dataset.clip)!==dragged)c.classList.add("drop-target");
});
document.addEventListener("drop",e=>{
  const c=e.target.closest("[data-clip]");
  if(!c||!dragged)return;
  e.preventDefault();
  const to=Number(c.dataset.clip);
  const movedId=dragged;
  if(to!==movedId) reorderTimeline(movedId, to);
  dragged=null;
  render();
  const next=$("#app .clip[data-clip='"+movedId+"']");
  if(next){next.classList.add("just-dropped");selectTimelineClip(next);next.focus({preventScroll:true})}
});
document.addEventListener("dragend",()=>{
  $(".clip.dragging")?.classList.remove("dragging");
  $(".timeline.is-reordering")?.classList.remove("is-reordering");
  $$(".clip.drop-target").forEach(clip=>clip.classList.remove("drop-target"));
  dragged=null;
});

window.addEventListener("hashchange",render);
window.addEventListener("popstate",()=>{
  if($("#modal-root").children.length){
    closingModalFromPop=true;
    closeModal();
    closingModalFromPop=false;
  }
});
document.addEventListener("visibilitychange",()=>{ if(document.visibilityState==="hidden") save(); });
window.addEventListener("beforeunload",()=>save());
window.onerror=function(message){ reportError(message); };
window.addEventListener("unhandledrejection",e=>{ reportError(e.reason||"未处理的 Promise 错误"); });

function bootstrap(){
  applyTheme();
  try{
    window.matchMedia("(prefers-color-scheme: dark)").addEventListener("change",()=>{
      if(state.theme==="system") applyTheme();
    });
  }catch{}
  const shouldResume=state.processing>0&&state.processing<1&&(route()==="processing"||state.lastRoute==="processing");
  if(shouldResume&&route()!=="processing"){
    go("processing");
  }else{
    render();
  }
  if((location.protocol==="http:"||location.protocol==="https:")&&"serviceWorker" in navigator){
    navigator.serviceWorker.register("./sw.js").catch(()=>{});
  }
}
bootstrap();
