/**
 * SentiVibe — Main Application Controller
 */

import SentimentEngine from "./sentiment.js";
import YouTubeClient from "./youtube.js";
import UI from "./ui.js";

// ── TAB MANAGEMENT ────────────────────────────────────────────────────────────
function initTabs() {
  const tabs = document.querySelectorAll(".tab-btn");
  const panels = document.querySelectorAll(".panel");

  tabs.forEach((tab) => {
    tab.addEventListener("click", () => {
      const target = tab.dataset.tab;
      tabs.forEach((t) => t.classList.remove("active"));
      panels.forEach((p) => p.classList.remove("active"));
      tab.classList.add("active");
      document.getElementById(`panel-${target}`)?.classList.add("active");
    });
  });
}

// ── MODE 1: MANUAL INPUT ──────────────────────────────────────────────────────
function initManualMode() {
  const btn = document.getElementById("btn-analyze-manual");
  const textarea = document.getElementById("manual-input");
  const resultsWrapper = document.getElementById("manual-results");
  const resultContainer = document.getElementById("manual-result-output");

  btn.addEventListener("click", () => {
    const text = textarea.value.trim();
    if (!text) {
      UI.toast("Masukkan teks komentar terlebih dahulu", "error");
      return;
    }
    if (text.length < 3) {
      UI.toast("Teks terlalu pendek untuk dianalisis", "error");
      return;
    }

    const analysis = SentimentEngine.analyze(text);
    UI.renderSingleResult(analysis, resultContainer);
    resultsWrapper.classList.add("show");

    btn.textContent = "🔄 Analisis Ulang";
    UI.toast("Analisis selesai!", "success");
  });

  document.getElementById("btn-clear-manual")?.addEventListener("click", () => {
    textarea.value = "";
    resultsWrapper.classList.remove("show");
    btn.textContent = "🔍 Analisis Sentiment";
  });
}

// ── MODE 2: IMAGE OCR ─────────────────────────────────────────────────────────
function initOCRMode() {
  const uploadZone = document.getElementById("upload-zone");
  const fileInput = document.getElementById("file-input");
  const preview = document.getElementById("img-preview");
  const ocrProgress = document.getElementById("ocr-progress");
  const progressFill = document.getElementById("ocr-progress-fill");
  const progressLabel = document.getElementById("ocr-progress-label");
  const ocrTextBox = document.getElementById("ocr-text");
  const resultsWrapper = document.getElementById("ocr-results");
  const resultContainer = document.getElementById("ocr-result-output");
  const btn = document.getElementById("btn-analyze-ocr");

  // Drag & Drop
  uploadZone.addEventListener("dragover", (e) => {
    e.preventDefault();
    uploadZone.classList.add("drag-over");
  });
  uploadZone.addEventListener("dragleave", () =>
    uploadZone.classList.remove("drag-over"),
  );
  uploadZone.addEventListener("drop", (e) => {
    e.preventDefault();
    uploadZone.classList.remove("drag-over");
    const file = e.dataTransfer.files[0];
    if (file) handleFile(file);
  });

  fileInput.addEventListener("change", () => {
    if (fileInput.files[0]) handleFile(fileInput.files[0]);
  });

  function handleFile(file) {
    if (!file.type.startsWith("image/")) {
      UI.toast("Hanya file gambar yang diterima", "error");
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      UI.toast("Ukuran file maksimal 10MB", "error");
      return;
    }
    const reader = new FileReader();
    reader.onload = (e) => {
      preview.src = e.target.result;
      preview.style.display = "block";
      btn.disabled = false;
      resultsWrapper.classList.remove("show");
      UI.toast("Gambar berhasil dimuat", "success");
    };
    reader.readAsDataURL(file);
  }

  btn.addEventListener("click", async () => {
    if (!preview.src || preview.src === window.location.href) {
      UI.toast("Upload gambar terlebih dahulu", "error");
      return;
    }

    btn.disabled = true;
    btn.textContent = "⏳ Memproses OCR...";
    ocrProgress.classList.add("show");
    resultsWrapper.classList.remove("show");

    try {
      const extractedText = await runTesseract(preview.src, (pct, status) => {
        progressFill.style.width = pct + "%";
        progressLabel.textContent = status;
      });

      ocrTextBox.textContent = extractedText || "(Tidak ada teks terdeteksi)";

      if (!extractedText.trim()) {
        UI.toast("Tidak ada teks yang dapat dideteksi dari gambar", "error");
        return;
      }

      const analysis = SentimentEngine.analyze(extractedText);
      UI.renderSingleResult(analysis, resultContainer);
      resultsWrapper.classList.add("show");
      UI.toast("OCR & analisis selesai!", "success");
    } catch (err) {
      UI.toast("Gagal memproses OCR: " + err.message, "error");
    } finally {
      btn.disabled = false;
      btn.textContent = "🔍 Ekstrak & Analisis";
      ocrProgress.classList.remove("show");
    }
  });

  async function runTesseract(imageSrc, onProgress) {
    // Load Tesseract dynamically
    if (!window.Tesseract) {
      await loadScript(
        "https://cdnjs.cloudflare.com/ajax/libs/tesseract.js/4.1.1/tesseract.min.js",
      );
    }
    const result = await Tesseract.recognize(imageSrc, "eng+ind", {
      logger: (m) => {
        if (m.status === "recognizing text") {
          onProgress(
            Math.round(m.progress * 100),
            `Mengenali teks... ${Math.round(m.progress * 100)}%`,
          );
        } else {
          onProgress(10, m.status);
        }
      },
    });
    return result.data.text;
  }

  function loadScript(src) {
    return new Promise((resolve, reject) => {
      const s = document.createElement("script");
      s.src = src;
      s.onload = resolve;
      s.onerror = reject;
      document.head.appendChild(s);
    });
  }
}

