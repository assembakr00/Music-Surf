const canvas = document.querySelector("#game");
const ctx = canvas.getContext("2d");
const fileInput = document.querySelector("#music-file");
const startButton = document.querySelector("#start-button");
const musicName = document.querySelector("#music-name");
const menu = document.querySelector(".menu");

let musicUrl = null;

function resize() {
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
}

function draw() {
  ctx.fillStyle = "#10131a";
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  requestAnimationFrame(draw);
}

fileInput.addEventListener("change", () => {
  const file = fileInput.files[0];
  if (!file) return;

  if (musicUrl) URL.revokeObjectURL(musicUrl);
  musicUrl = URL.createObjectURL(file);
  musicName.textContent = file.name;
  startButton.disabled = false;
});

startButton.addEventListener("click", () => {
  if (!musicUrl) return;
  menu.hidden = true;
});

window.addEventListener("resize", resize);
resize();
draw();