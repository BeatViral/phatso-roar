(function () {
  "use strict";

  const DEFAULT_VOLUME = 70;
  const YOUTUBE_ID_PATTERN = /^[A-Za-z0-9_-]{11}$/;

  const state = {
    apiReady: false,
    player: null,
    activeVideoId: null,
    pendingVideoId: null,
    volume: DEFAULT_VOLUME,
    muted: false,
    embedMode: false
  };

  const els = {
    form: document.getElementById("url-form"),
    input: document.getElementById("youtube-url"),
    error: document.getElementById("error-message"),
    videoShell: document.getElementById("video-shell"),
    videoStatus: document.getElementById("video-status"),
    volumeSlider: document.getElementById("volume-slider"),
    volumeReadout: document.getElementById("volume-readout"),
    volumeKnob: document.getElementById("volume-knob"),
    knobNumber: document.getElementById("knob-number"),
    muteButton: document.getElementById("mute-button"),
    resetButton: document.getElementById("reset-button"),
    shareButton: document.getElementById("share-button"),
    embedButton: document.getElementById("embed-button"),
    openFullLink: document.getElementById("open-full-link")
  };

  window.onYouTubeIframeAPIReady = function () {
    state.apiReady = true;
    createOrLoadPlayer();
  };

  init();

  function init() {
    const params = new URLSearchParams(window.location.search);
    state.embedMode = params.get("embed") === "1";
    document.body.classList.toggle("embed-mode", state.embedMode);

    state.volume = parseVolume(params.get("vol"));
    bindEvents();
    syncVolumeUI();
    setButtonsReady(false);

    const videoFromUrl = params.get("v");
    if (videoFromUrl) {
      if (isValidYouTubeId(videoFromUrl)) {
        loadVideo(videoFromUrl, { updateUrl: false });
      } else {
        showError("That PHATSO Roar link has an invalid YouTube video ID.");
      }
    }

    updateOpenFullLink();
  }

  function bindEvents() {
    els.form.addEventListener("submit", function (event) {
      event.preventDefault();
      const videoId = extractYouTubeVideoId(els.input.value);

      if (!videoId) {
        showError("Please paste a valid video link.");
        return;
      }

      loadVideo(videoId);
    });

    els.volumeSlider.addEventListener("input", function () {
      state.volume = clampVolume(els.volumeSlider.value);
      syncVolumeUI();
      applyVolumeToPlayer();
      updateAddressBar();
      updateOpenFullLink();
    });

    els.muteButton.addEventListener("click", function () {
      state.muted = !state.muted;
      applyMuteToPlayer();
      syncMuteButton();
    });

    els.resetButton.addEventListener("click", function () {
      state.volume = DEFAULT_VOLUME;
      syncVolumeUI();
      applyVolumeToPlayer();
      updateAddressBar();
      updateOpenFullLink();
    });

    els.shareButton.addEventListener("click", function () {
      if (!state.activeVideoId) {
        showError("Load a video before copying a PHATSO Roar link.");
        return;
      }
      copyText(makeRoarUrl({ embed: false }), els.shareButton, "Copy Roar Link");
    });

    els.embedButton.addEventListener("click", function () {
      if (!state.activeVideoId) {
        showError("Load a YouTube video before copying an embed code.");
        return;
      }

      const src = makeRoarUrl({ embed: true });
      const code = `<iframe src="${src}" width="900" height="620" frameborder="0" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowfullscreen></iframe>`;
      copyText(code, els.embedButton, "Copy Embed Code");
    });
  }

  function extractYouTubeVideoId(rawValue) {
    const value = rawValue.trim();
    if (!value) return null;
    if (isValidYouTubeId(value)) return value;

    let normalized = value;
    if (/^(www\.)?youtube\.com\//i.test(normalized) || /^youtu\.be\//i.test(normalized)) {
      normalized = `https://${normalized}`;
    }

    let url;
    try {
      url = new URL(normalized);
    } catch {
      return null;
    }

    const host = url.hostname.replace(/^www\./i, "").replace(/^m\./i, "");
    const parts = url.pathname.split("/").filter(Boolean);
    let id = null;

    if (host === "youtu.be") {
      id = parts[0];
    } else if (host === "youtube.com" || host.endsWith(".youtube.com")) {
      id = url.searchParams.get("v");

      if (!id && ["embed", "shorts", "v", "live"].includes(parts[0])) {
        id = parts[1];
      }
    }

    return isValidYouTubeId(id) ? id : null;
  }

  function loadVideo(videoId, options = {}) {
    const updateUrl = options.updateUrl !== false;

    state.activeVideoId = videoId;
    state.pendingVideoId = videoId;
    state.muted = false;

    clearError();
    setStatus("Loading YouTube player");
    setButtonsReady(true);
    syncMuteButton();
    els.videoShell.classList.add("is-loaded");

    createOrLoadPlayer();

    if (updateUrl) {
      updateAddressBar();
    }

    updateOpenFullLink();
  }

  function createOrLoadPlayer() {
    if (!state.apiReady || !state.pendingVideoId || !window.YT || !window.YT.Player) {
      return;
    }

    const playerVars = {
      playsinline: 1,
      rel: 0,
      modestbranding: 1
    };

    if (window.location.origin && window.location.origin !== "null") {
      playerVars.origin = window.location.origin;
    }

    if (!state.player) {
      state.player = new window.YT.Player("youtube-player", {
        width: "100%",
        height: "100%",
        videoId: state.pendingVideoId,
        playerVars,
        events: {
          onReady: onPlayerReady,
          onStateChange: onPlayerStateChange,
          onError: onPlayerError
        }
      });
      return;
    }

    state.player.cueVideoById(state.pendingVideoId);
    applyVolumeToPlayer();
    setStatus("Ready");
  }

  function onPlayerReady() {
    applyVolumeToPlayer();
    applyMuteToPlayer();
    setStatus("Ready");
  }

  function onPlayerStateChange(event) {
    if (!window.YT || !window.YT.PlayerState) return;

    if (event.data === window.YT.PlayerState.PLAYING) {
      setStatus("Playing");
    } else if (event.data === window.YT.PlayerState.PAUSED) {
      setStatus("Paused");
    } else if (event.data === window.YT.PlayerState.ENDED) {
      setStatus("Ended");
    }
  }

  function onPlayerError() {
    setStatus("YouTube error");
    showError("YouTube could not load that video. Check the link or try another public video.");
  }

  function applyVolumeToPlayer() {
    if (state.player && typeof state.player.setVolume === "function") {
      state.player.setVolume(state.volume);
    }
  }

  function applyMuteToPlayer() {
    if (!state.player) return;

    if (state.muted && typeof state.player.mute === "function") {
      state.player.mute();
    } else if (!state.muted && typeof state.player.unMute === "function") {
      state.player.unMute();
    }
  }

  function syncVolumeUI() {
    const display = `${state.volume}%`;
    els.volumeSlider.value = String(state.volume);
    els.volumeReadout.textContent = `${display} Roar`;
    els.knobNumber.textContent = String(state.volume);
    document.documentElement.style.setProperty("--volume-percent", display);
  }

  function syncMuteButton() {
    els.muteButton.textContent = state.muted ? "Unmute" : "Mute";
  }

  function setButtonsReady(ready) {
    els.shareButton.disabled = !ready;
    els.embedButton.disabled = !ready;
  }

  function setStatus(text) {
    els.videoStatus.textContent = text;
  }

  function showError(message) {
    els.error.textContent = message;
  }

  function clearError() {
    els.error.textContent = "";
  }

  function parseVolume(value) {
    if (value === null || value === "") return DEFAULT_VOLUME;
    return clampVolume(value);
  }

  function clampVolume(value) {
    const numeric = Number.parseInt(value, 10);
    if (!Number.isFinite(numeric)) return DEFAULT_VOLUME;
    return Math.min(100, Math.max(0, numeric));
  }

  function isValidYouTubeId(value) {
    return typeof value === "string" && YOUTUBE_ID_PATTERN.test(value);
  }

  function updateAddressBar() {
    if (!state.activeVideoId) return;

    const url = new URL(window.location.href);
    url.search = "";
    url.hash = "";
    url.searchParams.set("v", state.activeVideoId);
    url.searchParams.set("vol", String(state.volume));

    if (state.embedMode) {
      url.searchParams.set("embed", "1");
    }

    window.history.replaceState({}, "", url.toString());
  }

  function makeRoarUrl(options = {}) {
    const url = new URL(window.location.href);
    url.search = "";
    url.hash = "";

    if (state.activeVideoId) {
      url.searchParams.set("v", state.activeVideoId);
      url.searchParams.set("vol", String(state.volume));
    }

    if (options.embed) {
      url.searchParams.set("embed", "1");
    }

    return url.toString();
  }

  function updateOpenFullLink() {
    els.openFullLink.href = makeRoarUrl({ embed: false });
  }

  async function copyText(text, button, originalLabel) {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(text);
      } else {
        copyTextFallback(text);
      }

      showCopied(button, originalLabel);
    } catch {
      copyTextFallback(text);
      showCopied(button, originalLabel);
    }
  }

  function copyTextFallback(text) {
    const textarea = document.createElement("textarea");
    textarea.value = text;
    textarea.setAttribute("readonly", "");
    textarea.style.position = "fixed";
    textarea.style.opacity = "0";
    document.body.appendChild(textarea);
    textarea.select();
    document.execCommand("copy");
    document.body.removeChild(textarea);
  }

  function showCopied(button, originalLabel) {
    button.textContent = "Copied!";
    window.setTimeout(function () {
      button.textContent = originalLabel;
    }, 1300);
  }
})();
