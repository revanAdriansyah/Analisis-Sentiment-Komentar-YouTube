/**
 * SentiVibe — UI Utility Module
 */

const UI = (() => {

  // ── TOAST ─────────────────────────────────────────────────────────────────
  function toast(message, type = 'info', duration = 4000) {
    const container = document.getElementById('toast-container');
    const el = document.createElement('div');
    el.className = `toast ${type}`;
    const icons = { info: 'ℹ️', success: '✅', error: '❌' };
    el.innerHTML = `<span>${icons[type]}</span><span>${message}</span>`;
    container.appendChild(el);
    setTimeout(() => {
      el.style.animation = 'none';
      el.style.opacity = '0';
      el.style.transform = 'translateX(20px)';
      el.style.transition = '0.3s ease';
      setTimeout(() => el.remove(), 300);
    }, duration);
  }

  // ── SENTIMENT RENDERING ───────────────────────────────────────────────────
  function sentimentBadge(sentiment) {
    const cfg = {
      positive: { label: '😊 Positif', cls: 'badge-positive' },
      negative: { label: '😠 Negatif', cls: 'badge-negative' },
      neutral:  { label: '😐 Netral',  cls: 'badge-neutral' }
    };
    const c = cfg[sentiment] || cfg.neutral;
    return `<span class="sentiment-badge ${c.cls}">${c.label}</span>`;
  }

  function renderSingleResult(analysis, containerEl) {
    const { sentiment, score, posScore, negScore, neutralScore, keywords, wordCount } = analysis;
    containerEl.innerHTML = `
      <div class="single-result">
        <div class="result-sentiment-row">
          ${sentimentBadge(sentiment)}
          <span style="font-family:var(--font-mono);font-size:0.8rem;color:var(--text-secondary)">
            ${wordCount} kata dianalisis
          </span>
        </div>

        <div style="margin-bottom:0.4rem;font-size:0.75rem;color:var(--text-secondary)">Positif</div>
        <div class="result-score-bar">
          <div class="result-score-fill fill-positive" style="width:${posScore}%"></div>
        </div>

        <div style="margin-bottom:0.4rem;font-size:0.75rem;color:var(--text-secondary)">Negatif</div>
        <div class="result-score-bar">
          <div class="result-score-fill fill-negative" style="width:${negScore}%"></div>
        </div>

        <div style="margin-bottom:0.4rem;font-size:0.75rem;color:var(--text-secondary)">Netral</div>
        <div class="result-score-bar">
          <div class="result-score-fill fill-neutral" style="width:${neutralScore}%"></div>
        </div>

        <div class="result-score-labels">
          <span>Positif ${posScore}%</span>
          <span>Negatif ${negScore}%</span>
          <span>Netral ${neutralScore}%</span>
        </div>

        ${keywords.positive.length || keywords.negative.length ? `
        <div style="margin-bottom:0.6rem;font-size:0.75rem;color:var(--text-secondary);text-transform:uppercase;letter-spacing:1px">Kata Kunci Terdeteksi</div>
        <div class="result-keywords">
          ${keywords.positive.map(k => `<span class="keyword-tag pos">+${k}</span>`).join('')}
          ${keywords.negative.map(k => `<span class="keyword-tag neg">-${k}</span>`).join('')}
        </div>` : '<div style="color:var(--text-muted);font-size:0.8rem">Tidak ada kata kunci sentiment terdeteksi</div>'}
      </div>
    `;
  }

  // ── VIDEO INFO ────────────────────────────────────────────────────────────
  function renderVideoInfo(info, yt) {
    const d = new Date(info.publishedAt);
    return `
      <div class="video-info-card">
        <img class="video-thumbnail" src="${info.thumbnail}" alt="Thumbnail" onerror="this.src='data:image/svg+xml,<svg xmlns=%22http://www.w3.org/2000/svg%22 width=%22200%22 height=%22112%22><rect fill=%22%2313131a%22 width=%22200%22 height=%22112%22/><text x=%22100%22 y=%2260%22 text-anchor=%22middle%22 fill=%22%2344445a%22 font-size=%2214%22>No Image</text></svg>'"/>
        <div class="video-meta">
          <div class="video-title">${escapeHtml(info.title)}</div>
          <div class="video-channel">📺 ${escapeHtml(info.channel)}</div>
          <div class="video-stats">
            <div class="stat-item">
              <div class="stat-label">Views</div>
              <div class="stat-value">👁 ${yt.formatNumber(info.viewCount)}</div>
            </div>
            <div class="stat-item">
              <div class="stat-label">Komentar</div>
              <div class="stat-value">💬 ${yt.formatNumber(info.commentCount)}</div>
            </div>
            <div class="stat-item">
              <div class="stat-label">Likes</div>
              <div class="stat-value">👍 ${yt.formatNumber(info.likeCount)}</div>
            </div>
            <div class="stat-item">
              <div class="stat-label">Upload</div>
              <div class="stat-value" style="font-size:0.8rem">${d.toLocaleDateString('id-ID', {year:'numeric',month:'short',day:'numeric'})}</div>
            </div>
          </div>
        </div>
      </div>
    `;
  }

  // ── CHART ─────────────────────────────────────────────────────────────────
  function renderChart(stats) {
    const max = Math.max(stats.counts.positive, stats.counts.negative, stats.counts.neutral, 1);
    return `
      <div class="chart-card">
        <div class="chart-title">Distribusi Sentiment Komentar</div>
        <div class="bar-chart">
          <div class="bar-row">
            <div class="bar-row-label">😊 Positif</div>
            <div class="bar-track">
              <div class="bar-fill" style="width:0%;background:var(--positive)" data-width="${Math.round((stats.counts.positive/max)*100)}%"></div>
            </div>
            <div class="bar-val">${stats.counts.positive}</div>
          </div>
          <div class="bar-row">
            <div class="bar-row-label">😠 Negatif</div>
            <div class="bar-track">
              <div class="bar-fill" style="width:0%;background:var(--negative)" data-width="${Math.round((stats.counts.negative/max)*100)}%"></div>
            </div>
            <div class="bar-val">${stats.counts.negative}</div>
          </div>
          <div class="bar-row">
            <div class="bar-row-label">😐 Netral</div>
            <div class="bar-track">
              <div class="bar-fill" style="width:0%;background:var(--neutral)" data-width="${Math.round((stats.counts.neutral/max)*100)}%"></div>
            </div>
            <div class="bar-val">${stats.counts.neutral}</div>
          </div>
        </div>
      </div>
    `;
  }

  function animateBars() {
    setTimeout(() => {
      document.querySelectorAll('.bar-fill[data-width]').forEach(el => {
        el.style.width = el.dataset.width;
      });
    }, 100);
  }

  // ── SUMMARY ───────────────────────────────────────────────────────────────
  function renderSummary(stats) {
    return `
      <div class="summary-grid">
        <div class="summary-card positive">
          <div class="summary-icon">😊</div>
          <div class="summary-count">${stats.counts.positive}</div>
          <div class="summary-label">Positif</div>
          <div class="summary-pct">${stats.percentages.positive}% dari total</div>
        </div>
        <div class="summary-card negative">
          <div class="summary-icon">😠</div>
          <div class="summary-count">${stats.counts.negative}</div>
          <div class="summary-label">Negatif</div>
          <div class="summary-pct">${stats.percentages.negative}% dari total</div>
        </div>
        <div class="summary-card neutral">
          <div class="summary-icon">😐</div>
          <div class="summary-count">${stats.counts.neutral}</div>
          <div class="summary-label">Netral</div>
          <div class="summary-pct">${stats.percentages.neutral}% dari total</div>
        </div>
      </div>
    `;
  }

  // ── COMMENTS ──────────────────────────────────────────────────────────────
  function renderComments(analyzed, filter = 'all') {
    const filtered = filter === 'all' ? analyzed : analyzed.filter(c => c.analysis?.sentiment === filter);
    if (!filtered.length) return '<div style="color:var(--text-muted);font-size:0.875rem;padding:1rem 0">Tidak ada komentar untuk ditampilkan</div>';

    return filtered.map(c => {
      const s = c.analysis?.sentiment || 'neutral';
      const initials = c.author ? c.author.slice(0, 2).toUpperCase() : '??';
      const avatarColors = { positive: '#2ec4b6', negative: '#e63946', neutral: '#f9c74f' };
      return `
        <div class="comment-item ${s}">
          <div class="comment-avatar" style="color:${avatarColors[s]}">${initials}</div>
          <div class="comment-body">
            <div class="comment-meta">
              <div class="comment-author">${escapeHtml(c.author || 'Anonim')}</div>
              ${sentimentBadge(s)}
            </div>
            <div class="comment-text">${escapeHtml(c.text)}</div>
          </div>
        </div>
      `;
    }).join('');
  }

  // ── HELPERS ───────────────────────────────────────────────────────────────
  function escapeHtml(str) {
    return String(str).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
  }

  function showLoader(id, message = 'Memproses...') {
    const el = document.getElementById(id);
    if (el) { el.querySelector?.('.loader-msg') && (el.querySelector('.loader-msg').textContent = message); el.classList.add('show'); }
  }

  function hideLoader(id) {
    const el = document.getElementById(id);
    if (el) el.classList.remove('show');
  }

  return { toast, sentimentBadge, renderSingleResult, renderVideoInfo, renderChart, renderSummary, renderComments, animateBars, escapeHtml };
})();

export default UI;
