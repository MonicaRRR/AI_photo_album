/* 04-router — hash routing and back navigation */
function route(){ return (location.hash.slice(1) || "home").split("?")[0]; }
function go(name){
  if(name===route()){ render(); return; }
  previousRoute=route();
  state.lastRoute=previousRoute;
  saveSoon();
  location.hash=name;
}
function back(fallback="home"){
  const target=previousRoute||state.lastRoute||fallback;
  if(history.length>1) history.back();
  else go(target||fallback);
}
