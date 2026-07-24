/* 04-router — hash routing and back navigation */
let routeMotionDirection="forward";
function route(){ return (location.hash.slice(1) || "home").split("?")[0]; }
function go(name,direction="forward"){
  if(name===route()){ render(); return; }
  routeMotionDirection=direction;
  previousRoute=route();
  state.lastRoute=previousRoute;
  saveSoon();
  location.hash=name;
}
function back(fallback="home"){
  routeMotionDirection="back";
  const target=previousRoute||state.lastRoute||fallback;
  if(history.length>1) history.back();
  else go(target||fallback,"back");
}
