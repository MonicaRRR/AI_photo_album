/* 02-data — static media catalog and default app state */
const media = [
  {id:1,day:"Today",video:true,duration:"0:15",category:"夏日旅行"},
  {id:2,day:"Today",category:"夏日旅行"},{id:3,day:"Today",video:true,duration:"1:04",category:"婚礼幸福"},
  {id:4,day:"Today",category:"夏日旅行"},{id:5,day:"Today",category:"极限运动"},
  {id:6,day:"Today",video:true,duration:"0:30",category:"极限运动"},
  {id:7,day:"Yesterday",category:"婚礼幸福"},{id:8,day:"Yesterday",category:"婚礼幸福"},
  {id:9,day:"Yesterday",video:true,duration:"0:38",category:"夏日旅行"}
];
const defaults = {
  stateVersion:3,
  theme:"system",
  lastRoute:"home",
  undoSnapshot:null,
  processingStartedAt:null,
  captionUndoHistory:[],
  captionRedoHistory:[],
  selected:[], permissionGranted:true, preferenceDone:true, processing:0, mediaFilter:"全部素材",
  liveFilter:"全部 (42)", editorVersion:3, taskProgress:100, chosenMusic:"午夜都市节奏",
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
