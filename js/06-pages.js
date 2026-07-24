/* 06-pages — route page templates and onboarding steps */
const pages = {
home(){
  const today=media.filter(x=>x.day==="Today");
  const yesterday=media.filter(x=>x.day==="Yesterday");
  return `<div class="screen white home-screen"><header class="homebar">${icon("menu")}<b>相册</b><span class="demo">演示</span><button class="icon-btn" aria-label="搜索相册" data-action="home-search">${icon("search")}</button><button class="icon-btn" aria-label="更多操作" data-action="home-menu">${icon("more_vert")}</button></header><div class="scroll grow">
    ${state.showNextDayReminder?card(`<div class="reminder" data-go="highlights">${icon("movie")}<div class="grow"><b>AI 高光已生成</b><div class="tiny muted">你的周末旅行回忆已准备好，点击查看</div></div>${icon("arrow_forward")}</div>`,"memory-notice"):""}
    <section class="hero album-hero"><img src="${image(1)}" alt="旅行高光"><div class="shade"></div><div class="hero-copy"><span class="badge">✦ AI MOMENTS</span><h2>为你发现一段<br>旅行高光</h2><div class="small hero-meta">已选 ${state.selected.length} 项 · 预计 ${fmt(state.videoLengthPref)}</div><div class="actions hero-actions">${btn("立即生成","start-create")}${btn("查看素材","view-materials","outline")}</div></div></section>
    <div class="date-heading content"><div><span>今天</span><small>精彩正在发生</small></div><b>${today.length}</b></div>${today.length?mediaGrid(today):emptyState("photo_library","今天还没有素材","拍摄或导入照片后，它们会出现在这里。")}
    <div class="date-heading content"><div><span>昨天</span><small>值得再次回看</small></div><b>${yesterday.length}</b></div>${yesterday.length?mediaGrid(yesterday):emptyState("history","昨天没有素材","新的回忆会按日期自动整理。")}
  </div>${assistant()}</div>`;
},
picker(){
  const shown=media.filter(m=>state.mediaFilter==="全部素材"||state.mediaFilter==="相册"||(state.mediaFilter==="视频"&&m.video)||(state.mediaFilter==="照片"&&!m.video));
  return `<div class="screen white">${topbar("AI 创作","home",`<button class="icon-btn" aria-label="更多操作" data-action="picker-menu">${icon("more_vert")}</button>`)}
    <div class="filters">${["全部素材","视频","照片","相册"].map(x=>pill(x,state.mediaFilter===x,"media-filter")).join("")}</div>
    <div class="scroll grow">${shown.length?`<h3 class="content" style="padding-bottom:0">今天</h3>${mediaGrid(shown.filter(x=>x.day==="Today"),true)}<h3 class="content" style="padding-bottom:0">昨天</h3>${mediaGrid(shown.filter(x=>x.day==="Yesterday"),true)}`:emptyState("filter_alt_off","没有符合条件的素材","换一个筛选条件试试。")}</div>
    <div class="tray"><div class="tray-info"><b>已选择 ${state.selected.length} 项</b><div class="tiny muted">✦ 预计生成 ${fmt(state.videoLengthPref)}</div><div class="thumbs">${state.selected.length?state.selected.map(id=>`<img src="${image(id)}" alt="">`).join(""):`<span class="selection-empty">${icon("touch_app")} 点按上方素材进行选择</span>`}</div></div>${btn(state.selected.length?"下一步 →":"请先选择素材","picker-next","primary",state.selected.length?"":"disabled")}</div></div>`;
},
settings(){
  return `<div class="screen">${topbar("AI 创作设置",previousRoute||state.lastRoute||"picker")}<div class="scroll grow content">
    <p class="small" style="color:var(--blue)">智能处理</p>${card(`<div class="row gap">${icon("auto_awesome")}<div><b>素材分析</b><p class="small muted">创作前会自动分析素材以识别精彩片段，这是生成作品的必要步骤。</p></div></div><hr><div class="row between"><span>${icon("timelapse")} 视频长度偏好</span><b id="length-label" style="color:var(--blue)">${state.videoLengthPref}秒</b></div><input id="length-range" type="range" min="5" max="60" value="${state.videoLengthPref}"><div class="row between tiny muted"><span>5s</span><span>60s</span></div>`)}
    ${card(`<b>隐私授权模式</b><label class="radio"><input type="radio" name="privacy" ${state.cloudAssist?"checked":""} data-action="cloud" data-value="true">允许云端辅助（推荐，效果更佳）</label><label class="radio"><input type="radio" name="privacy" ${!state.cloudAssist?"checked":""} data-action="cloud" data-value="false">仅本地处理（保护绝对隐私）</label>`)}
    <p class="small muted">常规偏好</p>${card(`<b>通知方式</b><div class="filters" style="padding:10px 0 0">${["横幅","震动"].map(x=>pill(x,state.notifyPrefs.includes(x),"toggle-pref","notifyPrefs|"+x)).join("")}</div>`)}${card(`<b>桌面组件偏好</b><div class="filters" style="padding:10px 0 0">${["最近灵感","今日高光","处理进度"].map(x=>pill(x,state.widgetPrefs.includes(x),"toggle-pref","widgetPrefs|"+x)).join("")}</div>`)}
  </div><div class="sticky-action">${btn("保存并开始创作","begin-processing","primary full")}</div></div>`;
},
processing(){
  const steps=["整理素材","识别人和地点场景","筛选高光","编排故事","生成预览"];
  const complete=state.processing>=1;
  const scaled=Math.min(state.processing,.9999)*steps.length;
  const current=Math.floor(scaled);
  const quipPool=processingQuips[current]||processingQuips[0];
  const initialQuip=complete?"大功告成，最后一帧也已经找到最佳角度。":quipPool[Math.abs(Math.floor((Date.now()/1000)+current))%quipPool.length];
  return `<div class="screen processing"><div class="processing-intro"><div class="orb">${icon("auto_awesome")}</div><span class="eyebrow">AI MOMENTS</span><h1>正在整理这段回忆</h1><p class="small muted processing-quip" data-processing-quip>${escapeHtml(initialQuip)}</p><span class="visually-hidden" role="status" aria-live="polite" data-processing-status></span></div><div class="grow"></div>${card(`<div class="row between processing-title"><h2>分析进度</h2><b data-processing-total>${Math.round(state.processing*100)}%</b></div>${steps.map((s,i)=>`<div class="step ${complete||i<current?"completed":i===current?"current":""}" data-processing-step="${i}">${icon(complete||i<current?"check_circle":i===current?"radar":"radio_button_unchecked")}<span>${s}</span><span class="percent">${complete||i<current?"100%":i===current?`${Math.floor((scaled-current)*100)}%`:""}</span></div>`).join("")}<progress max="1" value="${state.processing}" aria-label="AI 分析总进度"></progress><div class="processing-wait-note">${icon("sentiment_satisfied")}<span data-wait-quip>${escapeHtml(processingWaitQuips[0])}</span></div>`,"full processing-panel")} ${btn("后台运行","background-task","outline full")}${btn("取消任务","cancel-processing","ghost")}</div>`;
},
editor(){
  const labels=["开场","探索","高潮","收尾"];
  const versionNames=["原始想法","动感","电影感"];
  return editorShell({
    backTo:"picker",
    tool:"editor",
    previewId:1,
    previewExtra:`<button class="play" aria-label="播放" aria-pressed="false" data-action="toggle-play">${icon("play_arrow")}</button><span class="duration">${clock(Math.floor(state.videoLengthPref*.34))} / ${state.videoLengthPref}s</span>`,
    panel:`<div class="row between version-link" data-go="versions"><span><small>当前版本</small><b>V${state.editorVersion} · ${versionNames[state.editorVersion-1]}</b></span>${icon("history")}</div>
      <div class="filters editor-versions">${[3,2,1].map((v,i)=>pill(`V${v} - ${["电影感","动感","原始想法"][i]}`,state.editorVersion===v,"version",v)).join("")}</div>
      ${card(`<div class="row between"><div><b>故事时间轴</b><div class="tiny muted">拖动或使用方向键调整叙事顺序</div></div><span class="timeline-count">${state.timelineOrder.length} 段</span></div><div class="timeline" role="listbox" aria-label="时间轴片段">${state.timelineOrder.map((id,i)=>`<div class="clip" tabindex="${i===0?0:-1}" role="option" aria-label="第 ${i+1} 段，${labels[i]}" aria-selected="${i===0}" draggable="true" data-clip="${id}"><img src="${image(id)}" alt=""><span class="select-num" style="left:5px;right:auto;background:#fff;color:#222">${i+1}</span><span class="duration">${labels[i]}</span></div>`).join("")}</div><input type="range" min="0" max="100" value="34" aria-label="预览播放位置">`,"editor-panel")}`,
    footer:""
  });
},
music(){
  const playhead=11;
  const mixScale=(.25+state.musicVolume*.0075).toFixed(3);
  const bars=Array.from({length:28},(_,i)=>`<i class="${i<playhead?"played":i===playhead?"played head":"pending"}" style="--wave-delay:${i*45}ms;height:${12+(i*17%58)}px"></i>`).join("");
  return editorShell({
    tool:"music",
    previewId:4,
    previewExtra:`<button class="play" aria-label="播放" aria-pressed="false" data-action="toggle-play">${icon("play_arrow")}</button><span class="duration">${clock(state.videoLengthPref)}</span>`,
    panel:`${card(`<div class="row gap"><span class="tool-mark">${icon("music_note")}</span><div class="grow"><b>${escapeHtml(state.chosenMusic)}</b><div class="tiny muted">AI 自动卡点 · 02:38</div></div><button class="btn ghost" data-action="music-sheet">换曲</button></div><div class="wave" aria-hidden="true" style="--mix-scale:${mixScale}">${bars}</div>${btn(`${icon("auto_awesome")} 重新卡点`,"rebeat","primary full")}`,"editor-panel")}
      ${card(`<b>音频混音</b><p class="small row between"><span>${icon("graphic_eq")} 视频原声</span><span id="original-volume-label">${state.originalVolume}%</span></p><input id="original-volume" type="range" value="${state.originalVolume}" min="0" max="100" aria-label="视频原声"><p class="small row between"><span>${icon("music_note")} 背景音乐</span><span id="music-volume-label">${state.musicVolume}%</span></p><input id="music-volume" type="range" value="${state.musicVolume}" min="0" max="100" aria-label="背景音乐">`,"editor-panel")}`
  });
},
captions(){
  return editorShell({
    tool:"captions",
    previewId:6,
    previewExtra:`<div class="caption-overlay">${escapeHtml(state.captions[0].text)}</div>`,
    panel:`<div class="chips">${["智能断句","去除语气词","翻译","样式"].map(x=>`<button class="chip" data-action="caption-tool">${x}</button>`).join("")}</div>
      ${card(`<div class="row between"><div><b>交互式文稿</b><div class="tiny muted">点按字幕即可修改</div></div><span><button class="icon-btn compact" aria-label="撤销字幕修改" data-action="caption-undo">${icon("undo")}</button><button class="icon-btn compact" aria-label="重做字幕修改" data-action="caption-redo">${icon("redo")}</button></span></div>${state.captions.map((c,i)=>`<div class="caption-line"><span class="muted">${escapeHtml(c.time)}</span><div data-action="edit-caption" data-index="${i}">${escapeHtml(c.text)}</div></div>`).join("")}`,"editor-panel")}`
  });
},
aiChat(){
  return editorShell({
    tool:"aiChat",
    previewId:1,
    previewExtra:`<button class="play" aria-label="播放" aria-pressed="false" data-action="toggle-play">${icon("play_arrow")}</button>`,
    panel:`${card(`<div class="row between"><div><b>AI 对话修改</b><div class="tiny muted">用自然语言调整节奏、情绪与镜头</div></div><span class="insight-icon">${icon("auto_awesome")}</span></div><div class="chat editor-chat">${state.chatMessages.map(m=>m.me?`<div class="bubble me">${escapeHtml(m.text)}</div>`:`<div class="chat-ai-message"><span class="chat-ai-logo">${icon("auto_awesome")}</span><div class="bubble">${escapeHtml(m.text)}</div></div>`).join("")}</div>`,"editor-panel")}`,
    below:`<form class="chat-input editor-chat-input" data-action="chat-send"><label class="visually-hidden" for="chat-prompt">输入视频调整要求</label><input id="chat-prompt" placeholder="例如：让结尾更温暖"><button class="icon-btn" type="submit" aria-label="发送">${icon("arrow_upward")}</button></form>`
  });
},
versions(){
  return editorShell({
    tool:"editor",
    previewId:state.editorVersion,
    previewExtra:`<button class="play" aria-label="播放" aria-pressed="false" data-action="toggle-play">${icon("play_arrow")}</button><span class="duration">V${state.editorVersion}</span>`,
    panel:`${card(`<div class="row between"><div><b>版本管理</b><div class="tiny muted">恢复到任一 AI 生成方案</div></div><span class="timeline-count">3 个版本</span></div>
      ${[3,2,1].map((v,i)=>`<div class="task version-task ${v===state.editorVersion?"active":""}" data-action="choose-version" data-value="${v}"><img src="${image(i+1)}" alt=""><div><b>V${v} · ${["电影感","动感","原始想法"][i]}</b><div class="tiny ${v===state.editorVersion?"":"muted"}">${v===state.editorVersion?"当前版本":"点击恢复此版本"}</div></div>${icon("restore")}</div>`).join("")}`,"editor-panel")}`
  });
},
cover(){
  return editorShell({
    backTo:"liveDetail",
    showBar:false,
    previewId:state.coverFrame,
    previewExtra:`<button class="play" aria-label="播放" aria-pressed="false" data-action="toggle-play">${icon("play_circle")}</button>`,
    panel:`${card(`<div class="row between"><div><b>封面帧</b><div class="tiny muted">选择最能代表这段回忆的画面</div></div></div><div class="cover-frames">${media.slice(0,6).map(m=>`<button class="cover-frame ${state.coverFrame===m.id?"active":""}" aria-label="选择第 ${m.id} 帧" aria-pressed="${state.coverFrame===m.id}" data-action="cover-frame" data-value="${m.id}"><img src="${image(m.id)}" alt="" width="90" height="50"></button>`).join("")}</div>`,"editor-panel")}
      ${card(`<b>画面调整</b><p class="small">亮度</p><input type="range" value="40" min="0" max="100" aria-label="亮度"><p class="small">色温</p><input type="range" value="55" min="0" max="100" aria-label="色温">`,"editor-panel")}
      ${card(`<b>播放速度</b><div class="filters" style="padding-left:0">${["1x","0.5x","0.25x"].map(x=>pill(x,state.coverSpeed===x,"cover-speed",x)).join("")}</div>`,"editor-panel")}`,
    below:`<div class="sticky-action editor-sticky">${btn("保存","save-cover","primary full")}</div>`
  });
},
result(){
  return `<div class="screen result-screen">${topbar("AI 视频剪辑","editor")}<div class="scroll grow content"><div class="result-kicker"><span class="success-mark">${icon("check")}</span><div><span class="eyebrow">创作完成</span><h1>这段回忆已经准备好了</h1></div></div>${card(`${cover(2,"result-cover",`<button class="play" aria-label="播放" aria-pressed="false" data-action="toggle-play">${icon("play_circle")}</button><span class="duration">${clock(state.videoLengthPref)}</span>`)}<h2>周末旅行高光</h2><div class="filters result-tags">${[fmt(state.videoLengthPref),state.stylePref,`${state.selected.length} 素材`].map(x=>`<span class="pill">${escapeHtml(x)}</span>`).join("")}</div>`,"result-feature")}
    ${card(`<div class="row between"><b>AI 剪辑摘要</b><span class="insight-icon">${icon("auto_awesome")}</span></div><p class="small muted">已成功将您的周末旅行高光剪辑为${state.stylePref}短片。节奏采用${state.rhythmPref}风格，配乐情绪为${state.moodPref}。</p>`,"insight-card")}
  </div><div class="content result-actions">${state.savedToAlbum?"":btn(`${icon("download")} 保存到相册`,"save-result","primary full save-action")}<div class="actions">${btn("继续编辑","continue-edit","outline")}${btn(`${icon("refresh")} 重新生成`,"regenerate","outline")}</div></div></div>`;
},
export(){
  return `<div class="screen export-screen">${topbar("导出成功","result",`<button class="icon-btn" aria-label="更多操作" data-action="export-menu">${icon("more_vert")}</button>`)}<div class="scroll grow content center"><div class="export-mark">${icon("check")}</div><h1 class="title">${state.savedToAlbum?"已保存到相册":"已保存你的高光"}</h1><p class="small muted">作品已导出为高清短片，可以随时分享。</p>
    ${card(`${cover(1,"export-cover",``)}<div class="file-row"><div class="file-icon">${icon("movie")}</div><div><b>周末旅行高光_${state.videoLengthPref}s.mp4</b><div class="tiny muted">1080P · ${clock(state.videoLengthPref)} · 124 MB</div></div>${icon("check_circle")}</div>`,"export-file")}
    ${state.savedToAlbum?"":btn(`${icon("download")} 保存到相册`,"download-demo","primary full save-action")} ${btn("完成","done-export","ghost full")}<p class="tiny muted demo-note">演示模式 · AI 分析与导出为模拟效果</p></div></div>`;
},
preferences(){
  const choice=(title,values,key)=>`<h3>${title}</h3><div class="choice-grid">${values.map(x=>`<button class="choice ${state[key]===x?"active":""}" data-action="preference" data-key="${key}" data-value="${x}">${x}</button>`).join("")}</div>`;
  return `<div class="screen">${topbar("创作偏好",previousRoute||state.lastRoute||"profile")}<div class="scroll grow content"><div class="center"><div class="mini-orb" style="margin:auto">${icon("auto_awesome")}</div><h1 class="title">定制您的 AI 创作偏好</h1><p class="small muted">告诉我们您的喜好，AI 将自动定制剪辑风格。</p></div>${choice("视频节奏",["叙事感","平衡","轻缓"],"rhythmPref")}${choice("视觉风格",["电影感","简约","复古"],"stylePref")}<h3>目标视频长度 <span id="preference-length-label" class="small" style="float:right;color:var(--blue)">${state.videoLengthPref}秒</span></h3><input id="preference-length" type="range" min="5" max="60" value="${state.videoLengthPref}" aria-labelledby="preference-length-label">${choice("默认配乐情绪",["欢快","舒缓","史诗"],"moodPref")}</div><div class="sticky-action">${btn(`${icon("check")} 保存偏好设置`,"save-preferences","primary full")}</div></div>`;
},
profile(){
  const themeLabel={system:"跟随系统",light:"浅色",dark:"深色"}[state.theme]||"跟随系统";
  return `<div class="screen profile-screen">
    <div class="scroll grow">
      <header class="account-header">
        <div class="account-avatar">${escapeHtml(state.userInitials||"MX")}</div>
        <div class="grow">
          <h1 class="account-name">${escapeHtml(state.userName)}</h1>
          <p class="small muted">${escapeHtml(state.userEmail)}</p>
        </div>
      </header>
      <div class="content">
        <div class="account-stats">
          <div><b>12</b><span class="tiny muted">作品</span></div>
          <div><b>38</b><span class="tiny muted">高光</span></div>
          <div><b>${reviewDays()}</b><span class="tiny muted">已帮您创作</span></div>
        </div>
        ${card(`<div class="setting-row" data-go="tasks">${icon("video_library")}<span>我的作品</span><small class="muted">查看全部 ›</small></div><div class="setting-row" data-go="preferences">${icon("auto_awesome")}<span>创作偏好</span><small class="muted">${state.stylePref} · ${state.rhythmPref} ›</small></div><div class="setting-row" data-go="settings">${icon("settings")}<span>创作设置</span><small class="muted">通知 · 组件 ›</small></div><div class="setting-row" data-action="clear-cache">${icon("delete_sweep")}<span>清理缓存</span><small class="muted">${state.cacheSize} ›</small></div><div class="setting-row" data-action="open-theme">${icon("contrast")}<span>外观</span><small class="muted">${themeLabel} ›</small></div><div class="setting-row danger-setting" data-action="reset-demo">${icon("restart_alt")}<span>重置演示</span><small class="muted">恢复初始状态 ›</small></div>`,"settings-group")}
        <div class="row between"><h2 class="section-title">最近作品</h2><button class="btn ghost" data-go="tasks">全部</button></div>
        ${worksList()}
      </div>
    </div>
    ${bottomNav("profile")}
  </div>`;
},
onboarding(){
  const s=state.onboardingStep, body=[onboardValue,onboardCases,onboardPrivacy,onboardDirections,onboardAutomation,onboardDone][s]();
  return `<div class="screen"><header class="topbar"><button class="icon-btn" aria-label="返回上一步" data-action="onboard-back">${icon("arrow_back")}</button><progress class="progress-top" max="6" value="${s+1}" aria-label="引导进度"></progress><button class="btn ghost small" data-action="skip-onboard">跳过</button></header><div class="grow scroll">${body}</div><div class="sticky-action">${btn(s===5?"进入 AI 高光助手":s===0?"看看它能做什么":s===4?"启用 AI 高光助手":"继续","onboard-next","primary full")}</div></div>`;
},
studio(){
  const summary=`${state.creationDirections.slice(0,2).join(" · ")||"旅行 Vlog"} · ${fmt(state.videoLengthPref)} · ${state.stylePref} · 提醒 ${state.reminderTime}`;
  return `<div class="screen studio-screen"><header class="homebar"><button class="icon-btn" aria-label="返回相册" data-go="home">${icon("arrow_back")}</button><div class="grow"><b>AI 高光助手</b><div class="tiny muted">让每段回忆都有故事</div></div><button class="icon-btn" aria-label="创作偏好" data-go="preferences">${icon("settings")}</button></header><div class="scroll grow"><div class="content studio-summary"><div class="badge blue-badge">✦ ${escapeHtml(summary)}</div></div>
    <section class="hero tall studio-hero"><img src="${image(23)}" alt=""><div class="shade"></div><div class="hero-copy"><span class="badge">✦ AI MOMENTS</span><h2>把今天的精彩<br>剪成一段故事</h2>${btn(`${icon("auto_awesome")} 开始 AI 创作`,"view-materials","primary full")}</div></section>
    <div class="content studio-content"><div class="row between"><h2 class="section-title">你的高光</h2><button class="btn ghost" data-go="tasks">查看全部</button></div>${card(`<div class="task feature-task" data-go="highlights"><img src="${image(21)}" alt=""><div><b>周末旅行回忆</b><div class="tiny muted">Vlog · ${fmt(state.videoLengthPref)} · 15 个高光</div><progress value="1" max="1"></progress></div>${icon("chevron_right")}</div>`,"highlight-card")}
    <h2 class="section-title">创作工具</h2><div class="actions creation-tools">${card(`<div data-go="picker"><span class="tool-mark">${icon("movie")}</span><h3>自动剪辑</h3><span class="tiny muted">AI 编排故事</span></div>`,"creation-card")}${card(`<div data-go="live"><span class="tool-mark violet">${icon("motion_photos_on")}</span><h3>高光动态照片</h3><span class="tiny muted">定格精彩一刻</span></div>`,"creation-card")}</div></div></div>${bottomNav()}</div>`;
},
highlights(){
  return `<div class="screen">${topbar("AI 高光","home")}<div class="scroll grow content"><h1 class="title">AI 高光已完成</h1><p class="small muted">你的周末旅行回忆已准备好分享。</p>${card(`<b style="color:var(--blue)">已生成 Vlog</b>${cover(23,"",`<button class="play" aria-label="播放" aria-pressed="false" data-action="toggle-play">${icon("play_circle")}</button>`)}<div class="row between" style="margin-top:10px"><div><b>周末旅行 Vlog</b><div class="tiny muted">1080P · ${clock(state.videoLengthPref)}</div></div><button class="icon-btn" aria-label="继续编辑" data-go="editor">${icon("edit")}</button><button class="icon-btn" aria-label="保存作品" data-go="result">${icon("download")}</button></div>`)}
    <div class="row between"><h3>高光动态照片</h3><button class="btn ghost" data-go="live">查看全部</button></div><div class="actions">${cover(21,"",`<button class="cover-hit" aria-label="查看高光动态照片" data-go="liveDetail"></button>`)}${cover(22,"",`<button class="cover-hit" aria-label="查看高光动态照片" data-go="liveDetail"></button>`)}</div>
    ${card(`<b>处理摘要</b><div class="summary"><span>扫描照片</span><b>142</b></div><div class="summary"><span>扫描视频</span><b>38</b></div><div class="summary"><span>选中高光</span><b style="color:var(--blue)">15</b></div>`)}
    ${card(`<b>${icon("auto_awesome")} AI 剪辑决策</b><p class="small muted">优先保留了人物互动与日落镜头，并根据情绪变化匹配了背景音乐节奏。</p>`)}<div class="actions">${btn("继续编辑","continue-edit","outline")}${btn("保存全部","save-result")}</div></div></div>`;
},
live(){
  const filters=["全部 (42)","婚礼幸福","夏日旅行","极限运动"], shown=state.liveFilter===filters[0]?media:media.filter(x=>x.category===state.liveFilter);
  return `<div class="screen">${topbar("AI 视频剪辑",previousRoute||state.lastRoute)}<div class="content row between"><div><h1 class="title">AI 高光动态照片</h1><span class="small muted">智能生成主题回忆</span></div>${icon("motion_photos_on")}</div><div class="filters">${filters.map(x=>pill(x,state.liveFilter===x,"live-filter")).join("")}</div><div class="scroll grow content">${shown.length?`<div class="live-grid">${shown.map(m=>cover(m.id,"",`<button class="cover-hit" aria-label="查看高光动态照片" data-go="liveDetail"></button><span class="badge" style="position:absolute;top:8px;left:8px;background:#fffd">AI 精选</span><b style="position:absolute;left:10px;bottom:10px;color:#fff">${["梦幻婚礼","东京夜行","巴厘岛假日","毛孩子时光","极限冲浪"][m.id%5]}</b>`)).join("")}</div>`:emptyState("motion_photos_off","这个主题还没有动态照片","添加更多素材后，AI 会自动生成。",btn("添加素材","view-materials","outline"))}</div><button class="btn primary" aria-label="添加素材" data-go="picker" style="position:absolute;right:22px;bottom:22px;width:54px;height:54px;padding:0">${icon("add")}</button></div>`;
},
liveDetail(){
  return `<div class="screen white">${topbar("动态照片","live")}${cover(1,"grow",`<button class="play" aria-label="播放" aria-pressed="false" data-action="toggle-play">${icon("play_arrow")}</button><span style="position:absolute;right:14px;top:14px;color:#fff">${icon("motion_photos_on")}</span>`)}<div class="content"><h1 class="title">山顶日落</h1><p class="small muted">动态照片 · 3 秒 · AI 精选</p><div class="actions">${btn("分享","share","outline")}<button class="btn primary" data-go="cover">编辑封面</button></div></div></div>`;
},
tasks(){
  const content=state.taskTab==="高光时刻"
    ?worksList()
    :state.taskTab==="Live 图"
      ?emptyState("motion_photos_off","还没有 Live 图作品","从高光动态照片中保存的作品会显示在这里。",btn("去看看","view-materials","outline"))
      :emptyState("drafts","还没有草稿","开始创作后，未完成的项目会自动保存在这里。",btn("开始创作","view-materials","primary"));
  return `<div class="screen">${topbar("作品中心","profile")}<div class="content"><h1 class="title">作品 / 任务中心</h1></div><div class="tabs" role="tablist" aria-label="作品分类">${["高光时刻","Live 图","草稿"].map(x=>`<button class="tab ${state.taskTab===x?"active":""}" role="tab" aria-selected="${state.taskTab===x}" data-action="task-tab" data-value="${x}">${x}</button>`).join("")}</div><div class="scroll grow content">
    ${content}
  </div></div>`;
}
};

