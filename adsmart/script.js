/**
 * Adsmart — script.js
 * Programmatic display banner layout engine for rendering image, video, and iframe ads cards.
 */

/* ── CONFIG ── */
const CONFIG = {
  API_URL: 'https://script.google.com/macros/s/AKfycbxC1yzCIENSxfk03AYx-r56V3PjD1DRpLb7AJCU0JVufqheEc715Xt8vmM6sNARbY8/exec',
  WHATSAPP: '918433698792',
  WA_MSG:   'Hi, I want to rent an ad banner slot on Adsmart',
  PER_PAGE: 16,
};

/* ── STATE ── */
let allItems      = [];
let filtered      = [];
let page          = 1;
let isLoading     = false;
let hasMore       = true;
let searchQuery   = '';
let filterCat     = '';
let filterCountry = '';
let sortBy        = 'recent';

/* ── DOM CACHE ── */
const grid          = document.getElementById('bentoGrid');
const searchInput   = document.getElementById('searchInput');
const categoryFilter = document.getElementById('categoryFilter');
const countryFilter  = document.getElementById('countryFilter');
const sortFilter    = document.getElementById('sortFilter');
const clearBtn      = document.getElementById('clearFilters');
const shuffleBtn    = document.getElementById('shuffleBtn');
const themeBtn      = document.getElementById('themeToggle');
const filterToggle  = document.getElementById('filterToggle');
const filterBar     = document.getElementById('filterBar');
const scrollTrigger = document.getElementById('scrollTrigger');
const loadingMore   = document.getElementById('loadingMore');

/* ── THEME INITIALIZATION ── */
const savedTheme = localStorage.getItem('adsmart_theme') || 'dark';
document.documentElement.setAttribute('data-theme', savedTheme);

themeBtn.addEventListener('click', () => {
  const current = document.documentElement.getAttribute('data-theme');
  const next = current === 'dark' ? 'light' : 'dark';
  document.documentElement.setAttribute('data-theme', next);
  localStorage.setItem('adsmart_theme', next);
});

filterToggle.addEventListener('click', () => filterBar.classList.toggle('open'));

/* ── FETCH INVENTORY DATA ── */
async function fetchData() {
  grid.innerHTML = `<div class="loading-state"><div class="spinner"></div><p>Fetching active ad slot network…</p></div>`;
  try {
    const res  = await fetch(CONFIG.API_URL);
    const data = await res.json();
    allItems = processAdInventory(data.tools || []);
  } catch (err) {
    console.warn('API connection dropped, rendering fallback matrix framework.');
    allItems = generateFullInventoryMatrix([]);
  }
  
  if (allItems.length < 50) {
    allItems = generateFullInventoryMatrix(allItems);
  }

  populateFilters();
  applyFilters();
}

/* ── NORMALIZE AD DATA CORES ── */
function processAdInventory(ads) {
  return ads.map(t => ({
    id:          t.id          || Math.random(),
    name:        t.name        || 'Available Slot Space',
    description: t.description || 'Display placement available for custom brand campaigns.',
    category:    t.category    || 'Banner Placement',
    country:     t.country     || 'Global',
    website:     t.website     || '#',
    pricing:     t.pricing     || 'Available',
    image:       t.image       || '',
    tags:        parseTags(t.tags),
    sponsored:   t.sponsored === true || t.sponsored === 'TRUE',
    affiliate:   t.affiliate  === true || t.affiliate  === 'TRUE',
    featured:    t.featured   === true || t.featured   === 'TRUE',
    dateAdded:   t.dateAdded  || '',
  }));
}

function parseTags(raw) {
  if (!raw) return [];
  if (Array.isArray(raw)) return raw;
  return raw.split(';').map(s => s.trim()).filter(Boolean);
}

