const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const icon = name => `<span class="material-icons-round">${name}</span>`;
const image = n => `https://picsum.photos/seed/ai-moments-${n}/900/700`;
const media = [
  {id:1,day:"Today",video:true,duration:"0:15",category:"夏日旅行"},
  {id:2,day:"Today",category:"夏日旅行"},{id:3,day:"Today",video:true,duration:"1:04",category:"婚礼幸福"},
  {id:4,day:"Today",category:"夏日旅行"},{id:5,day:"Today",category:"极限运动"},
  {id:6,day:"Today",video:true,duration:"0:30",category:"极限运动"},
  {id:7,day:"Yesterday",category:"婚礼幸福"},{id:8,day:"Yesterday",category:"婚礼幸福"},
  {id:9,day:"Yesterday",video:true,duration:"0:38",category:"夏日旅行"}
];
const defaults = {
  selected:[], permissionGranted:true, preferenceDone:true, processing:0, mediaFilter:"全部素材",
  liveFilter:"全部 (42)", editorVersion:3, taskProgress:100, chosenMusic:"午夜都市节奏",
  assistantExpanded:false, assistantSide:"right", assistantY:0.52, onboardingStep:0, highlightAssistantEnabled:true, showNextDayReminder:true,
  loggedIn:true, userName:"Monica Xuan", userEmail:"monicax@petalmail.com", userInitials:"MX",
  cloudAssist:true, autoAtNight:true, onlyWhenCharging:true, reviewRange:"最近 7 天", reminderTime:"20:00",
  notifyPrefs:["横幅","震动"], widgetPrefs:["最近灵感","今日高光"], cacheSize:"1.2 GB",
  videoLengthPref:8, rhythmPref:"叙事感", stylePref:"电影感", moodPref:"舒缓",
  creationDirections:["旅行 Vlog","日常回忆"], timelineOrder:[1,2,3,4],
  captions:[
    {time:"00:00",text:"欢迎来到我的山野旅行，今天我们将深入探索这片宁静的森林。"},
    {time:"00:12",text:"当金色阳光穿过树梢，我们遇见了旅途中最动人的风景。"},
    {time:"00:24",text:"记录每一个真实瞬间，让回忆在画面里继续流动。"}
  ]
};
let state;
try { state = {...defaults, ...JSON.parse(localStorage.getItem("moments-state") || "{}")}; }
catch { state = structuredClone(defaults); }
state.loggedIn = true;
state.userName = "Monica Xuan";
state.userEmail = "monicax@petalmail.com";
state.userInitials = "MX";
let cleanup = () => {};
let previousRoute = "home";
let renderedRoute = null;

