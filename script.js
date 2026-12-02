/* Editable playlist data */
const songs = [
  {
    title: "Midnight City",
    artist: "M83",
    src: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3",
    colors: ["#cf8658", "#4a2d64", "#12151d"]
  },
  {
    title: "Weightless",
    artist: "Marconi Union",
    src: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-2.mp3",
    colors: ["#579b9b", "#294567", "#121922"]
  },
  {
    title: "A Walk",
    artist: "Tycho",
    src: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-3.mp3",
    colors: ["#e09a67", "#a84f4f", "#251a26"]
  },
  {
    title: "Sunset Lover",
    artist: "Petit Biscuit",
    src: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-4.mp3",
    colors: ["#d9879c", "#74529a", "#201b35"]
  },
  {
    title: "Northern Lights",
    artist: "The Midnight",
    src: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-5.mp3",
    colors: ["#78a9c5", "#4b4d83", "#171b32"]
  },
  {
    title: "Golden Hour",
    artist: "Kacey Musgraves",
    src: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-6.mp3",
    colors: ["#e8b875", "#c56f6d", "#33263b"]
  },
  {
    title: "Open Skies",
    artist: "ODESZA",
    src: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-7.mp3",
    colors: ["#73b3a5", "#3f6e86", "#15212b"]
  },
  {
    title: "Afterglow",
    artist: "Luna Grey",
    src: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-8.mp3",
    colors: ["#ce8eaa", "#675b91", "#211d35"]
  }
];

/* Player state and element references */
const audio = document.querySelector("#audio-player");
const playButton = document.querySelector("#play-button");
const seekSlider = document.querySelector("#seek-slider");
const volumeSlider = document.querySelector("#volume-slider");
const trackList = document.querySelector("#track-list");
const errorMessage = document.querySelector("#error-message");
const errorText = document.querySelector("#error-text");
const durationByIndex = new Array(songs.length).fill(null);
let currentIndex = 0;
let isSeeking = false;
let isRepeatEnabled = false;
let isShuffleEnabled = false;
let lastVolume = Number(volumeSlider.value);

/* Shared display helpers */
function formatTime(seconds) {
  if (!Number.isFinite(seconds) || seconds < 0) return "0:00";
  const minutes = Math.floor(seconds / 60);
  const remainder = Math.floor(seconds % 60).toString().padStart(2, "0");
  return `${minutes}:${remainder}`;
}

function setRangeProgress(input, value) {
  const min = Number(input.min) || 0;
  const max = Number(input.max) || 100;
  const progress = max === min ? 0 : ((value - min) / (max - min)) * 100;
  input.style.setProperty("--range-progress", `${Math.min(100, Math.max(0, progress))}%`);
}

function updatePlaylistDuration() {
  const totalSeconds = durationByIndex.reduce((total, duration) => total + (duration || 0), 0);
  const hasDurations = songs.length > 0 && durationByIndex.every((duration) => Number.isFinite(duration) && duration > 0);
  document.querySelector("#playlist-duration").textContent = hasDurations
    ? `${Math.round(totalSeconds / 60)} min`
    : "-- min";
}

function showError(message) {
  errorText.textContent = message;
  errorMessage.hidden = false;
}

function clearError() {
  errorMessage.hidden = true;
}