/* ── EXPAND DATA ARRAY TO EXACTLY 50 COMPLIANT SLOTS ── */
function generateFullInventoryMatrix(existingItems) {
  const finalArray = [...existingItems];
  const formatsList = [
    { name: 'Wide Skyscraper Slot', cat: '160x600 Ad', size: '160x600' },
    { name: 'Medium Rectangle Space', cat: '300x250 Ad', size: '300x250' },
    { name: 'Leaderboard Placement', cat: '728x90 Ad', size: '728x90' },
    { name: 'Advertiser Native Frame', cat: '16:9 Display', size: '16-9' },
    { name: 'Premium Square Grid Unit', cat: '1:1 Display', size: '1-1' },
    { name: 'Vertical Story Channel', cat: '9:16 Display', size: '9-16' }
  ];

  while (finalArray.length < 50) {
    const currentLength = finalArray.length;
    const formatSpec = formatsList[currentLength % formatsList.length];
    
    finalArray.push({
      id:          100 + currentLength,
      name:        `${formatSpec.name} #${currentLength + 1}`,
      description: 'Space Available',
      category:    formatSpec.cat,
      country:     currentLength % 2 === 0 ? 'India' : 'Global',
      website:     '#',
      pricing:     'Rent Space',
      image:       '', 
      tags:        [formatSpec.size, 'Network'],
      sponsored:   currentLength % 2 === 0, 
      affiliate:   false,
      featured:    currentLength % 3 === 0,
      dateAdded:   '2026-05-17'
    });
  }
  return finalArray;
}

/* ── POPULATE DROPDOWNS ── */
function populateFilters() {
  const cats      = [...new Set(allItems.map(i => i.category).filter(Boolean))].sort();
  const countries = [...new Set(allItems.map(i => i.country).filter(Boolean))].sort();

  categoryFilter.innerHTML = '<option value="">All Formats</option>' +
    cats.map(c => `<option value="${c}">${c}</option>`).join('');

  countryFilter.innerHTML = '<option value="">All Regions</option>' +
    countries.map(c => `<option value="${c}">${c}</option>`).join('');
}

/* ── APPLY CONTROLS ── */
function applyFilters() {
  const q = searchQuery.toLowerCase();
  filtered = allItems.filter(item => {
    const matchSearch = !q ||
      item.name.toLowerCase().includes(q) ||
      item.description.toLowerCase().includes(q) ||
      item.category.toLowerCase().includes(q);
    const matchCat     = !filterCat     || item.category === filterCat;
    const matchCountry = !filterCountry || item.country  === filterCountry;
    return matchSearch && matchCat && matchCountry;
  });

  page    = 1;
  hasMore = true;
  grid.innerHTML = '';
  loadPage();
}

/* ── RENDER ENGINE LOOP ── */
function loadPage() {
  if (isLoading) return;
  isLoading = true;
  loadingMore.style.display = 'flex';

  const start = (page - 1) * CONFIG.PER_PAGE;
  const slice = filtered.slice(start, start + CONFIG.PER_PAGE);

  if (slice.length === 0 && page === 1) {
    grid.innerHTML = `<div class="loading-state"><p style="color:var(--text-3)">No ad positions active.</p></div>`;
    loadingMore.style.display = 'none';
    isLoading = false;
    return;
  }

  slice.forEach((item, i) => {
    const card = buildProgrammaticCard(item);
    card.style.animationDelay = `${i * 0.02}s`;
    grid.appendChild(card);
  });

  page++;
  hasMore = (page - 1) * CONFIG.PER_PAGE < filtered.length;
  isLoading = false;
  loadingMore.style.display = 'none';
}

