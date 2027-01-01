// 通信対戦で許可された公式配信元を使用し、ゲームの更新もそちらに合わせる。
const game = new URL("https://haseatsu114514-dot.github.io/shisha-game/remake/versus.html");
const frame = document.querySelector("iframe");
const options = new URLSearchParams(location.search);
for (const key of ["title", "look", "v"]) {
  if (options.has(key)) game.searchParams.set(key, options.get(key));
}
function openGame() {
  game.hash = /^#(room|ghost)=/i.test(location.hash) ? location.hash : "";
  frame.src = game.href;
}
openGame();
window.addEventListener("hashchange", openGame);