/* Playlist rendering and metadata loading */
function renderPlaylist() {
  trackList.replaceChildren();
  document.querySelector("#playlist-count").textContent = songs.length.toString().padStart(2, "0");

  if (songs.length === 0) {
    const emptyRow = document.createElement("li");
    emptyRow.className = "empty-playlist";
    emptyRow.textContent = "No tracks available.";
    trackList.append(emptyRow);
    document.querySelector("#track-title").textContent = "No tracks available";
    document.querySelector("#track-artist").textContent = "Add songs to your playlist";
    document.querySelector("#cover-index").textContent = "00 / 00";
    document.querySelector("#cover-art").style.setProperty("--cover-a", "#34363d");
    document.querySelector("#cover-art").style.setProperty("--cover-b", "#262830");
    document.querySelector("#cover-art").style.setProperty("--cover-c", "#17181d");
    playButton.disabled = true;
    document.querySelector("#previous-button").disabled = true;
    document.querySelector("#next-button").disabled = true;
    seekSlider.disabled = true;
    updatePlaybackState();
    updatePlaylistDuration();
    return;
  }

  playButton.disabled = false;
  document.querySelector("#previous-button").disabled = false;
  document.querySelector("#next-button").disabled = false;
  seekSlider.disabled = false;
  songs.forEach((song, index) => {
    const row = document.createElement("li");
    row.className = "track-row";
    row.tabIndex = 0;
    row.setAttribute("role", "button");
    row.setAttribute("aria-label", `Play ${song.title} by ${song.artist}`);
    row.dataset.index = String(index);

    const number = document.createElement("span");
    number.className = "row-index";
    number.textContent = String(index + 1).padStart(2, "0");
    const playIcon = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    playIcon.classList.add("row-play-icon");
    playIcon.setAttribute("aria-hidden", "true");
    const use = document.createElementNS("http://www.w3.org/2000/svg", "use");
    use.setAttribute("href", "#icon-play");
    playIcon.append(use);
    number.append(playIcon);

    const copy = document.createElement("span");
    copy.className = "row-copy";
    const title = document.createElement("span");
    title.className = "row-title";
    title.textContent = song.title;
    const artist = document.createElement("span");
    artist.className = "row-artist";
    artist.textContent = song.artist;
    copy.append(title, artist);

    const duration = document.createElement("span");
    duration.className = "row-duration";
    duration.textContent = durationByIndex[index] ? formatTime(durationByIndex[index]) : "--:--";
    row.append(number, copy, duration);
    row.addEventListener("click", () => loadSong(index, true));
    row.addEventListener("keydown", (event) => {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        loadSong(index, true);
      }
    });
    trackList.append(row);
  });
  updatePlaylistState();
  updatePlaylistDuration();
}

function updatePlaylistState() {
  trackList.querySelectorAll(".track-row").forEach((row, index) => {
    const active = index === currentIndex;
    row.classList.toggle("is-active", active);
    row.classList.toggle("is-playing", active && !audio.paused);
    if (active) row.setAttribute("aria-current", "true");
    else row.removeAttribute("aria-current");
  });
}

function cacheSongDurations() {
  songs.forEach((song, index) => {
    const probe = new Audio();
    probe.preload = "metadata";
    probe.addEventListener("loadedmetadata", () => {
      if (Number.isFinite(probe.duration) && probe.duration > 0) {
        durationByIndex[index] = probe.duration;
        const row = trackList.querySelector(`[data-index="${index}"] .row-duration`);
        if (row) row.textContent = formatTime(probe.duration);
        updatePlaylistDuration();
      }
      probe.src = "";
    }, { once: true });
    probe.addEventListener("error", () => {
      probe.src = "";
    }, { once: true });
    probe.src = song.src;
  });
}

/* Track selection and transport */
function updateCover() {
  if (songs.length === 0) return;
  const colors = songs[currentIndex].colors;
  const cover = document.querySelector("#cover-art");
  cover.style.setProperty("--cover-a", colors[0]);
  cover.style.setProperty("--cover-b", colors[1]);
  cover.style.setProperty("--cover-c", colors[2]);
  document.querySelector("#cover-index").textContent =
    `${String(currentIndex + 1).padStart(2, "0")} / ${String(songs.length).padStart(2, "0")}`;
}

function loadSong(index, shouldPlay) {
  if (songs.length === 0) {
    audio.pause();
    audio.removeAttribute("src");
    audio.load();
    document.querySelector("#track-title").textContent = "No tracks available";
    document.querySelector("#track-artist").textContent = "Add songs to your playlist";
    document.querySelector("#cover-index").textContent = "00 / 00";
    updatePlaybackState();
    return;
  }
  if (index < 0 || index >= songs.length) return;
  currentIndex = index;
  audio.src = songs[index].src;
  audio.load();
  document.querySelector("#track-title").textContent = songs[index].title;
  document.querySelector("#track-artist").textContent = songs[index].artist;
  document.querySelector("#current-time").textContent = "0:00";
  document.querySelector("#total-time").textContent = durationByIndex[index]
    ? formatTime(durationByIndex[index])
    : "0:00";
  seekSlider.value = "0";
  seekSlider.setAttribute("aria-valuetext", `0:00 of ${document.querySelector("#total-time").textContent}`);
  setRangeProgress(seekSlider, 0);
  updateCover();
  clearError();
  updatePlaylistState();

  if (shouldPlay) playSong();
}

