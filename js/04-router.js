/* 04-router — hash routing and back navigation */
let routeMotionDirection="forward";
let routeViewTransitionActive=false;
let sharedTransitionMediaId=null;
let sharedTransitionSource=null;
function route(){ return (location.hash.slice(1) || "home").split("?")[0]; }
function motionReduced(){ return window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches; }
function prepareSharedMediaTransition(source,id){
  if(!source||!document.startViewTransition||motionReduced())return;
  sharedTransitionMediaId=Number(id);
  sharedTransitionSource=source.closest?.("[data-media-id]")||source;
  sharedTransitionSource.style.viewTransitionName="shared-media";
}
function applySharedTransitionTarget(){
  if(sharedTransitionMediaId==null)return;
  const target=$(`[data-media-id="${sharedTransitionMediaId}"]`);
  if(target)target.style.viewTransitionName="shared-media";
}
function clearSharedTransition(){
  sharedTransitionSource?.style.removeProperty("view-transition-name");
  if(sharedTransitionMediaId!=null){
    $$(`[data-media-id="${sharedTransitionMediaId}"]`).forEach(el=>el.style.removeProperty("view-transition-name"));
  }
  sharedTransitionMediaId=null;
  sharedTransitionSource=null;
}
function go(name,direction="forward"){
  if(name===route()){ render(); return; }
  routeMotionDirection=direction;
  previousRoute=route();
  state.lastRoute=previousRoute;
  saveSoon();
  const editorRoutes=["editor","music","captions","aiChat","versions","cover","result"];
  const sharedPreview=editorRoutes.includes(route())&&editorRoutes.includes(name);
  const useViewTransition=document.startViewTransition&&!motionReduced()&&(sharedTransitionMediaId!=null||sharedPreview);
  if(!useViewTransition){
    clearSharedTransition();
    location.hash=name;
    return;
  }
  routeViewTransitionActive=true;
  const transition=document.startViewTransition(()=>{
    history.pushState({route:name},"",`#${name}`);
    render();
  });
  transition.finished.finally(()=>{
    routeViewTransitionActive=false;
    routeMotionDirection="forward";
    clearSharedTransition();
  });
}
function back(fallback="home"){
  routeMotionDirection="back";
  const target=previousRoute||state.lastRoute||fallback;
  if(history.length>1) history.back();
  else go(target||fallback,"back");
}
