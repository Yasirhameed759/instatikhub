
const platformTabs = document.querySelectorAll(".platform-tabs button");
const videoUrl = document.getElementById("videoUrl");
const pasteBtn = document.getElementById("pasteBtn");
const downloadBtn = document.getElementById("downloadBtn");
const message = document.getElementById("message");
const socialPreview = document.getElementById("socialPreview");
const downloadOptions = document.getElementById("downloadOptions");
const originalPostLink = document.getElementById("openOriginalPost");

const videoFile = document.getElementById("videoFile");
const preview = document.getElementById("preview");
const qualitySelect = document.getElementById("qualitySelect");
const saveVideo = document.getElementById("saveVideo");

let selectedPlatform = "tiktok";
let uploadedVideoUrl = null;

function showMessage(text, type = "info") {
  message.textContent = text;
  message.className = `message ${type}`;
}

function setLoading(isLoading) {
  downloadBtn.disabled = isLoading;
  downloadBtn.textContent = isLoading ? "Processing..." : "Get Video";
}

function clearPreview() {
  socialPreview.innerHTML = "";
  downloadOptions.hidden = true;
  originalPostLink.removeAttribute("href");
}

function showTikTokPreview(url) {
  socialPreview.innerHTML = `
    <div class="platform-label">TikTok Preview</div>
    <blockquote
      class="tiktok-embed"
      cite="${url}"
      style="max-width:605px; min-width:325px;">
      <section></section>
    </blockquote>
  `;

  const script = document.createElement("script");
  script.src = "https://www.tiktok.com/embed.js";
  script.async = true;
  socialPreview.appendChild(script);
}

function showInstagramPreview(url) {
  socialPreview.innerHTML = `
    <div class="platform-label">Instagram Preview</div>
    <blockquote
      class="instagram-media"
      data-instgrm-permalink="${url}"
      data-instgrm-version="14"
      style="max-width:540px; width:100%;">
    </blockquote>
  `;

  if (!document.getElementById("instagram-embed-script")) {
    const script = document.createElement("script");
    script.id = "instagram-embed-script";
    script.src = "https://www.instagram.com/embed.js";
    script.async = true;
    document.body.appendChild(script);

    script.onload = () => {
      window.instgrm?.Embeds?.process();
    };
  } else {
    window.instgrm?.Embeds?.process();
  }
}

platformTabs.forEach((tab) => {
  tab.addEventListener("click", () => {
    platformTabs.forEach((item) => item.classList.remove("active"));
    tab.classList.add("active");

    selectedPlatform = tab.dataset.platform;
    videoUrl.value = "";

    clearPreview();
    showMessage(`Paste your ${selectedPlatform} video link.`);
  });
});

pasteBtn.addEventListener("click", async () => {
  try {
    videoUrl.value = await navigator.clipboard.readText();
    showMessage("Link pasted successfully!", "success");
  } catch {
    showMessage("Clipboard access unavailable. Please paste manually.", "error");
  }
});

function validateUrl(value) {
  try {
    const url = new URL(value);

    if (url.protocol !== "https:") return false;

    const host = url.hostname.toLowerCase();

    if (selectedPlatform === "tiktok") {
      return host === "tiktok.com" || host.endsWith(".tiktok.com");
    }

    return host === "instagram.com" || host.endsWith(".instagram.com");
  } catch {
    return false;
  }
}

async function getVideo() {
  const url = videoUrl.value.trim();

  if (!url || !validateUrl(url)) {
    showMessage(`Please enter a valid ${selectedPlatform} link.`, "error");
    return;
  }

  clearPreview();
  setLoading(true);
  showMessage("Processing your link...");

  try {
    const response = await fetch("/api/download", {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({ url })
    });

    const data = await response.json();

    if (response.status === 501 && data.platform === selectedPlatform) {
      if (selectedPlatform === "tiktok") {
        showTikTokPreview(url);
      } else {
        showInstagramPreview(url);
      }

      originalPostLink.href = url;
      downloadOptions.hidden = false;

      showMessage(
        "Link accepted! Use the original post for official download options.",
        "success"
      );

      return;
    }

    if (!response.ok) {
      throw new Error(data.message || "Unable to process this link.");
    }

    originalPostLink.href = url;
    downloadOptions.hidden = false;

    showMessage("Link processed successfully!", "success");

  } catch (error) {
    showMessage(error.message || "Something went wrong.", "error");
  } finally {
    setLoading(false);
  }
}

downloadBtn.addEventListener("click", getVideo);

videoFile.addEventListener("change", () => {
  const file = videoFile.files[0];

  if (!file) return;

  if (!file.type.startsWith("video/")) {
    showMessage("Please select a valid video file.", "error");
    return;
  }

  if (uploadedVideoUrl) {
    URL.revokeObjectURL(uploadedVideoUrl);
  }

  uploadedVideoUrl = URL.createObjectURL(file);

  preview.src = uploadedVideoUrl;
  preview.hidden = false;

  saveVideo.disabled = false;

  showMessage("Your video is ready to preview!", "success");
});

saveVideo.addEventListener("click", () => {
  if (!uploadedVideoUrl) {
    showMessage("Please upload a video first.", "error");
    return;
  }

  const link = document.createElement("a");
  link.href = uploadedVideoUrl;
  link.download = videoFile.files[0]?.name || "my-video.mp4";

  document.body.appendChild(link);
  link.click();
  link.remove();

  showMessage("Your video save has started.", "success");
});

saveVideo.disabled = true;

window.addEventListener("beforeunload", () => {
  if (uploadedVideoUrl) {
    URL.revokeObjectURL(uploadedVideoUrl);
  }
});

// Press Enter to process the video link
videoUrl.addEventListener("keydown", (event) => {
  if (event.key === "Enter") {
    getVideo();
  }
});

// Add loading class while processing
const loadingStyle = document.createElement("style");

loadingStyle.textContent = `
  #downloadBtn:disabled {
    opacity: 0.7;
    cursor: wait;
    position: relative;
  }

  #downloadBtn:disabled::after {
    content: "";
    display: inline-block;
    width: 12px;
    height: 12px;
    margin-left: 9px;
    border: 2px solid white;
    border-top-color: transparent;
    border-radius: 50%;
    animation: instaSpin 0.7s linear infinite;
  }

  @keyframes instaSpin {
    to {
      transform: rotate(360deg);
    }
  }
`;

document.head.appendChild(loadingStyle);