function playSong() {
  if (songs.length === 0) return;
  clearError();
  const playRequest = audio.play();
  if (playRequest && typeof playRequest.catch === "function") {
    playRequest.catch(() => {
      if (audio.error) {
        showError("This song could not be loaded. Try another track.");
      } else {
        showError("Playback was blocked. Press play to try again.");
      }
      updatePlaybackState();
    });
  }
}

function updatePlaybackState() {
  const playing = !audio.paused;
  playButton.setAttribute("aria-label", playing ? "Pause" : "Play");
  playButton.title = playing ? "Pause" : "Play";
  playButton.querySelector("use").setAttribute("href", playing ? "#icon-pause" : "#icon-play");
  document.querySelector("#equalizer").classList.toggle("is-playing", playing);
  updatePlaylistState();
}

function togglePlayback() {
  if (audio.paused) playSong();
  else audio.pause();
}

function goToNext() {
  if (songs.length === 0) return;
  if (isShuffleEnabled && songs.length > 1) {
    let nextIndex = currentIndex;
    while (nextIndex === currentIndex) nextIndex = Math.floor(Math.random() * songs.length);
    loadSong(nextIndex, true);
    return;
  }
  if (currentIndex < songs.length - 1) loadSong(currentIndex + 1, true);
  else if (isRepeatEnabled) loadSong(0, true);
  else {
    audio.pause();
    audio.currentTime = 0;
    updatePlaybackState();
  }
}

function goToPrevious() {
  if (songs.length === 0) return;
  if (audio.currentTime > 3) {
    audio.currentTime = 0;
    return;
  }
  if (currentIndex > 0) loadSong(currentIndex - 1, true);
  else if (isRepeatEnabled) loadSong(songs.length - 1, true);
  else {
    audio.currentTime = 0;
    updateTimeDisplay();
  }
}

/* Seek and volume controls */
function updateTimeDisplay() {
  const current = audio.currentTime || 0;
  const duration = Number.isFinite(audio.duration) ? audio.duration : (durationByIndex[currentIndex] || 0);
  document.querySelector("#current-time").textContent = formatTime(current);
  document.querySelector("#total-time").textContent = formatTime(duration);
  if (!isSeeking && duration > 0) {
    const value = (current / duration) * 100;
    seekSlider.value = String(value);
    setRangeProgress(seekSlider, value);
    seekSlider.setAttribute("aria-valuetext", `${formatTime(current)} of ${formatTime(duration)}`);
  }
}

function setVolume(value) {
  const volume = Math.min(1, Math.max(0, value));
  audio.volume = volume;
  volumeSlider.value = String(volume);
  setRangeProgress(volumeSlider, volume * 100);
  document.querySelector("#volume-label").textContent = `${Math.round(volume * 100)}%`;
  const icon = document.querySelector("#mute-button use");
  const isMuted = audio.muted || volume === 0;
  icon.setAttribute("href", isMuted ? "#icon-muted" : volume < 0.5 ? "#icon-volume-low" : "#icon-volume");
  document.querySelector("#mute-button").setAttribute("aria-label", isMuted ? "Unmute" : "Mute");
  document.querySelector("#mute-button").title = isMuted ? "Unmute" : "Mute";
}

/* Audio events */
audio.addEventListener("loadedmetadata", () => {
  if (Number.isFinite(audio.duration) && audio.duration > 0) {
    durationByIndex[currentIndex] = audio.duration;
    const rowDuration = trackList.querySelector(`[data-index="${currentIndex}"] .row-duration`);
    if (rowDuration) rowDuration.textContent = formatTime(audio.duration);
    updatePlaylistDuration();
    updateTimeDisplay();
  }
});
audio.addEventListener("timeupdate", updateTimeDisplay);
audio.addEventListener("durationchange", updateTimeDisplay);
audio.addEventListener("play", updatePlaybackState);
audio.addEventListener("pause", updatePlaybackState);
audio.addEventListener("ended", () => {
  goToNext();
});
audio.addEventListener("error", () => {
  if (audio.error && audio.error.code !== MediaError.MEDIA_ERR_ABORTED) {
    showError("This song could not be loaded. Check your connection or try another track.");
    updatePlaybackState();
  }
});