function save(){ localStorage.setItem("moments-state", JSON.stringify(state)); }
function update(patch, rerender=true){ Object.assign(state, patch); save(); if(rerender) render(); }
function route(){ return (location.hash.slice(1) || "home").split("?")[0]; }
function go(name){
  if(name===route()){ render(); return; }
  previousRoute=route();
  location.hash=name;
}
function back(fallback="home"){ history.length>1 ? history.back() : go(fallback); }
function topbar(title, backTo=null, menu=""){
  return `<header class="topbar"><button class="icon-btn" type="button" aria-label="返回" data-${backTo ? `go="${backTo}"` : "back"}>${icon("arrow_back")}</button><h1>${title}</h1>${menu || "<span></span>"}</header>`;
}
function btn(text, action, cls="primary", extra=""){ return `<button type="button" class="btn ${cls}" data-action="${action}" ${extra}>${text}</button>`; }
function pill(text, active, kind, value){ return `<button type="button" class="pill ${active?"active":""}" aria-pressed="${active}" data-action="${kind}" data-value="${value??text}">${text}</button>`; }
function card(body, cls=""){ return `<section class="card ${cls}">${body}</section>`; }
function cover(id, cls="", content=""){ return `<div class="cover ${cls}"><img src="${image(id)}" alt="旅行素材" loading="lazy">${content}</div>`; }
function fmt(s){ return s<60 ? `${s}秒` : `${Math.floor(s/60)}:${String(s%60).padStart(2,"0")}`; }
function clock(s){ return `${String(Math.floor(s/60)).padStart(2,"0")}:${String(s%60).padStart(2,"0")}`; }
function toast(message){ const el=$("#toast"); el.textContent=message; el.classList.add("show"); clearTimeout(toast.t); toast.t=setTimeout(()=>el.classList.remove("show"),1800); }
let modalTrigger=null;
function modal(html){
  modalTrigger=document.activeElement;
  $("#modal-root").innerHTML=`<div class="modal-backdrop" data-action="close-modal"><div class="modal" role="dialog" aria-modal="true" data-modal>${html}</div></div>`;
  enhanceInteractive($("#modal-root"));
  requestAnimationFrame(()=>$("#modal-root .modal button, #modal-root .modal [data-go], #modal-root .modal [data-action]")?.focus({preventScroll:true}));
}
function closeModal(){
  const wasOpen=$("#modal-root").children.length>0;
  $("#modal-root").innerHTML="";
  if(wasOpen&&modalTrigger?.isConnected)modalTrigger.focus({preventScroll:true});
  modalTrigger=null;
}
function share(){
  const data={title:"AI 高光作品",text:"我的 AI 高光作品：周末旅行 Vlog"};
  if(navigator.share) navigator.share(data).catch(()=>{});
  else navigator.clipboard?.writeText(data.text).then(()=>toast("分享文案已复制"));
}
function mediaGrid(items, picker=false){
  return `<div class="${picker?"picker-grid":"grid"}">${items.map(m=>cover(m.id,"",`
    <button class="icon-btn" style="position:absolute;inset:0;width:100%;height:100%;border-radius:0" aria-label="选择素材" data-action="${picker?"toggle-media":"open-media"}" data-id="${m.id}"></button>
    ${state.selected.includes(m.id)?`<span class="select-num">${state.selected.indexOf(m.id)+1}</span>`:""}
    ${m.video?`<span class="duration">${m.duration}</span>`:""}`)).join("")}</div>`;
}
function editorBar(current){
  const tools=[["auto_awesome","特效","aiChat"],["movie","剪辑","editor"],["arrow_forward","导出","export"],["text_fields","文字","captions"],["music_note","音频","music"]];
  return `<nav class="editor-bar">${tools.map(([i,l,r],n)=>`<button class="tool ${r===current?"active":""} ${n===2?"export":""}" data-go="${r}"><span>${icon(i)}</span>${l}</button>`).join("")}</nav>`;
}
function bottomNav(current="studio"){
  return `<nav class="bottom-nav">
    <button data-go="studio" class="${current==="studio"?"active":""}" ${current==="studio"?'aria-current="page"':""}>${icon("home")}首页</button>
    <button data-go="picker" class="create"><span>${icon("add")}</span>创作</button>
    <button data-go="profile" class="${current==="profile"?"active":""}" ${current==="profile"?'aria-current="page"':""}>${icon("person")}我的</button>
  </nav>`;
}
function worksList(){
  window.taskTab ||= "高光时刻";
  return `${card(`<div class="task" data-go="processing"><img src="${image(7)}"><div><b>Cyberpunk City Travel</b><div class="tiny" style="color:var(--blue)">AI 效果生成中... ${state.taskProgress}%</div><progress value="${state.taskProgress}" max="100"></progress></div><b style="color:var(--blue)">${state.taskProgress}%</b></div>`)}
    ${card(`<div class="task" data-go="result"><img src="${image(2)}"><div><b>Morning Mountain</b><div class="tiny muted">已完成 · 2 小时前</div></div><button class="icon-btn" data-action="share">${icon("share")}</button></div>`)}
    ${card(`<div class="task" data-action="retry-task">${icon("error_outline")}<div><b>人像精修</b><div class="tiny" style="color:var(--danger)">渲染失败。点击重试。</div></div>${icon("refresh")}</div>`)}
    ${card(`<div class="task" data-go="result"><img src="${image(1)}"><div><b>滑板高光</b><div class="tiny muted">已完成 · 昨天</div></div><button class="icon-btn" data-action="share">${icon("share")}</button></div>`)}`;
}
function assistant(){
  const side=state.assistantSide==="left"?"left":"right";
  return `<aside class="assistant side-${side}" data-assistant>
    <button class="mini-orb assistant-handle" type="button" aria-label="${state.assistantExpanded?"收起":"打开"} AI 高光助手" aria-expanded="${state.assistantExpanded}" data-action="assistant-toggle">${icon("auto_awesome")}</button>
    ${state.assistantExpanded?`<div class="assistant-card"><div class="row gap"><div class="mini-orb">${icon("auto_awesome")}</div><b class="grow">我是你的 AI 高光助手</b><button class="icon-btn" type="button" aria-label="关闭 AI 高光助手" data-action="assistant-toggle">${icon("close")}</button></div><p class="small muted">我可以在你空闲的时候，帮你从相册里整理精彩瞬间，自动生成 Vlog、旅行回忆和高光动态照片。</p><div class="actions">${btn("了解一下","learn-assistant","primary full")}${btn("以后再说","assistant-toggle","outline full")}</div></div>`:""}
  </aside>`;
}

