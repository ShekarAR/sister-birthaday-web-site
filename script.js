// ===== Your photos (put them in the images folder) =====
const PHOTOS = [1, 2, 3, 4, 5, 6, 7, 8, 9].map(n => `images/photo${n}.jpg`);
const SPEED = 12; // degrees per second
const RADIUS = 1.8; // ring size, in card widths

const gallery = document.getElementById("gallery");
const stage = document.getElementById("stage");
const ring = document.getElementById("ring");
const playButton = document.getElementById("play");
const centerPhoto = document.getElementById("center-photo-img");
const step = 360 / PHOTOS.length;

let angle = 0;        // where the ring is now
let target = null;    // where Previous/Next wants it to go
let playing = !matchMedia("(prefers-reduced-motion: reduce)").matches;
let dragX = null;     // last pointer position while dragging
let frame = null;
let lastTime = 0;
let centerPhotoIndex = 0;
let centerPhotoTimer = null;

function createCards() {
  return PHOTOS.map((src, i) => {
    const card = document.createElement("figure");
    card.className = "card";
    card.style.transform = `rotateY(${i * step}deg) translateZ(calc(var(--w) * ${RADIUS}))`;
    const img = document.createElement("img");
    img.src = src;
    img.alt = `Birthday memory ${i + 1}`;
    card.appendChild(img);
    ring.appendChild(card);
    return card;
  });
}

function createStars(count) {
  const box = document.getElementById("stars");
  for (let i = 0; i < count; i++) {
    const star = document.createElement("i");
    const size = 1 + Math.random() * 3;
    star.style.cssText = `left:${Math.random() * 100}%;top:${Math.random() * 100}%;width:${size}px;height:${size}px;animation-delay:-${Math.random() * 6}s`;
    box.appendChild(star);
  }
}

// Turn the ring and make the front card the brightest
function render() {
  // pull the ring back so the front card sits at screen depth
  ring.style.transform = `translateZ(calc(var(--w) * -${RADIUS})) rotateY(${angle}deg)`;
  cards.forEach((card, i) => {
    // how far this card is from the front, counted in cards (0 = centre)
    const turn = (((angle + i * step) % 360) + 540) % 360 - 180;
    const away = Math.abs(turn) / step;
    // Keep the full 3D photo ring visible, with the front cards clearer.
    const front = Math.min(Math.max((1.8 - away) / 1.8, 0), 1);
    card.style.opacity = 0.48 + 0.52 * front;
    card.style.filter = `brightness(${0.62 + 0.38 * front})`;

  });
}

// The loop only runs while something is moving
function tick(time) {
  const seconds = Math.min((time - lastTime) / 1000, 0.05);
  lastTime = time;
  if (target !== null) {
    angle += (target - angle) * Math.min(seconds * 8, 1);
    if (Math.abs(target - angle) < 0.1) { angle = target; target = null; }
  } else if (playing && dragX === null) {
    angle += SPEED * seconds;
  }
  render();
  const moving = target !== null || (playing && dragX === null);
  frame = moving && !gallery.hidden ? requestAnimationFrame(tick) : null;
}

function start() {
  if (frame === null) {
    lastTime = performance.now();
    frame = requestAnimationFrame(tick);
  }
}

function move(direction) {
  const from = target === null ? angle : target;
  target = (Math.round(from / step) + direction) * step;
  setPlaying(false);
  start();
}

function setPlaying(value) {
  playing = value;
  playButton.textContent = playing ? "Pause" : "Play";
  if (playing) { target = null; start(); }
}

// Mouse and touch dragging
stage.addEventListener("pointerdown", e => {
  dragX = e.clientX;
  target = null;
  stage.setPointerCapture(e.pointerId);
});
stage.addEventListener("pointermove", e => {
  if (dragX === null) return;
  angle += (e.clientX - dragX) * 0.35;
  dragX = e.clientX;
  render();
});
["pointerup", "pointercancel"].forEach(name =>
  stage.addEventListener(name, () => { dragX = null; if (playing) start(); else snap(); })
);

document.getElementById("prev").onclick = () => move(1);
document.getElementById("next").onclick = () => move(-1);
playButton.onclick = () => {
  setPlaying(!playing);
  if (!playing) snap();
};