/* ── INJECT LIVE IFRAME BANNER SCRIPTS OR DIRECT ADVERTISER CARDS ── */
function buildProgrammaticCard(item) {
  const card = document.createElement('div');
  card.className = 'ad-bento-item';

  // Apply explicit sizing tags for grid masonry sync
  if (item.tags.includes('160x600')) card.classList.add('size-160-600');
  else if (item.tags.includes('300x250')) card.classList.add('size-300-250');
  else if (item.tags.includes('728x90')) card.classList.add('size-728-90');
  else if (item.tags.includes('16-9')) card.classList.add('ratio-16-9');
  else if (item.tags.includes('1-1')) card.classList.add('ratio-1-1');
  else if (item.tags.includes('9-16')) card.classList.add('ratio-9-16');

  // If item is set to true for sponsored, invoke the native scripts directly inside secure sandboxed iframes
  if (item.sponsored === true) {
    let scriptKey = '';
    let width = 300, height = 250;

    if (item.tags.includes('160x600')) { scriptKey = 'bda1b73882d1279465aa414997c543ad'; width = 160; height = 600; }
    else if (item.tags.includes('300x250')) { scriptKey = '874c3e24c8e4e0ac1e54e69c3867102e'; width = 300; height = 250; }
    else if (item.tags.includes('728x90')) { scriptKey = '75beff15f4995307dc48eb9743360ea7'; width = 728; height = 90; }

    if (!scriptKey) scriptKey = '874c3e24c8e4e0ac1e54e69c3867102e';

    const iframeSrcDoc = `
      <!DOCTYPE html>
      <html>
      <body style="margin:0; padding:0; display:flex; justify-content:center; align-items:center; background:transparent;">
        <script>
          atOptions = { 'key' : '${scriptKey}', 'format' : 'iframe', 'height' : ${height}, 'width' : ${width}, 'params' : {} };
        </script>
        <script src="https://www.highperformanceformat.com/${scriptKey}/invoke.js"></script>
      </body>
      </html>
    `;

    card.innerHTML = `
      <div class="programmatic-script-wrapper">
        <iframe srcdoc="${iframeSrcDoc.replace(/"/g, '&quot;')}" width="${width}" height="${height}" frameborder="0" scrolling="no" style="border:none; overflow:hidden;"></iframe>
      </div>
      <div class="script-overlay-badge">Live Banner Script</div>
    `;
    return card;
  }

  // ELSE: Build the clean empty reservation or direct client ad format card
  let mediaPlaceholder = '';
  if (item.image) {
    const isVideo = item.image.match(/\.(mp4|webm|ogg)/i) || item.image.includes('video');
    if (isVideo) {
      mediaPlaceholder = `
        <div class="classified-media-frame">
          <video class="classified-video" loop muted playsinline>
            <source src="${item.image}" type="video/mp4">
          </video>
          <div class="video-play-indicator">▶ Click Video to Play</div>
        </div>
      `;
    } else {
      mediaPlaceholder = `
        <div class="classified-media-frame">
          <img src="${item.image}" alt="${item.name}" loading="lazy" />
        </div>
      `;
    }
  } else {
    mediaPlaceholder = `
      <div class="blank-spot-graphic">
        <div class="graphic-logo">⬢</div>
        <div class="format-label">${item.category}</div>
      </div>
    `;
  }

  card.innerHTML = `
    ${mediaPlaceholder}
    <div class="classified-text-layer">
      <div>
        <div class="classified-title-row">
          <h4>${item.name}</h4>
          <span class="spot-badge">RESERVE</span>
        </div>
        <p class="classified-desc-text">${item.description}</p>
      </div>
      <div class="classified-footer-row">
        <span class="region-marker">${item.country}</span>
        <button class="action-btn-trigger">${item.pricing || 'BOOK SPOT'}</button>
      </div>
    </div>
  `;

  // Interaction handlers
  card.addEventListener('click', () => {
    const video = card.querySelector('.classified-video');
    if (video) {
      const indicator = card.querySelector('.video-play-indicator');
      if (video.paused) {
        video.play();
        if (indicator) indicator.style.display = 'none';
        return;
      } else {
        video.pause();
        if (indicator) { indicator.style.display = 'flex'; indicator.textContent = '⏸ Paused'; }
        return;
      }
    }
    const destination = item.website === '#' ? `https://wa.me/${CONFIG.WHATSAPP}?text=Hi, I want to reserve slot tracking node ID: ${item.id} (${item.category}) on Adsmart` : item.website;
    window.open(destination, '_blank');
  });

  return card;
}

/* ── INFINITE SCROLL MONITORING ── */
const observer = new IntersectionObserver(entries => {
  if (entries[0].isIntersecting && hasMore && !isLoading) loadPage();
}, { rootMargin: '400px' });
observer.observe(scrollTrigger);

/* ── CONTROLS EVENT HANDLERS ── */
searchInput.addEventListener('input', e => { searchQuery = e.target.value; applyFilters(); });
categoryFilter.addEventListener('change', e => { filterCat = e.target.value; applyFilters(); });
countryFilter.addEventListener('change',  e => { filterCountry = e.target.value; applyFilters(); });
sortFilter.addEventListener('change',     e => { sortBy = e.target.value; applyFilters(); });

clearBtn.addEventListener('click', () => {
  searchQuery = ''; filterCat = ''; filterCountry = ''; sortBy = 'recent';
  searchInput.value = ''; categoryFilter.value = ''; countryFilter.value  = ''; sortFilter.value = 'recent';
  applyFilters();
});

shuffleBtn.addEventListener('click', () => {
  filtered = [...filtered].sort(() => Math.random() - 0.5);
  page = 1; hasMore = true; grid.innerHTML = ''; loadPage();
});

/* ── STARTUP UP RUN ── */
fetchData();