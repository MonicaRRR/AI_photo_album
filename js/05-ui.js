/* 05-ui — shared UI primitives, theme, toast, modal, share */
function topbar(title, backTo=null, menu=""){
  return `<header class="topbar"><button class="icon-btn" type="button" aria-label="返回" data-${backTo ? `go="${backTo}"` : "back"}>${icon("arrow_back")}</button><h1>${title}</h1>${menu || "<span></span>"}</header>`;
}
function btn(text, action, cls="primary", extra=""){ return `<button type="button" class="btn ${cls}" data-action="${action}" ${extra}>${text}</button>`; }
function pill(text, active, kind, value){ return `<button type="button" class="pill ${active?"active":""}" aria-pressed="${active}" data-action="${kind}" data-value="${value??text}">${text}</button>`; }
function card(body, cls=""){ return `<section class="card ${cls}">${body}</section>`; }
function emptyState(glyph,title,description,action=""){
  return `<div class="empty-state"><span class="empty-state-icon">${icon(glyph)}</span><b>${escapeHtml(title)}</b><p class="small muted">${escapeHtml(description)}</p>${action}</div>`;
}
function cover(id, cls="", content=""){ return `<div class="cover ${cls}" data-media-id="${id}"><img src="${image(id)}" alt="旅行素材" width="900" height="700" loading="lazy">${content}</div>`; }
function mediaSearchResults(query=""){
  const term=String(query).trim().toLowerCase();
  const matches=media.filter(item=>{
    const type=item.video?"视频":"照片";
    const day=item.day==="Today"?"今天":"昨天";
    return `${item.category} ${type} ${day}`.toLowerCase().includes(term);
  });
  if(!matches.length) return `<div class="search-empty"><b>没有找到相关素材</b><span class="small muted">试试“旅行”“视频”或“昨天”</span></div>`;
  return matches.map(item=>{
    const type=item.video?"视频":"照片";
    const day=item.day==="Today"?"今天":"昨天";
    return `<div class="list-item search-result" data-action="open-media" data-id="${item.id}"><img src="${image(item.id)}" alt=""><span><b>${escapeHtml(item.category)}</b><small class="muted">${day} · ${type}${item.duration?` · ${escapeHtml(item.duration)}`:""}</small></span>${icon("chevron_right")}</div>`;
  }).join("");
}
function reviewDays(){ return `${state.reviewRange.match(/\d+/)?.[0]||7}天`; }
function reportError(msg){
  const text=typeof msg==="string"?msg:String(msg?.message||msg||"发生错误");
  console.error(text, msg);
  toast(text);
}
function applyTheme(){
  const theme=["light","dark","system"].includes(state.theme)?state.theme:"system";
  document.documentElement.dataset.theme=theme;
  const meta=$('meta[name="theme-color"]');
  let color="#f2f2f7";
  if(theme==="dark") color="#000000";
  else if(theme==="system"&&window.matchMedia?.("(prefers-color-scheme: dark)").matches) color="#000000";
  else if(theme==="light") color="#f2f2f7";
  if(meta) meta.content=color;
}
function applyThemeTransition(onApplied){
  const apply=()=>{applyTheme();onApplied?.()};
  if(!document.startViewTransition||motionReduced()){
    apply();
    return;
  }
  document.startViewTransition(apply);
}
function toast(message, actionBtn=null){
  const el=$("#toast");
  if(!el) return;
  if(actionBtn?.action&&actionBtn?.label){
    el.innerHTML=`<span>${escapeHtml(message)}</span><button type="button" class="toast-action" data-action="${escapeHtml(actionBtn.action)}">${escapeHtml(actionBtn.label)}</button>`;
    el.classList.add("has-action");
  }else{
    el.textContent=message;
    el.classList.remove("has-action");
  }
  el.classList.add("show");
  clearTimeout(toast.t);
  toast.t=setTimeout(()=>{
    el.classList.remove("show","has-action");
    el.textContent="";
  }, actionBtn?3200:1800);
}
let modalTrigger=null;
let modalHistoryPushed=false;
let closingModalFromPop=false;
function modal(html, {dialog=false}={}){
  modalTrigger=document.activeElement;
  const wasClosed=!$("#modal-root").children.length;
  $("#modal-root").innerHTML=`<div class="modal-backdrop" data-action="close-modal"><div class="modal${dialog?" dialog":""}" role="dialog" aria-modal="true" data-modal>${html}</div></div>`;
  const dialogEl=$("#modal-root .modal"),heading=$("h2",dialogEl);
  if(heading){heading.id="modal-title";dialogEl.setAttribute("aria-labelledby","modal-title")}
  enhanceInteractive($("#modal-root"));
  enhanceMedia($("#modal-root"));
  if(wasClosed){
    history.pushState({momentsModal:true},"");
    modalHistoryPushed=true;
  }
  if(!dialog) bindSheetDrag();
  requestAnimationFrame(()=>$("#modal-root .modal input, #modal-root .modal button, #modal-root .modal [data-go], #modal-root .modal [data-action]")?.focus({preventScroll:true}));
}
function closeModal({fromRoute=false}={}){
  const wasOpen=$("#modal-root").children.length>0;
  const modalEl=$("#modal-root .modal");
  if(modalEl) cancelMotion(modalEl);
  $("#modal-root").innerHTML="";
  if(wasOpen&&modalTrigger?.isConnected)modalTrigger.focus({preventScroll:true});
  modalTrigger=null;
  if(!wasOpen) return;
  if(fromRoute){
    modalHistoryPushed=false;
    if(history.state?.momentsModal) history.replaceState(null,"");
    return;
  }
  if(modalHistoryPushed&&!closingModalFromPop){
    modalHistoryPushed=false;
    if(history.state?.momentsModal) history.back();
  }else{
    modalHistoryPushed=false;
  }
}
function share(){
  const data={title:"AI 高光作品",text:"我的 AI 高光作品：周末旅行 Vlog"};
  if(navigator.share){
    navigator.share(data).catch(()=>toast("分享已取消"));
  }else if(navigator.clipboard?.writeText){
    navigator.clipboard.writeText(data.text).then(()=>toast("分享文案已复制")).catch(()=>toast("无法复制分享文案"));
  }else toast("当前环境不支持分享");
}
function mediaGrid(items, picker=false){
  return `<div class="${picker?"picker-grid":"grid"}">${items.map(m=>cover(m.id,"",`
    <button class="icon-btn" style="position:absolute;inset:0;width:100%;height:100%;border-radius:0" aria-label="选择素材" data-action="${picker?"toggle-media":"open-media"}" data-id="${m.id}"></button>
    ${state.selected.includes(m.id)?`<span class="select-num">${state.selected.indexOf(m.id)+1}</span>`:""}
    ${m.video?`<span class="duration">${m.duration}</span>`:""}`)).join("")}</div>`;
}
function editorBar(current){
  const tools=[["auto_awesome","特效","aiChat"],["movie","剪辑","editor"],["arrow_forward","下一步","result","next"],["text_fields","文字","captions"],["music_note","音频","music"]];
  const currentRaw=tools.findIndex(([, ,route])=>route===current);
  const currentIndex=currentRaw<0?1:currentRaw;
  const previousRaw=tools.findIndex(([, ,route])=>route===previousRoute);
  const previousIndex=previousRaw<0?currentIndex:previousRaw;
  return `<nav class="editor-bar" aria-label="编辑工具" style="--nav-index:${currentIndex};--nav-from:${previousIndex}">
    <span class="editor-bar-indicator" aria-hidden="true"></span>
    ${tools.map(([i,l,r,kind])=>{
      const isNext=kind==="next";
      const active=!isNext&&r===current;
      const attrs=isNext?`data-action="editor-next"`:`data-go="${r}"`;
      return `<button class="tool ${active?"active":""} ${isNext?"next":""}" ${attrs} ${active?'aria-current="page"':""}><span>${icon(i)}</span>${l}</button>`;
    }).join("")}
  </nav>`;
}
function editorShell({
  backTo="editor",
  tool="editor",
  previewId=1,
  previewExtra="",
  panel="",
  footer="",
  below="",
  showBar=true
}={}){
  return `<div class="screen editor-screen">${topbar("AI 视频剪辑",backTo)}
    <div class="scroll grow">${cover(previewId,"preview editor-preview",previewExtra)}
      <div class="content editor-workspace">${panel}${footer}</div>
    </div>
    ${below}
    ${showBar?editorBar(tool):""}
  </div>`;
}
function bottomNav(current="studio"){
  const positions={studio:0,picker:1,profile:2};
  const currentIndex=positions[current]??0;
  const previousIndex=positions[previousRoute]??currentIndex;
  return `<nav class="bottom-nav" aria-label="主导航" style="--nav-index:${currentIndex};--nav-from:${previousIndex}">
    <span class="bottom-nav-indicator" aria-hidden="true"></span>
    <button data-go="studio" class="${current==="studio"?"active":""}" ${current==="studio"?'aria-current="page"':""}>${icon("home")}首页</button>
    <button data-go="picker" class="create"><span>${icon("add")}</span>创作</button>
    <button data-go="profile" class="${current==="profile"?"active":""}" ${current==="profile"?'aria-current="page"':""}>${icon("person")}我的</button>
  </nav>`;
}
function worksList(){
  return `${card(`<div class="task" data-go="processing"><img src="${image(7)}" alt="" width="70" height="70"><div><b>Cyberpunk City Travel</b><div class="tiny" style="color:var(--blue)">AI 效果生成中... ${state.taskProgress}%</div><progress value="${state.taskProgress}" max="100" aria-label="Cyberpunk City Travel 处理进度"></progress></div><b style="color:var(--blue)">${state.taskProgress}%</b></div>`)}
    ${card(`<div class="task" data-go="result"><img src="${image(2)}" alt="" width="70" height="70"><div><b>Morning Mountain</b><div class="tiny muted">已完成 · 2 小时前</div></div><button class="icon-btn" aria-label="分享 Morning Mountain" data-action="share">${icon("share")}</button></div>`)}
    ${card(`<div class="task" data-action="retry-task">${icon("error_outline")}<div><b>人像精修</b><div class="tiny" style="color:var(--danger)">渲染失败。点击重试。</div></div>${icon("refresh")}</div>`)}
    ${card(`<div class="task" data-go="result"><img src="${image(1)}" alt="" width="70" height="70"><div><b>滑板高光</b><div class="tiny muted">已完成 · 昨天</div></div><button class="icon-btn" aria-label="分享滑板高光" data-action="share">${icon("share")}</button></div>`)}`;
}
function assistant(){
  const side=state.assistantSide==="left"?"left":"right";
  return `<aside class="assistant side-${side}" data-assistant>
    <button class="mini-orb assistant-handle" type="button" aria-label="${state.assistantExpanded?"收起":"打开"} AI 高光助手" aria-expanded="${state.assistantExpanded}" data-action="assistant-toggle">${icon("auto_awesome")}</button>
    ${state.assistantExpanded?`<div class="assistant-card"><div class="row gap"><div class="mini-orb">${icon("auto_awesome")}</div><b class="grow">我是你的 AI 高光助手</b><button class="icon-btn" type="button" aria-label="关闭 AI 高光助手" data-action="assistant-toggle">${icon("close")}</button></div><p class="small muted">我可以在你空闲的时候，帮你从相册里整理精彩瞬间，自动生成 Vlog、旅行回忆和高光动态照片。</p><div class="actions">${btn("了解一下","learn-assistant","primary full")}${btn("以后再说","assistant-toggle","outline full")}</div></div>`:""}
  </aside>`;
}