function onboardValue(){ return `<div class="center content"><div class="onboard-media">${cover(13,"",`<div class="play">${icon("auto_awesome")}</div>`)}</div><h1 class="title">让相册里的高光<br>自己浮现</h1><p class="small muted">AI 会在你空闲时发现珍贵瞬间，自动整理成 Vlog、旅行回忆和高光动态照片。</p><div class="filters" style="justify-content:center">${["自动整理","后台生成","隐私优先"].map(x=>`<span class="pill blue-badge">${x}</span>`).join("")}</div></div>`; }
function onboardCases(){ const cases={"旅行 Vlog":[23,"周末海边 Vlog","28 段素材 → 42 秒高光视频"],"日常高光":[21,"日常碎片集锦","18 段素材 → 35 秒日常短片"],"运动集锦":[22,"运动高光瞬间","12 段素材 → 28 秒运动集锦"]},current=cases[state.caseCategory]||cases["旅行 Vlog"]; return `<div class="content center"><h1 class="title">一组普通素材，<br>可以变成什么？</h1><p class="small muted">从原始片段到完整故事，AI 自动完成挑选、编排与卡点。</p>${card(`${cover(current[0],"",`<button class="play" aria-label="播放案例" data-action="case-preview">${icon("play_circle")}</button>`)}<h3>${current[1]}</h3><span class="tiny muted">${current[2]}</span>`)}<div class="filters">${Object.keys(cases).map(x=>pill(x,state.caseCategory===x,"case-category")).join("")}</div></div>`; }
function onboardPrivacy(){ return `<div class="content center"><div class="mini-orb" style="margin:15px auto">${icon("lock")}</div><h1 class="title">隐私与信任</h1><p class="small muted">你的回忆属于你。选择视频的处理方式。</p>${card(`<div class="row gap">${icon("phone_android")}<div style="text-align:left"><b>优先本地处理</b><p class="small muted">只要设备能力允许，AI 会直接在本机完成。</p></div></div>`)}${card(`<div class="row gap">${icon("cloud")}<div style="text-align:left"><b>云端辅助需要授权</b><p class="small muted">复杂渲染可使用安全云处理，并且随时可以关闭。</p></div></div>`)}<label class="radio"><input type="radio" name="cloud" ${state.cloudAssist?"checked":""} data-action="cloud" data-value="true">允许云端辅助（推荐）</label><label class="radio"><input type="radio" name="cloud" ${!state.cloudAssist?"checked":""} data-action="cloud" data-value="false">仅本地处理</label></div>`; }
function onboardDirections(){ const dirs=["旅行 Vlog","日常回忆","电影短片","运动集锦","高光动态照片"]; return `<div class="content"><h1 class="title">你通常喜欢创作什么？</h1><p class="small muted">选择喜欢的方向，AI 会为你定制推荐。</p><div class="direction-grid">${dirs.map((x,i)=>`<button class="direction ${state.creationDirections.includes(x)?"active":""}" data-action="direction" data-value="${x}"><img src="${image(10+i)}" alt=""><b>${x}</b></button>`).join("")}</div></div>`; }
function onboardAutomation(){ return `<div class="content"><h1 class="title">自动生成与提醒</h1><p class="small muted">设置偏好，让 AI 高光助手在后台安静工作。</p>${card(`<b>后台处理</b><div class="setting-row"><span class="grow">夜间处理<br><small class="muted">在睡眠时优化电量并运行</small></span><button type="button" class="switch ${state.autoAtNight?"on":""}" role="switch" aria-label="夜间处理" aria-checked="${state.autoAtNight}" data-action="toggle-key" data-key="autoAtNight"></button></div><div class="setting-row"><span class="grow">充电时处理<br><small class="muted">仅在连接电源时运行密集任务</small></span><button type="button" class="switch ${state.onlyWhenCharging?"on":""}" role="switch" aria-label="充电时处理" aria-checked="${state.onlyWhenCharging}" data-action="toggle-key" data-key="onlyWhenCharging"></button></div>`)}${card(`<b>回顾范围</b><div class="filters" style="padding-left:0">${["最近 3 天","最近 7 天"].map(x=>pill(x,state.reviewRange===x,"review-range")).join("")}</div>`)}${card(`<b>提醒时间</b><input id="reminder-time" type="time" value="${state.reminderTime}" style="width:100%;margin-top:14px;font-size:28px;text-align:center;border:0;color:var(--blue)">`)}</div>`; }
function onboardDone(){ return `<div class="content center" style="padding-top:80px"><div class="orb" style="margin:auto">${icon("auto_awesome")}</div><h1 class="title">AI 高光助手已开启</h1><p class="small muted">接下来它会在合适的时间整理相册。新的高光准备好后，你会收到提醒。</p>${card(`${icon("schedule")} 首次回顾预计在明天 ${state.reminderTime}<p class="tiny muted">${state.creationDirections.join(" · ")} · ${fmt(state.videoLengthPref)} · ${state.stylePref}</p>`)}</div>`; }