/* UI event listeners */
playButton.addEventListener("click", togglePlayback);
document.querySelector("#next-button").addEventListener("click", goToNext);
document.querySelector("#previous-button").addEventListener("click", goToPrevious);
document.querySelector("#shuffle-button").addEventListener("click", (event) => {
  isShuffleEnabled = !isShuffleEnabled;
  event.currentTarget.setAttribute("aria-pressed", String(isShuffleEnabled));
  event.currentTarget.setAttribute("aria-label", isShuffleEnabled ? "Disable shuffle" : "Enable shuffle");
  event.currentTarget.title = isShuffleEnabled ? "Shuffle on" : "Shuffle";
});
document.querySelector("#repeat-button").addEventListener("click", (event) => {
  isRepeatEnabled = !isRepeatEnabled;
  event.currentTarget.setAttribute("aria-pressed", String(isRepeatEnabled));
  event.currentTarget.setAttribute("aria-label", isRepeatEnabled ? "Disable repeat" : "Enable repeat");
  event.currentTarget.title = isRepeatEnabled ? "Repeat on" : "Repeat";
});
seekSlider.addEventListener("input", () => {
  isSeeking = true;
  const duration = Number.isFinite(audio.duration) ? audio.duration : (durationByIndex[currentIndex] || 0);
  const previewTime = (Number(seekSlider.value) / 100) * duration;
  document.querySelector("#current-time").textContent = formatTime(previewTime);
  setRangeProgress(seekSlider, seekSlider.value);
  seekSlider.setAttribute("aria-valuetext", `${formatTime(previewTime)} of ${formatTime(duration)}`);
});
seekSlider.addEventListener("change", () => {
  const duration = Number.isFinite(audio.duration) ? audio.duration : (durationByIndex[currentIndex] || 0);
  if (duration > 0) audio.currentTime = (Number(seekSlider.value) / 100) * duration;
  isSeeking = false;
  updateTimeDisplay();
});
seekSlider.addEventListener("pointerup", () => { isSeeking = false; });
volumeSlider.addEventListener("input", () => {
  const value = Number(volumeSlider.value);
  audio.muted = false;
  if (value > 0) lastVolume = value;
  setVolume(value);
});
document.querySelector("#mute-button").addEventListener("click", () => {
  if (audio.muted || audio.volume === 0) {
    audio.muted = false;
    setVolume(lastVolume || 0.75);
  } else {
    lastVolume = audio.volume;
    audio.muted = true;
    setVolume(0);
  }
});
document.querySelector("#dismiss-error").addEventListener("click", clearError);

/* Keyboard shortcuts, excluding editable controls */
document.addEventListener("keydown", (event) => {
  const target = event.target;
  const isEditable = target instanceof Element &&
    (target.isContentEditable || target.closest("input, textarea, select, button, a, [contenteditable='true'], [contenteditable='']"));
  if (isEditable || event.altKey || event.ctrlKey || event.metaKey) return;

  if (event.code === "Space") {
    event.preventDefault();
    togglePlayback();
  } else if (event.key === "ArrowLeft") {
    event.preventDefault();
    if (Number.isFinite(audio.duration)) audio.currentTime = Math.max(0, audio.currentTime - 5);
  } else if (event.key === "ArrowRight") {
    event.preventDefault();
    if (Number.isFinite(audio.duration)) audio.currentTime = Math.min(audio.duration, audio.currentTime + 5);
  } else if (event.key === "ArrowUp") {
    event.preventDefault();
    audio.muted = false;
    setVolume(audio.volume + 0.05);
    if (audio.volume > 0) lastVolume = audio.volume;
  } else if (event.key === "ArrowDown") {
    event.preventDefault();
    audio.muted = false;
    setVolume(audio.volume - 0.05);
    if (audio.volume > 0) lastVolume = audio.volume;
  }
});

/* Initial state */
audio.volume = Number(volumeSlider.value);
lastVolume = audio.volume;
setRangeProgress(volumeSlider, audio.volume * 100);
renderPlaylist();
loadSong(0, false);
cacheSongDurations();
