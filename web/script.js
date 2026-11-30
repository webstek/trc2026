// Optional: replace the video src below with a GitHub-uploaded MP4 URL if desired.
const VIDEO_SRC = "media/photoshoot.mp4";

const inlineImage = document.getElementById("submission-image");
const inlineVideo = document.getElementById("submission-video");
const viewer = document.getElementById("fullscreen-viewer");

if (inlineVideo && inlineVideo.getAttribute("src") !== VIDEO_SRC) {
  inlineVideo.src = VIDEO_SRC;
}

let activeType = null;
let activeFsVideo = null;
let enteredNativeFs = false;

function getFullscreenElement() {
  return document.fullscreenElement || document.webkitFullscreenElement || null;
}

async function requestNativeFullscreen(el) {
  try {
    if (el.requestFullscreen) {
      await el.requestFullscreen();
      enteredNativeFs = true;
    } else if (el.webkitRequestFullscreen) {
      el.webkitRequestFullscreen();
      enteredNativeFs = true;
    }
  } catch {
    // Fall back to full-viewport overlay if the browser blocks native fullscreen
    enteredNativeFs = false;
  }
}

async function exitNativeFullscreen() {
  if (!getFullscreenElement()) return;
  try {
    if (document.fullscreenElement && document.exitFullscreen) {
      await document.exitFullscreen();
    } else if (document.webkitFullscreenElement && document.webkitExitFullscreen) {
      document.webkitExitFullscreen();
    }
  } catch {
    // Ignore errors when already exited
  }
}

function openFullscreen(type) {
  viewer.innerHTML = "";
  activeType = type;
  activeFsVideo = null;
  enteredNativeFs = false;

  if (type === "image") {
    const img = document.createElement("img");
    img.src = inlineImage.src;
    img.alt = inlineImage.alt;
    viewer.appendChild(img);
  } else if (type === "video") {
    const startTime = inlineVideo.currentTime || 0;
    inlineVideo.pause();

    const video = document.createElement("video");
    video.src = inlineVideo.currentSrc || VIDEO_SRC;
    video.loop = true;
    video.autoplay = true;
    video.playsInline = true;
    video.addEventListener(
      "loadedmetadata",
      () => {
        if (startTime > 0 && startTime < video.duration) {
          video.currentTime = startTime;
        }
        video.play().catch(() => {});
      },
      { once: true }
    );
    viewer.appendChild(video);
    activeFsVideo = video;
  }

  viewer.hidden = false;
  document.body.style.overflow = "hidden";
  requestNativeFullscreen(viewer);
}

function closeFullscreen() {
  if (viewer.hidden) return;

  if (activeType === "video" && activeFsVideo) {
    const resumeTime = activeFsVideo.currentTime || 0;
    activeFsVideo.pause();
    if (resumeTime > 0) {
      inlineVideo.currentTime = resumeTime;
    }
    inlineVideo.play().catch(() => {});
  }

  viewer.innerHTML = "";
  viewer.hidden = true;
  document.body.style.overflow = "";
  activeType = null;
  activeFsVideo = null;

  if (getFullscreenElement()) {
    exitNativeFullscreen();
  }
}

// Click image -> open fullscreen
inlineImage.addEventListener("click", () => {
  openFullscreen("image");
});

// Click video canvas (above the bottom native control bar) -> open fullscreen
inlineVideo.addEventListener("click", (e) => {
  const rect = inlineVideo.getBoundingClientRect();
  const clickOffsetFromBottom = rect.bottom - e.clientY;
  // Leave the bottom ~48px for native play/pause/scrub controls
  if (clickOffsetFromBottom > 48) {
    e.preventDefault();
    openFullscreen("video");
  }
});

// Click anywhere in fullscreen -> close
viewer.addEventListener("click", () => {
  closeFullscreen();
});

// Esc -> close (covers non-native fullscreen fallback)
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && !viewer.hidden) {
    closeFullscreen();
  }
});

// Exiting native fullscreen via Esc -> close viewer in one press
function handleFullscreenChange() {
  if (enteredNativeFs && !getFullscreenElement() && !viewer.hidden) {
    closeFullscreen();
  }
}

document.addEventListener("fullscreenchange", handleFullscreenChange);
document.addEventListener("webkitfullscreenchange", handleFullscreenChange);

// Support deep links from README (?view=cloud-gazing or ?view=teapot-photoshoot)
const initialView = new URLSearchParams(window.location.search).get("view");
if (initialView === "cloud-gazing") {
  openFullscreen("image");
} else if (initialView === "teapot-photoshoot") {
  openFullscreen("video");
}
