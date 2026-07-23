/* 01-utils — DOM helpers, formatting, motion math */
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const icon = name => `<span class="material-icons-round">${name}</span>`;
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