const pages = {
home(){
  return `<div class="screen white"><header class="homebar">${icon("menu")}<b>相册</b><span class="demo">演示</span><button class="icon-btn">${icon("search")}</button><button class="icon-btn">${icon("more_vert")}</button></header><div class="scroll grow">
    ${state.showNextDayReminder?card(`<div class="reminder" data-go="highlights">${icon("movie")}<div class="grow"><b>AI 高光已生成</b><div class="tiny muted">你的周末旅行回忆已准备好，点击查看</div></div>${icon("arrow_forward")}</div>`,"shadow"):""}
    <section class="hero"><img src="${image(1)}" alt="旅行高光"><div class="shade"></div><div class="hero-copy"><span class="badge">✦ AI MOMENTS</span><h2>为你发现一段旅行高光</h2><div class="small">已选 ${state.selected.length} 项 · 预计 ${fmt(state.videoLengthPref)}</div><div class="actions" style="margin-top:10px">${btn("立即生成","start-create")}${btn("查看素材","view-materials","outline")}</div></div></section>
    <h3 class="content" style="padding-bottom:0">今天</h3>${mediaGrid(media.filter(x=>x.day==="Today"))}
    <h3 class="content" style="padding-bottom:0">昨天</h3>${mediaGrid(media.filter(x=>x.day==="Yesterday"))}
  </div>${assistant()}</div>`;
},
picker(){
  const shown=media.filter(m=>state.mediaFilter==="全部素材"||state.mediaFilter==="相册"||(state.mediaFilter==="视频"&&m.video)||(state.mediaFilter==="照片"&&!m.video));
  return `<div class="screen white">${topbar("AI 创作","home",`<button class="icon-btn" data-action="picker-menu">${icon("more_vert")}</button>`)}
    <div class="filters">${["全部素材","视频","照片","相册"].map(x=>pill(x,state.mediaFilter===x,"media-filter")).join("")}</div>
    <div class="scroll grow"><h3 class="content" style="padding-bottom:0">今天</h3>${mediaGrid(shown.filter(x=>x.day==="Today"),true)}<h3 class="content" style="padding-bottom:0">昨天</h3>${mediaGrid(shown.filter(x=>x.day==="Yesterday"),true)}</div>
    <div class="tray"><div class="tray-info"><b>已选择 ${state.selected.length} 项</b><div class="tiny muted">✦ 预计生成 ${fmt(state.videoLengthPref)}</div><div class="thumbs">${state.selected.map(id=>`<img src="${image(id)}" alt="">`).join("")}</div></div>${btn(state.selected.length?"下一步 →":"请先选择素材","picker-next","primary",state.selected.length?"":"disabled")}</div></div>`;
},
settings(){
  return `<div class="screen">${topbar("AI 创作设置",previousRoute||"picker")}<div class="scroll grow content">
    <p class="small" style="color:var(--blue)">智能处理</p>${card(`<div class="row gap">${icon("auto_awesome")}<div><b>素材分析</b><p class="small muted">创作前会自动分析素材以识别精彩片段，这是生成作品的必要步骤。</p></div></div><hr><div class="row between"><span>${icon("timelapse")} 视频长度偏好</span><b id="length-label" style="color:var(--blue)">${state.videoLengthPref}秒</b></div><input id="length-range" type="range" min="5" max="60" value="${state.videoLengthPref}"><div class="row between tiny muted"><span>5s</span><span>60s</span></div>`)}
    ${card(`<b>隐私授权模式</b><label class="radio"><input type="radio" name="privacy" ${state.cloudAssist?"checked":""} data-action="cloud" data-value="true">允许云端辅助（推荐，效果更佳）</label><label class="radio"><input type="radio" name="privacy" ${!state.cloudAssist?"checked":""} data-action="cloud" data-value="false">仅本地处理（保护绝对隐私）</label>`)}
    <p class="small muted">常规偏好</p>${card(`<b>通知方式</b><div class="filters" style="padding:10px 0 0">${["横幅","震动"].map(x=>pill(x,state.notifyPrefs.includes(x),"toggle-pref","notifyPrefs|"+x)).join("")}</div>`)}${card(`<b>桌面组件偏好</b><div class="filters" style="padding:10px 0 0">${["最近灵感","今日高光","处理进度"].map(x=>pill(x,state.widgetPrefs.includes(x),"toggle-pref","widgetPrefs|"+x)).join("")}</div>`)}
    <p class="small muted">存储与缓存</p>${card(`<div class="setting-row" data-action="clear-cache">${icon("delete_sweep")}<span>清理缓存</span><small class="muted">${state.cacheSize} ›</small></div>`)}
  </div><div class="sticky-action">${btn("保存并开始创作","begin-processing","primary full")}</div></div>`;
},
processing(){
  const steps=["整理素材","识别人和地点场景","筛选高光","编排故事","生成预览"];
  const scaled=Math.min(state.processing,.9999)*steps.length;
  const current=Math.floor(scaled);
  return `<div class="screen processing"><div class="orb">${icon("auto_awesome")}</div><div class="grow"></div>${card(`<h2 class="center">AI 分析中...</h2>${steps.map((s,i)=>`<div class="step ${i<current?"completed":i===current?"current":""}" data-processing-step="${i}">${icon(i<current?"check_circle":i===current?"radar":"circle")}<span>${s}</span><span class="percent">${i<current?"100%":i===current?`${Math.floor((scaled-current)*100)}%`:""}</span></div>`).join("")}<progress max="1" value="${state.processing}"></progress>`,"full")} ${btn("— 后台运行","background-task","outline full")}${btn("取消任务","cancel-processing","ghost")}</div>`;
},
editor(){
  return `<div class="screen white">${topbar("AI 视频剪辑","picker")}<div class="scroll grow">${cover(1,"preview",`<button class="play" data-action="toggle-play">${icon("play_arrow")}</button><span class="duration">${clock(Math.floor(state.videoLengthPref*.34))} / ${state.videoLengthPref}s</span>`)}
    <div class="content"><div class="row between small muted" data-go="versions"><span>AI 生成版本</span>${icon("history")}</div><div class="filters" style="padding-left:0">${[3,2,1].map((v,i)=>pill(`V${v} - ${["电影感","动感","原始想法"][i]}`,state.editorVersion===v,"version",v)).join("")}</div>
    ${card(`<div class="row between"><b>时间轴结构</b><span class="tiny muted">拖动调整</span></div><div class="timeline">${state.timelineOrder.map((id,i)=>`<div class="clip" draggable="true" data-clip="${id}"><img src="${image(id)}"><span class="select-num" style="left:5px;right:auto;background:#fff;color:#222">${i+1}</span><span class="duration">${["开场","探索","高潮","收尾"][i]}</span></div>`).join("")}</div><input type="range" min="0" max="100" value="34">`)}
    ${btn("下一步 →","editor-next","primary full")}</div></div>${editorBar("editor")}</div>`;
},
music(){
  const bars=Array.from({length:28},(_,i)=>`<i style="height:${12+(i*17%58)}px;${i===11?"background:var(--violet)":""}"></i>`).join("");
  return `<div class="screen">${topbar("AI 视频剪辑","editor")}<div class="scroll grow">${cover(4,"preview",`<button class="play" data-action="toggle-play">${icon("play_arrow")}</button>`)}<div class="content">
    ${card(`<div class="row gap">${icon("music_note")}<div class="grow"><b>${state.chosenMusic}</b><div class="tiny muted">AI 自动卡点 · 02:38</div></div><button class="btn ghost" data-action="music-sheet">换曲</button></div><div class="wave">${bars}</div>${btn(`${icon("auto_awesome")} 重新卡点`,"rebeat","violet full")}`)}
    ${card(`<b>音频混音</b><p class="small">🔊 视频原声 <span style="float:right">20%</span></p><input type="range" value="20"><p class="small">🔊 背景音乐 <span style="float:right">100%</span></p><input type="range" value="100">`)}
  </div></div>${editorBar("music")}</div>`;
},
captions(){
  return `<div class="screen white">${topbar("AI 视频剪辑","editor")}<div class="scroll grow">${cover(6,"preview",`<div class="duration" style="left:12px;right:12px;text-align:center">${state.captions[0].text}</div>`)}<div class="content">
    <div class="chips">${["智能断句","去除语气词","翻译","样式"].map(x=>`<button class="chip" data-action="caption-tool">${x}</button>`).join("")}</div>
    ${card(`<div class="row between"><b>交互式文稿</b><span>${icon("undo")} ${icon("redo")}</span></div>${state.captions.map((c,i)=>`<div class="caption-line"><span class="muted">${c.time}</span><div data-action="edit-caption" data-index="${i}">${c.text}</div></div>`).join("")}`)}
  </div></div>${editorBar("captions")}</div>`;
},
result(){
  return `<div class="screen">${topbar("AI 视频剪辑","editor")}<div class="scroll grow content">${card(`${cover(2,"",`<button class="play" data-action="toggle-play">${icon("play_circle")}</button><span class="duration">${clock(state.videoLengthPref)}</span>`)}<h2>周末旅行高光</h2><div class="filters" style="padding:0">${[fmt(state.videoLengthPref),state.stylePref,`${state.selected.length} 素材`].map(x=>`<span class="pill">${x}</span>`).join("")}</div>`)}
    ${card(`<div class="row between"><b style="color:var(--blue)">AI 摘要</b>${icon("auto_awesome")}</div><p class="small muted">已成功将您的周末旅行高光剪辑为${state.stylePref}短片。节奏采用${state.rhythmPref}风格，配乐情绪为${state.moodPref}。</p>`)}
  </div><div class="content">${btn("⇩ 保存到相册","save-result","primary full")}<div class="actions" style="margin-top:9px">${btn("继续编辑","continue-edit","outline")}${btn("↻ 重新生成","regenerate","outline")}</div></div></div>`;
},
export(){
  return `<div class="screen">${topbar("导出成功","result",`<button class="icon-btn" data-action="export-menu">${icon("more_vert")}</button>`)}<div class="scroll grow content center">${icon("check_circle")}<h2>导出成功</h2><p class="tiny muted">演示模式 · AI 分析与导出为模拟效果</p>
    ${card(`${cover(1,"",``)}<div class="row between" style="margin-top:10px;text-align:left"><div><b>周末旅行高光_${state.videoLengthPref}s.mp4</b><div class="tiny muted">1080P · ${clock(state.videoLengthPref)}</div></div><span class="pill">124 MB</span></div>`)}
    ${btn("⇩ 保存到相册","download-demo","primary full")} ${btn("知道了","done-export","ghost full")}</div></div>`;
},
aiChat(){
  window.chatMessages ||= [{me:false,text:"可以告诉我你想怎样调整这支视频。"}];
  return `<div class="screen">${topbar("AI 对话修改","editor")}<div class="scroll grow content">${cover(1,"",``)}<div class="chat" style="margin-top:12px">${window.chatMessages.map(m=>`<div class="bubble ${m.me?"me":""}">${m.text}</div>`).join("")}</div></div><form class="chat-input" data-action="chat-send"><input id="chat-prompt" placeholder="例如：让结尾更温暖"><button class="icon-btn" type="submit">${icon("arrow_upward")}</button></form>${editorBar("aiChat")}</div>`;
},
versions(){
  return `<div class="screen">${topbar("版本管理","editor")}<div class="content">${[3,2,1].map((v,i)=>card(`<div class="task" data-action="choose-version" data-value="${v}"><img src="${image(i+1)}"><div><b>V${v} · ${["电影感","动感","原始想法"][i]}</b><div class="tiny ${v===state.editorVersion?"":"muted"}">${v===state.editorVersion?"当前版本":"点击恢复此版本"}</div></div>${icon("restore")}</div>`)).join("")}</div></div>`;
},
preferences(){
  const choice=(title,values,key)=>`<h3>${title}</h3><div class="choice-grid">${values.map(x=>`<button class="choice ${state[key]===x?"active":""}" data-action="preference" data-key="${key}" data-value="${x}">${x}</button>`).join("")}</div>`;
  return `<div class="screen">${topbar("创作偏好",previousRoute||"profile")}<div class="scroll grow content"><div class="center"><div class="mini-orb" style="margin:auto">${icon("auto_awesome")}</div><h1 class="title">定制您的 AI 创作偏好</h1><p class="small muted">告诉我们您的喜好，AI 将自动定制剪辑风格。</p></div>${choice("视频节奏",["叙事感","平衡","轻缓"],"rhythmPref")}${choice("视觉风格",["电影感","简约","复古"],"stylePref")}<h3>目标视频长度 <span class="small" style="float:right;color:var(--blue)">${state.videoLengthPref}秒</span></h3><input id="preference-length" type="range" min="5" max="60" value="${state.videoLengthPref}">${choice("默认配乐情绪",["欢快","舒缓","史诗"],"moodPref")}</div><div class="sticky-action">${btn("◎ 保存偏好设置","save-preferences","primary full")}</div></div>`;
},
profile(){
  return `<div class="screen profile-screen">
    <div class="scroll grow">
      <header class="account-header">
        <div class="account-avatar">${state.userInitials||"MX"}</div>
        <div class="grow">
          <h1 class="account-name">${state.userName}</h1>
          <p class="small muted">${state.userEmail}</p>
        </div>
      </header>
      <div class="content">
        <div class="account-stats">
          <div><b>12</b><span class="tiny muted">作品</span></div>
          <div><b>38</b><span class="tiny muted">高光</span></div>
          <div><b>7天</b><span class="tiny muted">已帮您创作</span></div>
        </div>
        ${card(`<div class="setting-row" data-go="tasks">${icon("video_library")}<span>我的作品</span><small class="muted">查看全部 ›</small></div><div class="setting-row" data-go="preferences">${icon("auto_awesome")}<span>创作偏好</span><small class="muted">${state.stylePref} · ${state.rhythmPref} ›</small></div><div class="setting-row" data-go="settings">${icon("settings")}<span>创作设置</span><small class="muted">通知 · 组件 ›</small></div><div class="setting-row" data-action="clear-cache">${icon("delete_sweep")}<span>清理缓存</span><small class="muted">${state.cacheSize} ›</small></div>`)}
        <div class="row between"><h2 class="section-title">最近作品</h2><button class="btn ghost" data-go="tasks">全部</button></div>
        ${worksList()}
      </div>
    </div>
    ${bottomNav("profile")}
  </div>`;
},
onboarding(){
  const s=state.onboardingStep, body=[onboardValue,onboardCases,onboardPrivacy,onboardDirections,onboardAutomation,onboardDone][s]();
  return `<div class="screen"><header class="topbar"><button class="icon-btn" data-action="onboard-back">${icon("arrow_back")}</button><progress class="progress-top" max="6" value="${s+1}"></progress><button class="btn ghost small" data-action="skip-onboard">跳过</button></header><div class="grow scroll">${body}</div><div class="sticky-action">${btn(s===5?"进入 AI 高光助手":s===0?"看看它能做什么":s===4?"启用 AI 高光助手":"继续","onboard-next","primary full")}</div></div>`;
},
studio(){
  const summary=`${state.creationDirections.slice(0,2).join(" · ")||"旅行 Vlog"} · ${fmt(state.videoLengthPref)} · ${state.stylePref} · 提醒 ${state.reminderTime}`;
  return `<div class="screen"><header class="homebar"><button class="icon-btn" data-go="home">${icon("arrow_back")}</button><div class="grow"><b>AI 高光助手</b><div class="tiny muted">让每段回忆都有故事</div></div><button class="icon-btn" data-go="preferences">${icon("settings")}</button></header><div class="scroll grow"><div class="content"><div class="badge blue-badge">✦ ${summary}</div></div>
    <section class="hero tall"><img src="${image(23)}"><div class="shade"></div><div class="hero-copy"><span class="badge">✦ AI MOMENTS</span><h2>把今天的精彩<br>剪成一段故事</h2>${btn(`${icon("auto_awesome")} 开始 AI 创作`,"view-materials","primary full")}</div></section>
    <div class="content"><div class="row between"><h2 class="section-title">你的高光</h2><button class="btn ghost" data-go="tasks">查看全部</button></div>${card(`<div class="task" data-go="highlights"><img src="${image(21)}"><div><b>周末旅行回忆</b><div class="tiny muted">Vlog · ${fmt(state.videoLengthPref)} · 15 个高光</div><progress value="1" max="1"></progress></div>${icon("chevron_right")}</div>`)}
    <h2 class="section-title">创作工具</h2><div class="actions">${card(`<div data-go="picker">${icon("movie")}<h3>自动剪辑</h3><span class="tiny muted">AI 编排故事</span></div>`)}${card(`<div data-go="live">${icon("motion_photos_on")}<h3>高光动态照片</h3><span class="tiny muted">定格精彩一刻</span></div>`)}</div></div></div>${bottomNav()}</div>`;
},
highlights(){
  return `<div class="screen">${topbar("AI 高光","home")}<div class="scroll grow content"><h1 class="title">AI 高光已完成</h1><p class="small muted">你的周末旅行回忆已准备好分享。</p>${card(`<b style="color:var(--blue)">已生成 Vlog</b>${cover(23,"",`<button class="play" data-action="toggle-play">${icon("play_circle")}</button>`)}<div class="row between" style="margin-top:10px"><div><b>周末旅行 Vlog</b><div class="tiny muted">1080P · ${clock(state.videoLengthPref)}</div></div><button class="icon-btn" data-go="editor">${icon("edit")}</button><button class="icon-btn" data-go="result">${icon("download")}</button></div>`)}
    <div class="row between"><h3>高光动态照片</h3><button class="btn ghost" data-go="live">查看全部</button></div><div class="actions">${cover(21)}${cover(22)}</div>
    ${card(`<b>处理摘要</b><div class="summary"><span>扫描照片</span><b>142</b></div><div class="summary"><span>扫描视频</span><b>38</b></div><div class="summary"><span>选中高光</span><b style="color:var(--blue)">15</b></div>`)}
    ${card(`<b>${icon("auto_awesome")} AI 剪辑决策</b><p class="small muted">优先保留了人物互动与日落镜头，并根据情绪变化匹配了背景音乐节奏。</p>`)}<div class="actions">${btn("继续编辑","continue-edit","outline")}${btn("保存全部","save-result")}</div></div></div>`;
},
live(){
  const filters=["全部 (42)","婚礼幸福","夏日旅行","极限运动"], shown=state.liveFilter===filters[0]?media:media.filter(x=>x.category===state.liveFilter);
  return `<div class="screen">${topbar("AI 视频剪辑",previousRoute)}<div class="content row between"><div><h1 class="title">AI 高光动态照片</h1><span class="small muted">智能生成主题回忆</span></div>${icon("motion_photos_on")}</div><div class="filters">${filters.map(x=>pill(x,state.liveFilter===x,"live-filter")).join("")}</div><div class="scroll grow content"><div class="live-grid">${shown.map(m=>cover(m.id,"",`<button class="icon-btn" style="position:absolute;inset:0;width:100%;height:100%" data-go="liveDetail"></button><span class="badge" style="position:absolute;top:8px;left:8px;background:#fffd">AI 精选</span><b style="position:absolute;left:10px;bottom:10px;color:#fff">${["梦幻婚礼","东京夜行","巴厘岛假日","毛孩子时光","极限冲浪"][m.id%5]}</b>`)).join("")}</div></div><button class="btn primary" data-go="picker" style="position:absolute;right:22px;bottom:22px;width:54px;height:54px;padding:0">${icon("add")}</button></div>`;
},
liveDetail(){
  return `<div class="screen white">${topbar("动态照片","live")}${cover(1,"grow",`<button class="play" data-action="toggle-play">${icon("play_arrow")}</button><span style="position:absolute;right:14px;top:14px;color:#fff">${icon("motion_photos_on")}</span>`)}<div class="content"><h1 class="title">山顶日落</h1><p class="small muted">动态照片 · 3 秒 · AI 精选</p><div class="actions">${btn("分享","share","outline")}<button class="btn primary" data-go="cover">编辑封面</button></div></div></div>`;
},
cover(){
  return `<div class="screen">${topbar("AI 视频剪辑","liveDetail")}${cover(1,"content",`<button class="play">${icon("play_circle")}</button>`)}<div class="content"><div class="actions">${media.slice(0,6).map(m=>`<img src="${image(m.id)}" style="width:15%;height:50px;object-fit:cover;border-radius:8px">`).join("")}</div>${card(`<b>画面调整</b><p class="small">亮度</p><input type="range" value="40"><p class="small">色温</p><input type="range" value="55">`)}${card(`<b>播放速度</b><div class="filters" style="padding-left:0">${["1x","0.5x","0.25x"].map((x,i)=>`<button class="pill ${i===0?"active":""}">${x}</button>`).join("")}</div>`)}</div><div class="sticky-action">${btn("保存","save-cover","primary full")}</div></div>`;
},
tasks(){
  window.taskTab ||= "高光时刻";
  return `<div class="screen">${topbar("作品中心","profile")}<div class="content"><h1 class="title">作品 / 任务中心</h1></div><div class="tabs">${["高光时刻","Live 图","草稿"].map(x=>`<button class="tab ${window.taskTab===x?"active":""}" data-action="task-tab" data-value="${x}">${x}</button>`).join("")}</div><div class="scroll grow content">
    ${worksList()}
  </div></div>`;
}
};