// ── MODE 3: YOUTUBE MODE ──────────────────────────────────────────────────────
function initYouTubeMode() {
  const btn = document.getElementById("btn-analyze-yt");
  const resultsWrapper = document.getElementById("yt-results");
  const loader = document.getElementById("yt-loader");

  let allAnalyzed = [];
  let currentFilter = "all";

  btn.addEventListener("click", async () => {
    const apiKey = "AIzaSyDScGujaCw3hiewdCeFrVD5Bi3S3t8_Fu4";
    const link = document.getElementById("yt-link").value.trim();
    const count = parseInt(document.getElementById("yt-count").value);

    if (!apiKey) {
      UI.toast("Masukkan YouTube API Key", "error");
      return;
    }
    if (!link) {
      UI.toast("Masukkan link YouTube", "error");
      return;
    }

    const videoId = YouTubeClient.extractVideoId(link);
    if (!videoId) {
      UI.toast("Link YouTube tidak valid", "error");
      return;
    }

    btn.disabled = true;
    btn.textContent = "⏳ Mengambil data...";
    loader.classList.add("show");
    resultsWrapper.classList.remove("show");

    try {
      // Fetch video info
      updateLoader("Mengambil info video...");
      const videoInfo = await YouTubeClient.getVideoInfo(videoId, apiKey);

      updateLoader(`Mengambil ${count} komentar...`);
      const rawComments = await YouTubeClient.getComments(
        videoId,
        apiKey,
        count,
      );

      updateLoader("Menganalisis sentiment...");
      allAnalyzed = SentimentEngine.analyzeMany(rawComments);
      const stats = SentimentEngine.aggregate(allAnalyzed);

      renderYouTubeResults(videoInfo, allAnalyzed, stats);
      resultsWrapper.classList.add("show");
      UI.animateBars();
      UI.toast(
        `${rawComments.length} komentar berhasil dianalisis!`,
        "success",
      );
    } catch (err) {
      UI.toast("Error: " + err.message, "error");
    } finally {
      btn.disabled = false;
      btn.textContent = "🚀 Analisis Sekarang";
      loader.classList.remove("show");
    }
  });

  function updateLoader(msg) {
    const lbl = document.querySelector("#yt-loader .loader-msg");
    if (lbl) lbl.textContent = msg;
  }

  function renderYouTubeResults(videoInfo, analyzed, stats) {
    document.getElementById("yt-video-info").innerHTML = UI.renderVideoInfo(
      videoInfo,
      YouTubeClient,
    );
    document.getElementById("yt-summary").innerHTML = UI.renderSummary(stats);
    document.getElementById("yt-chart").innerHTML = UI.renderChart(stats);
    renderFilteredComments();
  }

  function renderFilteredComments() {
    document.getElementById("yt-comments-list").innerHTML = UI.renderComments(
      allAnalyzed,
      currentFilter,
    );
  }

  // Filter buttons
  document.querySelectorAll(".filter-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      document
        .querySelectorAll(".filter-btn")
        .forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      currentFilter = btn.dataset.filter;
      renderFilteredComments();
    });
  });
}

// ── INIT ──────────────────────────────────────────────────────────────────────
document.addEventListener("DOMContentLoaded", () => {
  initTabs();
  initManualMode();
  initOCRMode();
  initYouTubeMode();
});
