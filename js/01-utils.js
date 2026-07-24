/* 01-utils — DOM helpers, formatting, motion math */
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const icon = name => `<span class="material-icons-round" aria-hidden="true">${name}</span>`;
const escapeHtml = value => String(value ?? "").replace(/[&<>"']/g, char => ({
  "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"
}[char]));
const image = n => `https://picsum.photos/seed/ai-moments-${n}/900/700`;
const fmt = s => s < 60 ? `${s}秒` : `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
const clock = s => `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
const clamp = (n, min, max) => Math.max(min, Math.min(max, n));
function projectVelocity(velocity, decelerationRate = 0.998) {
  return (velocity / 1000) * decelerationRate / (1 - decelerationRate);
}
function rubberBand(distance, dimension, constant = 0.55) {
  const value = Math.max(0, Number(distance) || 0);
  const size = Math.max(1, Number(dimension) || 1);
  return (value * size * constant) / (size + constant * value);
}
function haptic(pattern = 10) {
  try {
    if ("vibrate" in navigator) navigator.vibrate(pattern);
  } catch {}
}

const motionFrames = new WeakMap();
function cancelMotion(el) {
  const frame = motionFrames.get(el);
  if (frame) cancelAnimationFrame(frame);
  motionFrames.delete(el);
}
function currentTranslateY(el) {
  const transform = getComputedStyle(el).transform;
  if (!transform || transform === "none") return 0;
  try { return new DOMMatrixReadOnly(transform).m42; }
  catch {
    const values = transform.match(/matrix(?:3d)?\(([^)]+)\)/)?.[1].split(",").map(Number) || [];
    return values.length === 16 ? values[13] || 0 : values[5] || 0;
  }
}
function springTranslateY(el, target, {
  from = currentTranslateY(el),
  velocity = 0,
  response = 0.34,
  damping = 0.86,
  onComplete
} = {}) {
  cancelMotion(el);
  el.style.transition = "none";
  if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) {
    el.style.transform = `translateY(${target}px)`;
    onComplete?.();
    return;
  }

  let position = from;
  let speed = velocity;
  let previous = performance.now();
  const omega = (Math.PI * 2) / Math.max(0.12, response);
  el.style.willChange = "transform";

  const tick = now => {
    const dt = Math.min(0.032, Math.max(0.001, (now - previous) / 1000));
    previous = now;
    const acceleration = -2 * damping * omega * speed - omega * omega * (position - target);
    speed += acceleration * dt;
    position += speed * dt;
    el.style.transform = `translateY(${position}px)`;
    if (Math.abs(position - target) < 0.5 && Math.abs(speed) < 3) {
      el.style.transform = `translateY(${target}px)`;
      el.style.willChange = "";
      motionFrames.delete(el);
      onComplete?.();
      return;
    }
    motionFrames.set(el, requestAnimationFrame(tick));
  };
  motionFrames.set(el, requestAnimationFrame(tick));
}
function paintRange(el){
  if(!el || el.type!=="range") return;
  const min=Number(el.min||0);
  const max=Number(el.max||100);
  const value=Number(el.value||min);
  const progress=max===min?0:((value-min)/(max-min))*100;
  el.style.setProperty("--range-progress", `${clamp(progress,0,100)}%`);
}
function paintRanges(root=document){
  $$("input[type=range]", root).forEach(paintRange);
}

const transparentMediaPixel="data:image/gif;base64,R0lGODlhAQABAAD/ACwAAAAAAQABAAACADs=";
function enhanceMedia(root=document){
  $$("img",root).forEach(img=>{
    if(img.dataset.mediaEnhanced) return;
    img.dataset.mediaEnhanced="true";
    img.classList.add("media-loading");
    const ready=()=>{
      img.classList.remove("media-loading");
      if(!img.dataset.mediaFailed) img.classList.add("media-ready");
    };
    const failed=()=>{
      if(img.dataset.mediaFailed) return;
      img.dataset.mediaFailed="true";
      img.style.opacity="";
      img.classList.remove("media-loading","media-ready");
      img.classList.add("media-failed");
      img.src=transparentMediaPixel;
    };
    img.addEventListener("load",ready);
    img.addEventListener("error",failed);
    if(img.complete) img.naturalWidth>0?ready():failed();
  });
}

let releaseScrollEdges=()=>{};
function bindScrollEdges(root=document){
  releaseScrollEdges();
  const bindings=[];
  $$(".screen",root).forEach(screen=>{
    const scroller=$(":scope > .scroll",screen);
    if(!scroller) return;
    const bar=$(":scope > .topbar, :scope > .homebar",screen);
    if(bar&&!$(".scroll-edge-indicator",bar)){
      bar.insertAdjacentHTML("beforeend",'<span class="scroll-edge-indicator" aria-hidden="true"></span>');
    }
    const update=()=>screen.classList.toggle("has-scroll-edge",Math.max(scroller.scrollTop,window.scrollY)>2);
    scroller.addEventListener("scroll",update,{passive:true});
    window.addEventListener("scroll",update,{passive:true});
    bindings.push(()=>scroller.removeEventListener("scroll",update),()=>window.removeEventListener("scroll",update));
    update();
  });
  releaseScrollEdges=()=>bindings.splice(0).forEach(remove=>remove());
}