function onboardValue(){ return `<div class="center content"><div class="onboard-media">${cover(13,"",`<div class="play">${icon("auto_awesome")}</div>`)}</div><h1 class="title">让相册里的高光<br>自己浮现</h1><p class="small muted">AI 会在你空闲时发现珍贵瞬间，自动整理成 Vlog、旅行回忆和高光动态照片。</p><div class="filters" style="justify-content:center">${["自动整理","后台生成","隐私优先"].map(x=>`<span class="pill blue-badge">${x}</span>`).join("")}</div></div>`; }
function onboardCases(){ window.caseCategory ||= "旅行 Vlog"; const cases={"旅行 Vlog":[23,"周末海边 Vlog","28 段素材 → 42 秒高光视频"],"日常高光":[21,"日常碎片集锦","18 段素材 → 35 秒日常短片"],"运动集锦":[22,"运动高光瞬间","12 段素材 → 28 秒运动集锦"]},current=cases[window.caseCategory]; return `<div class="content center"><h1 class="title">一组普通素材，<br>可以变成什么？</h1><p class="small muted">从原始片段到完整故事，AI 自动完成挑选、编排与卡点。</p>${card(`${cover(current[0],"",`<button class="play" data-action="case-preview">${icon("play_circle")}</button>`)}<h3>${current[1]}</h3><span class="tiny muted">${current[2]}</span>`)}<div class="filters">${Object.keys(cases).map(x=>pill(x,window.caseCategory===x,"case-category")).join("")}</div></div>`; }
function onboardPrivacy(){ return `<div class="content center"><div class="mini-orb" style="margin:15px auto">${icon("lock")}</div><h1 class="title">隐私与信任</h1><p class="small muted">你的回忆属于你。选择视频的处理方式。</p>${card(`<div class="row gap">${icon("phone_android")}<div style="text-align:left"><b>优先本地处理</b><p class="small muted">只要设备能力允许，AI 会直接在本机完成。</p></div></div>`)}${card(`<div class="row gap">${icon("cloud")}<div style="text-align:left"><b>云端辅助需要授权</b><p class="small muted">复杂渲染可使用安全云处理，并且随时可以关闭。</p></div></div>`)}<label class="radio"><input type="radio" name="cloud" ${state.cloudAssist?"checked":""} data-action="cloud" data-value="true">允许云端辅助（推荐）</label><label class="radio"><input type="radio" name="cloud" ${!state.cloudAssist?"checked":""} data-action="cloud" data-value="false">仅本地处理</label></div>`; }
function onboardDirections(){ const dirs=["旅行 Vlog","日常回忆","电影短片","运动集锦","高光动态照片"]; return `<div class="content"><h1 class="title">你通常喜欢创作什么？</h1><p class="small muted">选择喜欢的方向，AI 会为你定制推荐。</p><div class="direction-grid">${dirs.map((x,i)=>`<button class="direction ${state.creationDirections.includes(x)?"active":""}" data-action="direction" data-value="${x}"><img src="${image(10+i)}"><b>${x}</b></button>`).join("")}</div></div>`; }
function onboardAutomation(){ return `<div class="content"><h1 class="title">自动生成与提醒</h1><p class="small muted">设置偏好，让 AI 高光助手在后台安静工作。</p>${card(`<b>后台处理</b><div class="setting-row"><span class="grow">夜间处理<br><small class="muted">在睡眠时优化电量并运行</small></span><button type="button" class="switch ${state.autoAtNight?"on":""}" role="switch" aria-label="夜间处理" aria-checked="${state.autoAtNight}" data-action="toggle-key" data-key="autoAtNight"></button></div><div class="setting-row"><span class="grow">充电时处理<br><small class="muted">仅在连接电源时运行密集任务</small></span><button type="button" class="switch ${state.onlyWhenCharging?"on":""}" role="switch" aria-label="充电时处理" aria-checked="${state.onlyWhenCharging}" data-action="toggle-key" data-key="onlyWhenCharging"></button></div>`)}${card(`<b>回顾范围</b><div class="filters" style="padding-left:0">${["最近 3 天","最近 7 天"].map(x=>pill(x,state.reviewRange===x,"review-range")).join("")}</div>`)}${card(`<b>提醒时间</b><input id="reminder-time" type="time" value="${state.reminderTime}" style="width:100%;margin-top:14px;font-size:28px;text-align:center;border:0;color:var(--blue)">`)}</div>`; }
function onboardDone(){ return `<div class="content center" style="padding-top:80px"><div class="orb" style="margin:auto">${icon("auto_awesome")}</div><h1 class="title">AI 高光助手已开启</h1><p class="small muted">接下来它会在合适的时间整理相册。新的高光准备好后，你会收到提醒。</p>${card(`${icon("schedule")} 首次回顾预计在明天 ${state.reminderTime}<p class="tiny muted">${state.creationDirections.join(" · ")} · ${fmt(state.videoLengthPref)} · ${state.stylePref}</p>`)}</div>`; }

