// ============================================================
//  NGOMitra — script.js
//  Fetches from GAS JSON API — works on Netlify & anywhere
// ============================================================

var CONFIG = {
  whatsappNumber: "918433698792",
  listingFee:     "₹99",
  upiId:          "7021386859@UPI",
  ctaEvery:       3,
  gasURL:         "https://script.google.com/macros/s/AKfycbxFymnTqNbFjngOxY_l9NWMFUXz2I3IFhnwhnBbn7XnoUD9VBNwpQDTgGUvoXI1TwLV/exec"
};

var DEMO_NGOS = [
  { name:"Smile Foundation India", year:"2002", tags:"Medical,Education,Children", tags_array:["Medical","Education","Children"], cin:"U85300DL2002NPL114457", pan:"AAACS1234B", phone:"+91-011-43123700", location:"New Delhi, Delhi", maps_query:"Smile Foundation New Delhi", media_url:"https://images.unsplash.com/photo-1488521787991-ed7bbaae773c?w=600&q=80", donate_url:"https://www.smilefoundationindia.org/donate/", is_featured:true },
  { name:"HelpAge India", year:"1978", tags:"Old Age Home,Medical,Emergency", tags_array:["Old Age Home","Medical","Emergency"], cin:"", pan:"", phone:"+91-11-41688955", location:"New Delhi, Delhi", maps_query:"HelpAge India New Delhi", media_url:"https://images.unsplash.com/photo-1516307365426-bea591f05011?w=600&q=80", donate_url:"https://www.helpageindia.org/donate/", is_featured:false },
  { name:"Goonj", year:"1999", tags:"Emergency,Rehab,Environment", tags_array:["Emergency","Rehab","Environment"], cin:"", pan:"", phone:"+91-11-41401216", location:"New Delhi, Delhi", maps_query:"Goonj New Delhi", media_url:"https://images.unsplash.com/photo-1593113630400-ea4288922559?w=600&q=80", donate_url:"https://goonj.org/donate/", is_featured:true }
];

var allNGOs = [], activeTag = "all", searchQuery = "";

document.addEventListener("DOMContentLoaded", function() {
  bindFilterEvents();
  loadNGOs();
});

function loadNGOs() {
  setLoading(true);
  fetch(CONFIG.gasURL)
    .then(function(r) { return r.json(); })
    .then(function(data) {
      if (data && data.status === "success" && Array.isArray(data.ngos) && data.ngos.length > 0) {
        allNGOs = data.ngos;
      } else {
        allNGOs = DEMO_NGOS;
      }
      updateStat();
      renderGrid();
    })
    .catch(function() {
      allNGOs = DEMO_NGOS;
      updateStat();
      renderGrid();
    });
}

function setLoading(on) {
  if (on) document.getElementById("bentoGrid").innerHTML =
    '<div class="bento__loading"><div class="spinner"></div><p>Fetching NGOs…</p></div>';
}

function updateStat() {
  var el = document.getElementById("stat-count");
  if (el) el.textContent = allNGOs.length + "+";
}

function bindFilterEvents() {
  var inp = document.getElementById("searchInput"), t;
  inp.addEventListener("input", function() {
    clearTimeout(t);
    t = setTimeout(function() { searchQuery = inp.value.trim().toLowerCase(); renderGrid(); }, 250);
  });
  document.getElementById("tagFilters").addEventListener("click", function(e) {
    var b = e.target.closest(".tag-pill");
    if (!b) return;
    document.querySelectorAll(".tag-pill").forEach(function(x){ x.classList.remove("active"); });
    b.classList.add("active");
    activeTag = b.dataset.tag;
    renderGrid();
  });
}

function getFiltered() {
  return allNGOs.filter(function(n) {
    var tm = activeTag === "all" || (n.tags_array && n.tags_array.some(function(t){ return t.toLowerCase() === activeTag.toLowerCase(); }));
    var sm = !searchQuery || (n.name && n.name.toLowerCase().includes(searchQuery)) || (n.location && n.location.toLowerCase().includes(searchQuery));
    return tm && sm;
  });
}

function renderGrid() {
  var grid = document.getElementById("bentoGrid");
  var ngos = getFiltered();
  var cnt  = document.getElementById("resultsCount");
  grid.innerHTML = "";
  cnt.textContent = ngos.length + " NGO" + (ngos.length !== 1 ? "s" : "") + " found";
  if (!ngos.length) {
    grid.innerHTML = '<div class="grid-empty">No NGOs match your search. Try a different keyword or tag.</div>';
    return;
  }
  ngos.forEach(function(ngo, i) {
    if (i > 0 && i % CONFIG.ctaEvery === 0) grid.appendChild(makeCTA());
    var c = makeCard(ngo);
    c.style.animationDelay = (i * 0.045) + "s";
    grid.appendChild(c);
  });
}

