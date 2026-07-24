/* 02-data — static media catalog and default app state */
const media = [
  {id:1,day:"Today",video:true,duration:"0:15",category:"夏日旅行"},
  {id:2,day:"Today",category:"夏日旅行"},{id:3,day:"Today",video:true,duration:"1:04",category:"婚礼幸福"},
  {id:4,day:"Today",category:"夏日旅行"},{id:5,day:"Today",category:"极限运动"},
  {id:6,day:"Today",video:true,duration:"0:30",category:"极限运动"},
  {id:7,day:"Yesterday",category:"婚礼幸福"},{id:8,day:"Yesterday",category:"婚礼幸福"},
  {id:9,day:"Yesterday",video:true,duration:"0:38",category:"夏日旅行"}
];
const processingQuips = [
  [
    "正在把散落的回忆请到同一张桌子上……",
    "照片很多，AI 已经开始认真翻相册了。",
    "正在按时间排队，请昨天不要插队。",
    "找到几张被遗忘的照片，它们看起来有点委屈。",
    "截图和表情包正在等待人工复核。"
  ],
  [
    "AI 正在认人，放心，它不会把你和路灯搞混。",
    "正在研究这是日落，还是你忘了调白平衡。",
    "检测到笑脸，今日快乐指数正在上升。",
    "正在确认地点……看起来很适合发朋友圈。",
    "熟悉面孔已到场，主角自动就位。"
  ],
  [
    "正在淘汰手抖、眨眼，以及镜头盖没打开的艺术作品。",
    "AI 正在挑片，审美压力突然有点大。",
    "正在寻找那个随手一拍、却很电影的瞬间。",
    "已发现几个高光，正在努力忍住不剧透。",
    "模糊照片正在接受最后一次申诉。"
  ],
  [
    "故事线正在组装，主角当然还是你。",
    "正在寻找开场、高潮，以及一个不尴尬的结尾。",
    "AI 导演已上线，目前还没有要求重拍。",
    "正在调整节奏，让回忆看起来像一部电影。",
    "镜头正在排座位，精彩片段优先靠前。"
  ],
  [
    "最后一点魔法正在渲染，请先别把页面关掉。",
    "快好了，这次不是软件常说的那种“快好了”。",
    "正在抛光最后几个画面。",
    "预览正在路上，堵车但没有迷路。",
    "最后一帧正在化妆，马上出来见你。"
  ]
];
const processingWaitQuips = [
  "好作品需要一点时间，泡面也是。",
  "风扇已经开始提供气氛组服务。",
  "可以眨眼，但请不要刷新页面。",
  "AI 还在努力，没有偷偷去摸鱼。",
  "你的回忆有点精彩，处理时间忍不住多了一点。",
  "进度条正在前进，只是它比较注重仪态。",
  "正在计算，同时假装自己非常冷静。",
  "我们没有卡住，只是在精雕细琢。",
  "再等一下，好故事不喜欢被催。",
  "如果等待是一门艺术，你现在已经入门了。"
];
const defaults = {
  stateVersion:3,
  theme:"system",
  lastRoute:"home",
  undoSnapshot:null,
  processingStartedAt:null,
  captionUndoHistory:[],
  captionRedoHistory:[],
  selected:[], permissionGranted:true, preferenceDone:true, savedToAlbum:false, processing:0, mediaFilter:"全部素材",
  liveFilter:"全部 (42)", editorVersion:3, taskProgress:100, chosenMusic:"午夜都市节奏",
  originalVolume:20, musicVolume:100,
  assistantExpanded:false, assistantSide:"right", assistantY:0.52, onboardingStep:0, highlightAssistantEnabled:true, showNextDayReminder:true,
  loggedIn:true, userName:"Monica Xuan", userEmail:"monicax@petalmail.com", userInitials:"MX",
  cloudAssist:true, autoAtNight:true, onlyWhenCharging:true, reviewRange:"最近 7 天", reminderTime:"20:00",
  notifyPrefs:["横幅","震动"], widgetPrefs:["最近灵感","今日高光"], cacheSize:"1.2 GB",
  videoLengthPref:8, rhythmPref:"叙事感", stylePref:"电影感", moodPref:"舒缓",
  creationDirections:["旅行 Vlog","日常回忆"], timelineOrder:[1,2,3,4],
  taskTab:"高光时刻", caseCategory:"旅行 Vlog", coverSpeed:"1x", coverFrame:1,
  chatMessages:[{me:false,text:"可以告诉我你想怎样调整这支视频。"}],
  captions:[
    {time:"00:00",text:"欢迎来到我的山野旅行，今天我们将深入探索这片宁静的森林。"},
    {time:"00:12",text:"当金色阳光穿过树梢，我们遇见了旅途中最动人的风景。"},
    {time:"00:24",text:"记录每一个真实瞬间，让回忆在画面里继续流动。"}
  ]
};