// settle on the nearest photo
function snap() {
  target = Math.round(angle / step) * step;
  start();
}
addEventListener("keydown", e => {
  if (gallery.hidden) return;
  if (e.key === "ArrowLeft") move(1);
  if (e.key === "ArrowRight") move(-1);
});

const cards = createCards();
createStars(60);
setPlaying(playing);
render();

// ===== Screens =====
function startCenterPhotoCycle() {
  if (centerPhotoTimer !== null) return;
  centerPhotoTimer = setInterval(() => {
    centerPhotoIndex = (centerPhotoIndex + 1) % PHOTOS.length;
    centerPhoto.classList.add("changing");
    setTimeout(() => {
      centerPhoto.src = PHOTOS[centerPhotoIndex];
      centerPhoto.classList.remove("changing");
    }, 110);
  }, 420); // faster centre-photo change, independent of the orbit speed
}

function stopCenterPhotoCycle() {
  if (centerPhotoTimer !== null) {
    clearInterval(centerPhotoTimer);
    centerPhotoTimer = null;
  }
}

function show(id) {
  document.querySelectorAll(".screen").forEach(s => s.hidden = s.id !== id);
  if (id === "gallery") {
    start();
    startCenterPhotoCycle();
  } else {
    stopCenterPhotoCycle();
  }
}
document.querySelectorAll("[data-go]").forEach(b => b.onclick = () => show(b.dataset.go));
document.getElementById("box").onclick = () => show("wishes");

// ===== Wish letter (never saved or sent anywhere) =====
document.getElementById("send").onclick = () => {
  const text = document.getElementById("text");
  const status = document.getElementById("status");
  const button = document.getElementById("send");
  if (!text.value.trim()) {
    status.textContent = "Write your wish first 💫";
    return;
  }
  button.hidden = true;
  status.textContent = "";
  document.getElementById("envelope").classList.add("closed");
  setTimeout(() => document.getElementById("envelope").classList.add("fly"), 900);
  setTimeout(() => {
    text.value = "";
    status.textContent = "Your wish is with the stars now ✨";
    fireworks();
    // the fireworks last about 4 seconds; stop the song 10 seconds after that
    setTimeout(() => song.pause(), 4200 + 10000);
  }, 3000);
};

// Show the writing box only after she taps the button
document.getElementById("write").onclick = e => {
  e.target.hidden = true;
  document.getElementById("envelope").hidden = false;
  document.getElementById("send").hidden = false;
  document.getElementById("text").focus();
};

// ===== Fireworks =====
function burst(x, y) {
  const colors = ["#ff4fa3", "#4fc3ff", "#ffd54f", "#7dffb0", "#c58bff"];
  const color = colors[Math.floor(Math.random() * colors.length)];
  for (let i = 0; i < 36; i++) {
    const spark = document.createElement("i");
    spark.className = "spark";
    spark.style.cssText = `left:${x}px;top:${y}px;background:${color};box-shadow:0 0 8px 2px ${color}`;
    document.body.appendChild(spark);
    const a = (i / 36) * Math.PI * 2;
    const far = 60 + Math.random() * 90;
    spark.animate([
      { transform: "translate(0, 0)", opacity: 1 },
      { transform: `translate(${Math.cos(a) * far}px, ${Math.sin(a) * far + 50}px)`, opacity: 0 }
    ], { duration: 1400, easing: "cubic-bezier(.1,.7,.4,1)" }).onfinish = () => spark.remove();
  }
}

function fireworks() {
  for (let i = 0; i < 8; i++) {
    setTimeout(() => burst(innerWidth * (0.15 + Math.random() * 0.7), innerHeight * (0.12 + Math.random() * 0.5)), i * 400);
  }
}

// ===== Song: starts when she taps the gift box =====
const song = document.getElementById("song");
const music = document.getElementById("music");

function updateMusicButton() {
  music.textContent = song.paused ? "🔇 Music off" : "🔊 Music on";
}
song.onplay = song.onpause = updateMusicButton;

document.getElementById("box").addEventListener("click", () => {
  music.hidden = false;
  song.play().catch(updateMusicButton);
});
music.onclick = () => song.paused ? song.play() : song.pause();