function startProcessing(){
  cleanup(); state.processing=.02; save(); go("processing");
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
  updateProcessingUI();
  let timer=setInterval(()=>{
    state.processing=Math.min(1,state.processing+.02);
    save();
    updateProcessingUI();
    if(state.processing>=1){
      clearInterval(timer);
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
function projectVelocity(velocity, decelerationRate=0.998){
  return (velocity/1000)*decelerationRate/(1-decelerationRate);
}
function clamp(n,min,max){ return Math.max(min, Math.min(max, n)); }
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
    const phone=$("#phone").getBoundingClientRect();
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
function render(){
  cleanup(); cleanup=()=>{};
  const name=route(), page=pages[name]||pages.home;
  const routeChanged=name!==renderedRoute;
  $("#app").innerHTML=page();
  enhanceInteractive();
  $("#app").classList.remove("route-enter");
  if(routeChanged)requestAnimationFrame(()=>$("#app").classList.add("route-enter"));
  renderedRoute=name;
  closeModal();
  if(name==="processing"&&state.processing<1) runProcessing();
  if(name==="home") bindAssistantDrag();
  window.scrollTo(0,0);
}

let activePress=null;
const cancelledPresses=new WeakSet();
function pressTarget(node){ return node.closest("button:not(:disabled), [data-go], [data-action]"); }
document.addEventListener("pointerdown",e=>{
  if(e.button!==0)return;
  if(e.target.closest(".assistant-handle")) return;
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

document.addEventListener("click", e=>{
  const target=e.target.closest("[data-go],[data-back],[data-action]");
  if(!target)return;
  if(cancelledPresses.has(target)){cancelledPresses.delete(target);e.preventDefault();return;}
  if(target.classList.contains("modal-backdrop")&&e.target.closest("[data-modal]"))return;
  if(target.dataset.go){ go(target.dataset.go); return; }
  if("back" in target.dataset){ back(); return; }
  const a=target.dataset.action, v=target.dataset.value, id=Number(target.dataset.id);
  const actions={
    "assistant-toggle":()=>update({assistantExpanded:!state.assistantExpanded}),
    "learn-assistant":()=>{update({assistantExpanded:false,onboardingStep:0},false);go("onboarding")},
    "start-create":()=>state.permissionGranted?go(state.preferenceDone?"picker":"preferences"):modal(`<h2>让 AI 帮你发现精彩时刻</h2><p class="muted">允许访问你选择的照片和视频，用于识别高光片段并生成作品。</p>${btn("选择照片并继续","grant-permission","primary full")}`),
    "grant-permission":()=>{update({permissionGranted:true},false);closeModal();go(state.preferenceDone?"picker":"preferences")},
    "view-materials":()=>go("picker"),
    "open-media":()=>{if(!state.selected.includes(id))state.selected.push(id);save();go("picker")},
    "toggle-media":()=>{state.selected.includes(id)?state.selected.splice(state.selected.indexOf(id),1):state.selected.push(id);save();render()},
    "media-filter":()=>update({mediaFilter:v}),
    "live-filter":()=>update({liveFilter:v}),
    "picker-next":()=>state.selected.length&&go("settings"),
    "picker-menu":()=>modal(`<h2>更多操作</h2><div class="list-item" data-go="settings">${icon("tune")}<span>创作设置</span></div><div class="list-item" data-go="preferences">${icon("person")}<span>创作偏好</span></div>`),
    "cloud":()=>update({cloudAssist:v==="true"}),
    "setting-toast":()=>toast(v),
    "toggle-pref":()=>{const [key,item]=v.split("|");const arr=state[key]||=[];arr.includes(item)?arr.splice(arr.indexOf(item),1):arr.push(item);save();render()},
    "clear-cache":()=>{update({cacheSize:"0 MB"},false);toast("缓存已清理");render()},
    "begin-processing":()=>{state.videoLengthPref=Number($("#length-range")?.value||state.videoLengthPref);startProcessing()},
    "background-task":()=>go("profile"),
    "cancel-processing":()=>modal(`<h2>取消当前任务？</h2><p class="muted">已完成的分析进度将不会保留。取消后将返回创作设置。</p><div class="actions">${btn("继续生成","close-modal","outline")}${btn("确认取消","confirm-cancel","primary")}</div>`),
    "confirm-cancel":()=>{state.processing=0;save();closeModal();go("settings")},
    "toggle-play":()=>{
      const i=target.querySelector(".material-icons-round")||target;
      const playing=!i.textContent.includes("pause");
      target.dataset.playIcon||=i.textContent;
      i.textContent=playing?"pause":target.dataset.playIcon;
      target.classList.toggle("is-playing",playing);
      target.setAttribute("aria-label",playing?"暂停":"播放");
      target.setAttribute("aria-pressed",String(playing));
    },
    "version":()=>update({editorVersion:Number(v)}),
    "editor-next":()=>go("result"),
    "music-sheet":()=>modal(`<h2>选择音乐</h2>${["午夜都市节奏","风经过山谷","夏日公路","温柔时光"].map(x=>`<div class="list-item" data-action="choose-music" data-value="${x}">${icon("music_note")}<span><b>${x}</b><br><small class="muted">AI 推荐 · 02:38</small></span>${x===state.chosenMusic?icon("radio_button_checked"):icon("radio_button_unchecked")}</div>`).join("")}`),
    "choose-music":()=>{state.chosenMusic=v;save();closeModal();render()},
    "rebeat":()=>toast("已根据新节拍重新卡点"),
    "caption-tool":()=>toast(`${target.textContent}已应用`),
    "edit-caption":()=>{const i=Number(target.dataset.index),old=state.captions[i].text;target.innerHTML=`<textarea>${old}</textarea><button class="btn primary" style="margin-top:5px">保存</button>`;target.querySelector("button").onclick=ev=>{ev.stopPropagation();state.captions[i].text=target.querySelector("textarea").value;save();render()}},
    "save-result":()=>go("export"),
    "continue-edit":()=>go("editor"),
    "regenerate":()=>startProcessing(),
    "export-menu":()=>modal(`<h2>更多操作</h2><div class="list-item" data-go="profile">${icon("video_library")}<span>查看作品</span></div><div class="list-item" data-go="editor">${icon("edit")}<span>继续编辑</span></div>`),
    "download-demo":()=>{const blob=new Blob(["AI Moments Studio 演示文件"],{type:"text/plain"}),url=URL.createObjectURL(blob),a=document.createElement("a");a.href=url;a.download=`周末旅行高光_${state.videoLengthPref}s-demo.txt`;a.click();URL.revokeObjectURL(url);toast("演示文件已保存")},
    "done-export":()=>go("studio"),
    "choose-version":()=>{state.editorVersion=Number(v);save();go("editor")},
    "preference":()=>update({[target.dataset.key]:v}),
    "save-preferences":()=>{state.videoLengthPref=Number($("#preference-length")?.value||state.videoLengthPref);state.preferenceDone=true;save();go(state.permissionGranted?(previousRoute==="profile"?"profile":"picker"):"home")},
    "onboard-back":()=>state.onboardingStep?update({onboardingStep:state.onboardingStep-1}):go("home"),
    "skip-onboard":()=>{update({onboardingStep:5,highlightAssistantEnabled:true,showNextDayReminder:true},false);go("studio")},
    "onboard-next":()=>state.onboardingStep<5?update({onboardingStep:state.onboardingStep+1}):(update({highlightAssistantEnabled:true,showNextDayReminder:true},false),go("studio")),
    "direction":()=>{const arr=state.creationDirections;arr.includes(v)?arr.splice(arr.indexOf(v),1):arr.push(v);save();render()},
    "toggle-key":()=>update({[target.dataset.key]:!state[target.dataset.key]}),
    "review-range":()=>update({reviewRange:v}),
    "case-category":()=>{window.caseCategory=v;render()},
    "case-preview":()=>modal(`<h2>预览播放中…</h2>${cover(23,"",`<button class="play">${icon("pause")}</button>`)}<progress value=".7" max="1"></progress>`),
    "share":share,
    "save-cover":()=>{toast("封面设置已保存");setTimeout(()=>go("liveDetail"),500)},
    "task-tab":()=>{window.taskTab=v;render()},
    "retry-task":()=>{state.taskProgress=67;startProcessing()},
    "close-modal":closeModal
  };
  actions[a]?.();
});
document.addEventListener("keydown",e=>{
  if(e.key==="Escape"&&$("#modal-root").children.length){closeModal();return;}
  if((e.key==="Enter"||e.key===" ")&&e.target.matches('[role="button"]:not(button)')){
    e.preventDefault();
    e.target.click();
  }
});
document.addEventListener("submit",e=>{
  if(e.target.dataset.action!=="chat-send")return;
  e.preventDefault();const input=$("#chat-prompt"), text=input.value.trim();if(!text)return;
  window.chatMessages.push({me:true,text},{me:false,text:`好的，我会按照「${text}」调整这支视频的剪辑。`});render();
});
document.addEventListener("input",e=>{
  if(e.target.id==="length-range")$("#length-label").textContent=`${e.target.value}秒`;
  if(e.target.id==="preference-length"){state.videoLengthPref=Number(e.target.value);save();}
  if(e.target.id==="reminder-time"){state.reminderTime=e.target.value;save();}
});
let dragged;
document.addEventListener("dragstart",e=>{const c=e.target.closest("[data-clip]");if(c){dragged=Number(c.dataset.clip);c.classList.add("dragging")}});
document.addEventListener("dragover",e=>{if(e.target.closest("[data-clip]"))e.preventDefault()});
document.addEventListener("drop",e=>{const c=e.target.closest("[data-clip]");if(!c||!dragged)return;e.preventDefault();const to=Number(c.dataset.clip);if(to===dragged){$(".clip.dragging")?.classList.remove("dragging");dragged=null;return}const arr=state.timelineOrder,fromI=arr.indexOf(dragged),item=arr.splice(fromI,1)[0],toI=arr.indexOf(to);arr.splice(toI,0,item);dragged=null;save();render()});
document.addEventListener("dragend",()=>{$(".clip.dragging")?.classList.remove("dragging");dragged=null});
window.addEventListener("hashchange",render);
render();
