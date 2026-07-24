/* 03-state — normalize, persist, and mutate app state */
function normalizeState(raw){
  const source=raw&&typeof raw==="object"?raw:{};
  const next={...structuredClone(defaults),...source,stateVersion:defaults.stateVersion};
  const arrayKeys=["selected","notifyPrefs","widgetPrefs","creationDirections","timelineOrder"];
  arrayKeys.forEach(key=>{if(!Array.isArray(next[key]))next[key]=structuredClone(defaults[key])});
  next.selected=next.selected.map(Number).filter(id=>media.some(item=>item.id===id));
  next.timelineOrder=next.timelineOrder.map(Number).filter((id,index,arr)=>[1,2,3,4].includes(id)&&arr.indexOf(id)===index);
  if(next.timelineOrder.length!==4)next.timelineOrder=[...defaults.timelineOrder];
  next.captions=Array.isArray(source.captions)&&source.captions.length
    ? source.captions.slice(0,50).map((caption,index)=>({
        time:String(caption?.time??defaults.captions[index]?.time??"00:00"),
        text:String(caption?.text??defaults.captions[index]?.text??"")
      }))
    : structuredClone(defaults.captions);
  next.chatMessages=Array.isArray(source.chatMessages)&&source.chatMessages.length
    ? source.chatMessages.slice(-50).map(message=>({me:Boolean(message?.me),text:String(message?.text??"")}))
    : structuredClone(defaults.chatMessages);
  const allowed={
    theme:["light","dark","system"],
    reviewRange:["最近 3 天","最近 7 天"],
    taskTab:["高光时刻","Live 图","草稿"],
    caseCategory:["旅行 Vlog","日常高光","运动集锦"],
    coverSpeed:["1x","0.5x","0.25x"],
    assistantSide:["left","right"],
    mediaFilter:["全部素材","视频","照片","相册"],
    liveFilter:["全部 (42)","婚礼幸福","夏日旅行","极限运动"],
    chosenMusic:["午夜都市节奏","风经过山谷","夏日公路","温柔时光"],
    rhythmPref:["叙事感","平衡","轻缓"],
    stylePref:["电影感","简约","复古"],
    moodPref:["欢快","舒缓","史诗"]
  };
  Object.entries(allowed).forEach(([key,values])=>{if(!values.includes(next[key]))next[key]=defaults[key]});
  next.notifyPrefs=next.notifyPrefs.filter(value=>["横幅","震动"].includes(value));
  next.widgetPrefs=next.widgetPrefs.filter(value=>["最近灵感","今日高光","处理进度"].includes(value));
  next.creationDirections=next.creationDirections.filter(value=>["旅行 Vlog","日常回忆","电影短片","运动集锦","高光动态照片"].includes(value));
  if(!next.creationDirections.length)next.creationDirections=[...defaults.creationDirections];
  next.savedToAlbum=Boolean(next.savedToAlbum);
  next.processing=Math.max(0,Math.min(1,Number(next.processing)||0));
  next.videoLengthPref=Math.max(5,Math.min(60,Number(next.videoLengthPref)||defaults.videoLengthPref));
  const clampVolume=value=>{
    const n=Number(value);
    return Number.isFinite(n)?Math.max(0,Math.min(100,Math.round(n))):null;
  };
  next.originalVolume=clampVolume(next.originalVolume)??defaults.originalVolume;
  next.musicVolume=clampVolume(next.musicVolume)??defaults.musicVolume;
  const taskProgress=Number(next.taskProgress);
  next.taskProgress=Number.isFinite(taskProgress)?Math.max(0,Math.min(100,taskProgress)):defaults.taskProgress;
  next.editorVersion=[1,2,3].includes(Number(next.editorVersion))?Number(next.editorVersion):defaults.editorVersion;
  next.coverFrame=[1,2,3,4,5,6].includes(Number(next.coverFrame))?Number(next.coverFrame):defaults.coverFrame;
  const assistantY=Number(next.assistantY);
  next.assistantY=Number.isFinite(assistantY)?Math.max(0,Math.min(1,assistantY)):defaults.assistantY;
  next.reminderTime=/^\d{2}:\d{2}$/.test(String(next.reminderTime))?String(next.reminderTime):defaults.reminderTime;
  next.cacheSize=["1.2 GB","0 MB"].includes(next.cacheSize)?next.cacheSize:defaults.cacheSize;
  next.lastRoute=typeof next.lastRoute==="string"&&next.lastRoute?String(next.lastRoute).split("?")[0]:defaults.lastRoute;
  if(next.undoSnapshot!=null&&typeof next.undoSnapshot!=="object")next.undoSnapshot=null;
  const startedAt=Number(next.processingStartedAt);
  next.processingStartedAt=Number.isFinite(startedAt)&&startedAt>0?startedAt:null;
  const normalizeCaptionHistory=list=>Array.isArray(list)
    ? list.slice(-20).map(item=>({
        index:Math.max(0,Number(item?.index)||0),
        before:String(item?.before??""),
        after:String(item?.after??"")
      }))
    : [];
  next.captionUndoHistory=normalizeCaptionHistory(next.captionUndoHistory);
  next.captionRedoHistory=normalizeCaptionHistory(next.captionRedoHistory);
  next.loggedIn=true;
  next.userName=defaults.userName;
  next.userEmail=defaults.userEmail;
  next.userInitials=defaults.userInitials;
  return next;
}
let storedState={};
try { storedState=JSON.parse(localStorage.getItem("moments-state")||"{}"); } catch {}
let state=normalizeState(storedState);
let cleanup = () => {};
let previousRoute = state.lastRoute || "home";
let renderedRoute = null;
let saveTimer=null;

function pushCaptionUndo(change){
  state.captionUndoHistory.push(change);
  if(state.captionUndoHistory.length>20) state.captionUndoHistory.shift();
  state.captionRedoHistory.length=0;
}
function popCaptionUndo(){
  const change=state.captionUndoHistory.pop();
  if(!change) return null;
  state.captionRedoHistory.push(change);
  if(state.captionRedoHistory.length>20) state.captionRedoHistory.shift();
  return change;
}
function popCaptionRedo(){
  const change=state.captionRedoHistory.pop();
  if(!change) return null;
  state.captionUndoHistory.push(change);
  if(state.captionUndoHistory.length>20) state.captionUndoHistory.shift();
  return change;
}

function save(){
  clearTimeout(saveTimer);
  saveTimer=null;
  try { localStorage.setItem("moments-state",JSON.stringify(state)); }
  catch (error) { console.warn("无法保存本地状态",error); }
}
function saveSoon(delay=400){
  clearTimeout(saveTimer);
  saveTimer=setTimeout(save,delay);
}
function update(patch, rerender=true){ Object.assign(state, patch); save(); if(rerender) render(); }
