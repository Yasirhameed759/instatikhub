
const express = require("express");
const path = require("path");
const helmet = require("helmet");

const app = express();
const PORT = process.env.PORT || 3000;

// =====================================
// SECURITY
// =====================================

app.use(
  helmet({
    contentSecurityPolicy: false
  })
);

// =====================================
// BODY PARSER
// =====================================

app.use(express.json({ limit: "20kb" }));

// =====================================
// STATIC WEBSITE FILES
// =====================================

app.use(express.static(__dirname, {
  index: false
}));

// =====================================
// HOME PAGE
// =====================================

app.get("/", (req, res) => {
  res.sendFile(path.join(__dirname, "index.html"));
});

// =====================================
// URL VALIDATION
// =====================================

function validateVideoUrl(value) {
  try {
    const url = new URL(value);

    if (
      url.protocol !== "https:" ||
      url.username ||
      url.password
    ) {
      return null;
    }

    const host = url.hostname.toLowerCase();

    const isTikTok =
      host === "tiktok.com" ||
      host.endsWith(".tiktok.com");

    const isInstagram =
      host === "instagram.com" ||
      host.endsWith(".instagram.com");

    if (isTikTok && /\/video\/\d+/.test(url.pathname)) {
      return "tiktok";
    }

    if (
      isInstagram &&
      /\/(p|reel|tv)\/[^/]+/i.test(url.pathname)
    ) {
      return "instagram";
    }

    return null;

  } catch (error) {
    return null;
  }
}

// =====================================
// DOWNLOAD API
// =====================================

app.post("/api/download", (req, res) => {
  const { url } = req.body || {};

  if (!url || typeof url !== "string") {
    return res.status(400).json({
      success: false,
      message: "Please provide a valid video URL."
    });
  }

  const platform = validateVideoUrl(url);

  if (!platform) {
    return res.status(400).json({
      success: false,
      message: "Unsupported or invalid TikTok/Instagram link."
    });
  }

  // Authorized download provider is not connected yet.
  // The frontend uses this response to load the official preview.

  return res.status(501).json({
    success: false,
    platform: platform,
    message: "Link accepted. Authorized download provider is not connected yet."
  });
});

// =====================================
// 404 HANDLER
// =====================================

app.use((req, res) => {
  res.status(404).send("Page not found.");
});

// =====================================
// ERROR HANDLER
// =====================================

app.use((err, req, res, next) => {
  console.error("Server error:", err.message);

  res.status(500).json({
    success: false,
    message: "Internal server error."
  });
});

// =====================================
// START SERVER
// =====================================

app.listen(PORT, () => {
  console.log(`InstaTikHub running at http://localhost:${PORT}`);
});