function makeCard(n) {
  var d = document.createElement("div");
  d.className = "ngo-card" + (n.is_featured ? " ngo-card--featured" : "");

  var mq = n.maps_query || n.location || "";
  var mapH = mq ? '<div class="card-map"><iframe loading="lazy" allowfullscreen src="https://maps.google.com/maps?q='+encodeURIComponent(mq)+'&output=embed&z=14"></iframe></div>' : "";

  var tagsH = (n.tags_array && n.tags_array.length)
    ? '<div class="card-tags">' + n.tags_array.map(function(t){ return '<button class="card-tag" onclick="filterTag(\''+esc(t)+'\')">'+esc(t)+'</button>'; }).join("") + '</div>'
    : "";

  var meta = [
    n.cin      ? mr("🏛","<strong>CIN</strong> "+esc(n.cin)) : "",
    n.pan      ? mr("📋","<strong>PAN</strong> "+esc(n.pan)) : "",
    n.phone    ? mr("📞",'<a href="tel:'+esc(n.phone)+'">'+esc(n.phone)+'</a>') : "",
    n.location ? mr("📍",esc(n.location)) : ""
  ].join("");

  var waLink = "https://wa.me/?text="+encodeURIComponent("Support "+n.name+" on NGOMitra! ")+encodeURIComponent(window.location.href);

  d.innerHTML =
    '<div class="card-media">' +
      '<div class="card-badges">' +
        (n.is_featured ? '<span class="badge-featured">⭐ Featured</span>' : '<span></span>') +
        '<span class="badge-listed">✔ Listed</span>' +
      '</div>' +
      mediaHTML(n) +
    '</div>' +
    '<div class="card-body">' +
      '<div><div class="card-name">'+esc(n.name||"Unnamed NGO")+'</div><div class="card-year">'+(n.year?"Est. "+esc(n.year):"")+'</div></div>'+
      tagsH +
      '<div class="card-meta">'+meta+'</div>' +
      mapH +
    '</div>' +
    '<div class="card-footer">' +
      '<a href="'+waLink+'" target="_blank" class="btn-share">'+shareIcon()+' Share</a>' +
      '<a href="'+esc(n.donate_url||"#")+'" target="_blank" rel="noopener" class="btn-donate">❤️ Visit to Donate</a>' +
    '</div>';
  return d;
}

function mediaHTML(n) {
  var u = n.media_url || "";
  if (!u) return '<div class="card-media__placeholder">🤝</div>';
  var yt = u.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/)([a-zA-Z0-9_-]{11})/);
  if (yt) return '<iframe src="https://www.youtube.com/embed/'+yt[1]+'?modestbranding=1&rel=0" allowfullscreen loading="lazy"></iframe>';
  return '<img src="'+esc(u)+'" alt="'+esc(n.name||"")+'" loading="lazy" onerror="this.parentNode.innerHTML=\'<div class=&quot;card-media__placeholder&quot;>🤝</div>\'"/>';
}

function makeCTA() {
  var d = document.createElement("div");
  d.className = "cta-card";
  var wa = "https://wa.me/"+CONFIG.whatsappNumber+"?text="+encodeURIComponent("Hi! I want to list my NGO on NGOMitra.");
  d.innerHTML =
    '<div class="cta-plus">+</div>' +
    '<p class="cta-title">List Your NGO Here</p>' +
    '<div class="cta-price">Only '+CONFIG.listingFee+'</div>' +
    '<p class="cta-desc">Reach thousands of donors across India. Genuine NGOs only.</p>' +
    '<div class="cta-upi">UPI: <strong>'+CONFIG.upiId+'</strong></div>' +
    '<a href="'+wa+'" target="_blank" class="cta-btn">💬 Message on WhatsApp</a>' +
    '<p class="cta-note">*Genuine NGOs only · Listed within 48hrs</p>';
  return d;
}

function filterTag(tag) {
  activeTag = tag;
  document.querySelectorAll(".tag-pill").forEach(function(b){ b.classList.toggle("active", b.dataset.tag===tag); });
  renderGrid();
  window.scrollTo({top:0,behavior:"smooth"});
}

function mr(icon, content) {
  return '<div class="meta-row"><span>'+icon+'</span><span>'+content+'</span></div>';
}
function shareIcon() {
  return '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><line x1="8.59" y1="13.51" x2="15.42" y2="17.49"/><line x1="15.41" y1="6.51" x2="8.59" y2="10.49"/></svg>';
}
function esc(s) {
  return s ? String(s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;").replace(/'/g,"&#39;") : "";
}
