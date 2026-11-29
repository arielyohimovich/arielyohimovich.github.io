// Click-to-play video thumbnails.
// Each card uses ids: <id>Cover, <id>VideoContainer, <id>Video.
function playVideo(id) {
  const cover = document.getElementById(id + "Cover");
  const container = document.getElementById(id + "VideoContainer");
  const video = document.getElementById(id + "Video");

  // Only one video plays at a time
  document.querySelectorAll(".legitdex-video-container.active").forEach(other => {
    if (other !== container) stopVideo(null, other.id.replace(/VideoContainer$/, ""));
  });

  cover.style.display = "none";
  container.classList.add("active");
  video.currentTime = 0;

  video.play().catch(error => {
    // AbortError = playback was interrupted by stopVideo() before it started; not a failure
    if (error.name === "AbortError") return;

    console.error("Could not play video:", error);
    cover.style.display = "block";
    container.classList.remove("active");
    alert("Unable to play video. Please check the MP4 file.");
  });
}

function stopVideo(event, id) {
  if (event) event.stopPropagation();

  const video = document.getElementById(id + "Video");
  video.pause();
  video.currentTime = 0;

  document.getElementById(id + "VideoContainer").classList.remove("active");
  document.getElementById(id + "Cover").style.display = "block";
}
