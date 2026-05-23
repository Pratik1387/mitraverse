/**
 * SurfAI — script.js
 * Simple, clean JS to fetch from Google Sheet and render bento grid cards.
 */

/* ── CONFIG ── */
const CONFIG = {
  API_URL: 'https://script.google.com/macros/s/AKfycbx6cgqSIzQInq7Sax-2Zi-g58VRBKK0Dw1qmslVDKgJIDdG619s-C72vpylQr2JAFqX/exec',
  WHATSAPP: '918433698792',
  WA_MSG:   'Hi, I want to list my AI tool on SurfAI',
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

/* ── DOM ── */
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

/* ── THEME ── */
const savedTheme = localStorage.getItem('surfai_theme') || 'dark';
document.documentElement.setAttribute('data-theme', savedTheme);

themeBtn.addEventListener('click', () => {
  const current = document.documentElement.getAttribute('data-theme');
  const next = current === 'dark' ? 'light' : 'dark';
  document.documentElement.setAttribute('data-theme', next);
  localStorage.setItem('surfai_theme', next);
});

/* ── FILTER PANEL ── */
filterToggle.addEventListener('click', () => filterBar.classList.toggle('open'));

/* ── FETCH DATA ── */
async function fetchData() {
  grid.innerHTML = `<div class="loading-state"><div class="spinner"></div><p>Fetching AI tools…</p></div>`;
  try {
    const res  = await fetch(CONFIG.API_URL);
    const data = await res.json();
    allItems = processTools(data.tools || []);
  } catch (err) {
    console.warn('API failed, using sample data:', err);
    allItems = sampleData();
  }
  populateFilters();
  applyFilters();
}

/* ── PROCESS TOOLS (normalize sheet data) ── */
function processTools(tools) {
  return tools.map(t => ({
    id:          t.id          || Math.random(),
    name:        t.name        || 'Unnamed',
    description: t.description || '',
    category:    t.category    || '',
    country:     t.country     || '',
    website:     t.website     || '#',
    pricing:     t.pricing     || '',
    tags:        parseTags(t.tags),
    sponsored:   t.sponsored === true || t.sponsored === 'TRUE',
    affiliate:   t.affiliate  === true || t.affiliate  === 'TRUE',
    featured:    t.featured   === true || t.featured   === 'TRUE',
    dateAdded:   t.dateAdded  || '',
  }));
}

/* ── PARSE SEMICOLON TAGS ── */
function parseTags(raw) {
  if (!raw) return [];
  if (Array.isArray(raw)) return raw;
  return raw.split(';').map(s => s.trim()).filter(Boolean);
}

/* ── POPULATE FILTER DROPDOWNS ── */
function populateFilters() {
  const cats      = [...new Set(allItems.map(i => i.category).filter(Boolean))].sort();
  const countries = [...new Set(allItems.map(i => i.country).filter(Boolean))].sort();

  categoryFilter.innerHTML = '<option value="">All Categories</option>' +
    cats.map(c => `<option value="${c}">${c}</option>`).join('');

  countryFilter.innerHTML = '<option value="">All Countries</option>' +
    countries.map(c => `<option value="${c}">${c}</option>`).join('');
}

/* ── APPLY FILTERS + SORT ── */
function applyFilters() {
  const q = searchQuery.toLowerCase();
  filtered = allItems.filter(item => {
    const matchSearch = !q ||
      item.name.toLowerCase().includes(q) ||
      item.description.toLowerCase().includes(q) ||
      item.category.toLowerCase().includes(q) ||
      item.tags.some(t => t.toLowerCase().includes(q));
    const matchCat     = !filterCat     || item.category === filterCat;
    const matchCountry = !filterCountry || item.country  === filterCountry;
    return matchSearch && matchCat && matchCountry;
  });

  // Sort
  if (sortBy === 'name-asc')  filtered.sort((a,b) => a.name.localeCompare(b.name));
  if (sortBy === 'name-desc') filtered.sort((a,b) => b.name.localeCompare(a.name));
  if (sortBy === 'trending')  filtered.sort((a,b) => (b.featured ? 1 : 0) - (a.featured ? 1 : 0));
  if (sortBy === 'recent')    filtered.sort((a,b) => new Date(b.dateAdded) - new Date(a.dateAdded));

  page    = 1;
  hasMore = true;
  grid.innerHTML = '';
  loadPage();
}

/* ── LOAD A PAGE OF CARDS ── */
function loadPage() {
  if (isLoading) return;
  isLoading = true;
  loadingMore.style.display = 'flex';

  const start = (page - 1) * CONFIG.PER_PAGE;
  const slice = filtered.slice(start, start + CONFIG.PER_PAGE);

  if (slice.length === 0 && page === 1) {
    grid.innerHTML = `<div class="loading-state"><p style="color:var(--text-3)">No AI tools found.</p></div>`;
    loadingMore.style.display = 'none';
    isLoading = false;
    return;
  }

// Base dynamic element trackers
  let toolItemCounter = start;

  slice.forEach((item, i) => {
    toolItemCounter++;

    // Check if we hit our repeating interval after every 6 tools
    if (toolItemCounter > 0 && toolItemCounter % 3 === 0) {
      
      // Calculate a rotation cycle (1, 2, or 0) to swap cards continuously
      const rotationCycle = (toolItemCounter / 3) % 3;

      if (rotationCycle === 1) {
        const waPlacementCard = buildWACard();
        waPlacementCard.style.animationDelay = `${i * 0.04}s`;
        grid.appendChild(waPlacementCard);
      } else if (rotationCycle === 2) {
        const displayAdCard = buildAdCard();
        displayAdCard.style.animationDelay = `${i * 0.04}s`;
        grid.appendChild(displayAdCard);
      } else if (rotationCycle === 0) {
        const dynamicAffiliateCard = buildAffiliatePromoCard();
        dynamicAffiliateCard.style.animationDelay = `${i * 0.04}s`;
        grid.appendChild(dynamicAffiliateCard);
      }
    }

    // Render current active tool index card row link tracking entry
    const card = buildCard(item);
    card.style.animationDelay = `${i * 0.04}s`;
    grid.appendChild(card);
  });

  page++;
  hasMore = (page - 1) * CONFIG.PER_PAGE < filtered.length;
  isLoading = false;
  loadingMore.style.display = 'none';
}

/* ── BUILD CARD ── */
function buildCard(item) {
  const card = document.createElement('div');
  card.className = 'ai-card';

  // Size: wide if featured OR sponsored
  if (item.featured || item.sponsored) card.classList.add('wide');

  // Accent border type
  if (item.featured)  card.classList.add('featured');
  if (item.sponsored) card.classList.add('sponsored');
  if (item.affiliate) card.classList.add('affiliate');

  // Badge
  let badge = '';
  if (item.sponsored) badge = `<span class="badge badge-sponsored">Sponsored</span>`;
  else if (item.featured) badge = `<span class="badge badge-featured">Featured</span>`;
  else if (item.affiliate) badge = `<span class="badge badge-affiliate">Affiliate</span>`;

  // Logo: first 2 initials or image
  const initials = item.name.split(' ').map(w => w[0]).join('').toUpperCase().slice(0, 2);

  // Tags (max 4)
  const tagHTML = item.tags.slice(0, 4)
    .map(t => `<span class="tag">${t}</span>`).join('');

  card.innerHTML = `
    <div class="card-head">
      <div class="card-logo">${initials}</div>
      ${badge}
    </div>
    <div class="card-title">${item.name}</div>
    <p class="card-desc">${item.description}</p>
    ${tagHTML ? `<div class="card-tags">${tagHTML}</div>` : ''}
    <div class="card-foot">
      <span class="card-country">
        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><path d="M2 12h20M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/></svg>
        ${item.country}
      </span>
      <button class="card-explore" onclick="event.stopPropagation(); window.open('${item.website}','_blank')">EXPLORE</button>
    </div>
  `;

  // Entire card clickable
  card.addEventListener('click', () => window.open(item.website, '_blank'));

  return card;
}

/* ── BUILD WHATSAPP CARD (List Your AI Tool) ── */
function buildWACard() {
  const wa  = document.createElement('div');
  wa.className = 'empty-card wide'; // Added wide variant to blend into bento structures layout mesh
  const url = `https://wa.me/${CONFIG.WHATSAPP}?text=${encodeURIComponent(CONFIG.WA_MSG)}`;
  wa.innerHTML = `
    <div class="empty-card-icon">➕</div>
    <div class="empty-card-title">List Your AI Tool</div>
    <p class="empty-card-sub">Join SurfAI as a publisher and reach thousands of AI enthusiasts instantly across our discovery grid system layouts.</p>
    <a href="${url}" target="_blank" rel="noopener" class="wa-btn" onclick="event.stopPropagation()">
      <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.67-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.076 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421-7.403h-.004a9.87 9.87 0 00-9.746 9.798c0 2.614.75 5.153 2.177 7.36l-2.313 8.433 8.62-2.252c2.159 1.141 4.577 1.753 7.1 1.753 5.487 0 9.963-4.441 9.963-9.948 0-2.659-.949-5.159-2.868-7.193-1.92-2.034-4.686-3.143-7.561-3.143z"/></svg>
      Contact on WhatsApp
    </a>
  `;
  wa.addEventListener('click', () => window.open(url, '_blank'));
  return wa;
}

/* ── BUILD ADVERTISEMENT CARD ── */
function buildAdCard() {
  const ad = document.createElement('div');
  ad.className = 'ai-card empty-card sponsored'; // Blends custom styles into dashboard setups
  ad.innerHTML = `
    <div style="display: flex; flex-direction: column; justify-content: center; align-items: center; text-align: center; height: 100%; padding: 10px;">
      <span class="badge badge-sponsored" style="margin-bottom: 12px; position: static;">SPONSORED SLOT</span>
      <div style="font-size: 1.1rem; font-weight: 600; color: var(--text-1); margin-bottom: 6px;">Advertise Your Brand Here</div>
      <p style="font-size: 0.85rem; color: var(--text-3); max-width: 240px; margin: 0 auto 16px;">Get massive impressions from real developers and technology project managers daily.</p>
      <button class="card-explore" style="background: var(--accent-1); color: #fff; border: none; padding: 6px 14px; border-radius: 6px; font-size: 0.75rem; font-weight: bold; cursor: pointer;">BOOK SLOT</button>
    </div>
  `;
  
  // Set your desired custom link destination tracking setup for slots booking actions
  const bookingUrl = `https://wa.me/${CONFIG.WHATSAPP}?text=${encodeURIComponent('Hi, I want to book an ad slot banner space on SurfAI')}`;
  ad.addEventListener('click', () => window.open(bookingUrl, '_blank'));
  return ad;
}

/* ── BUILD AFFILIATE DEAL CARD ── */
function buildAffiliatePromoCard() {
  const aff = document.createElement('div');
  aff.className = 'ai-card wide affiliate';
  aff.innerHTML = `
    <div class="card-head">
      <div class="card-logo">🔥</div>
      <span class="badge badge-affiliate">FEATURED DEAL</span>
    </div>
    <div class="card-title">Exclusive Partner Productivity Offer</div>
    <p class="card-desc">Upgrade your engineering tech stack workflows today. Get an exclusive 20% discount on runtime processing tools using our unified community network access tracker tracking portal.</p>
    <div class="card-foot">
      <span class="card-country" style="color: #10b981; font-weight: 600;">SAVE 20% NOW</span>
      <button class="card-explore">CLAIM DEAL</button>
    </div>
  `;

  const affiliateUrl = 'https://your-affiliate-link-here.com';
  aff.addEventListener('click', () => window.open(affiliateUrl, '_blank'));
  return aff;
}

/* ── INFINITE SCROLL ── */
const observer = new IntersectionObserver(entries => {
  if (entries[0].isIntersecting && hasMore && !isLoading) loadPage();
}, { rootMargin: '400px' });
observer.observe(scrollTrigger);

/* ── EVENT LISTENERS ── */
searchInput.addEventListener('input', e => {
  searchQuery = e.target.value;
  applyFilters();
});

categoryFilter.addEventListener('change', e => { filterCat = e.target.value; applyFilters(); });
countryFilter.addEventListener('change',  e => { filterCountry = e.target.value; applyFilters(); });
sortFilter.addEventListener('change',     e => { sortBy = e.target.value; applyFilters(); });

clearBtn.addEventListener('click', () => {
  searchQuery = ''; filterCat = ''; filterCountry = ''; sortBy = 'recent';
  searchInput.value = '';
  categoryFilter.value = '';
  countryFilter.value  = '';
  sortFilter.value     = 'recent';
  applyFilters();
});

shuffleBtn.addEventListener('click', () => {
  filtered = [...filtered].sort(() => Math.random() - 0.5);
  page = 1; hasMore = true;
  grid.innerHTML = '';
  loadPage();
});

/* ── SAMPLE FALLBACK DATA ── */
function sampleData() {
  return [
    { id:1, name:'ChatGPT',        description:'Advanced AI chatbot by OpenAI. Write, code, analyse, create — all in one conversational interface.', category:'Conversational AI', country:'United States', website:'https://chat.openai.com',         pricing:'Free',         tags:['ChatBot','Writing','Code','Analysis'], sponsored:false, affiliate:false, featured:true,  dateAdded:'2024-01-01' },
    { id:2, name:'Midjourney',     description:'Turn text prompts into breathtaking images. Widely used for creative design and concept art.',          category:'Image Generation', country:'United States', website:'https://www.midjourney.com',         pricing:'Subscription', tags:['Image','Design','Art'],               sponsored:true,  affiliate:false, featured:true,  dateAdded:'2024-01-02' },
    { id:3, name:'Runway',         description:'AI-powered video editing and generation. Create and edit professional-grade videos with text prompts.',  category:'Video Creation',  country:'United States', website:'https://runwayml.com',               pricing:'Free/Pro',     tags:['Video','Editing','Creation'],         sponsored:false, affiliate:true,  featured:false, dateAdded:'2024-01-03' },
    { id:4, name:'GitHub Copilot', description:'Your AI pair programmer. Write better code faster with contextual suggestions inside your IDE.',        category:'Code Generation', country:'United States', website:'https://github.com/features/copilot', pricing:'Subscription', tags:['Code','Programming','Developer'],         sponsored:false, affiliate:false, featured:true,  dateAdded:'2024-01-04' },
    { id:5, name:'Jasper',         description:'AI writing assistant for marketing teams. Generate on-brand copy at scale for any channel.',            category:'Content Writing', country:'United States', website:'https://www.jasper.ai',              pricing:'Subscription', tags:['Writing','Marketing','Content'],      sponsored:false, affiliate:false, featured:false, dateAdded:'2024-01-05' },
    { id:6, name:'ElevenLabs',     description:'Text-to-speech that sounds truly human. Clone voices, create audiobooks and podcasts with AI.',         category:'Audio & Voice',   country:'United States', website:'https://elevenlabs.io',               pricing:'Free/Paid',    tags:['Audio','Voice','TTS'],               sponsored:true,  affiliate:false, featured:false, dateAdded:'2024-01-06' },
    { id:7, name:'Notion AI',      description:'AI built right inside your workspace. Summarise, brainstorm, draft docs and organise notes instantly.', category:'Productivity',    country:'United States', website:'https://www.notion.so',              pricing:'Free/Pro',     tags:['Productivity','Notes','Workspace'],   sponsored:false, affiliate:false, featured:false, dateAdded:'2024-01-07' },
    { id:8, name:'Descript',       description:'Edit video and audio by editing text. Remove filler words, clone your voice, publish everywhere.',      category:'Video Creation',  country:'United States', website:'https://www.descript.com',           pricing:'Free/Pro',     tags:['Video','Podcast','Editing'],          sponsored:false, affiliate:true,  featured:false, dateAdded:'2024-01-08' },
  ];
}

/* ── INIT ── */
fetchData();