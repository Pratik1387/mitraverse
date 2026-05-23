// 1. THE DICTIONARY: This holds the translations for each language
const translations = {
    'en': {
        'navCand': 'Find Candidates',
        'navJobs': 'Find Jobs',
        'navRes': 'Resources',
        'navAbout': 'About Us',
        'heroTitle': 'NariMitra',
        'heroTag': 'Empowering Women. Building Futures.'
    },
    'hi': {
        'navCand': 'उम्मीदवार खोजें',
        'navJobs': 'नौकरी खोजें',
        'navRes': 'संसाधन',
        'navAbout': 'हमारे बारे में',
        'heroTitle': 'नारीमित्रा',
        'heroTag': 'महिलाओं का सशक्तिकरण। भविष्य का निर्माण।'
    },
    'mr': {
        'navCand': 'उमेदवार शोधा',
        'navJobs': 'नोकरी शोधा',
        'navRes': 'संसाधन',
        'navAbout': 'आमच्याबद्दल',
        'heroTitle': 'नारीमित्रा',
        'heroTag': 'महिला सक्षमीकरण. भविष्याचा वेध.'
    }
};

// 2. APPLY SELECTED LANGUAGE: This swaps the text on the page
function applyLanguage(lang) {
    const data = translations[lang];
    
    // We look for elements by their ID and update the text inside
    if(document.getElementById('navCand')) document.getElementById('navCand').innerText = data.navCand;
    if(document.getElementById('navJobs')) document.getElementById('navJobs').innerText = data.navJobs;
    if(document.getElementById('navRes')) document.getElementById('navRes').innerText = data.navRes;
    if(document.getElementById('navAbout')) document.getElementById('navAbout').innerText = data.navAbout;
    
    // If it's the home page, update the big title and tagline too
    if(document.querySelector('.hero-content h1')) document.querySelector('.hero-content h1').innerText = data.heroTitle;
    if(document.querySelector('.tagline')) document.querySelector('.tagline').innerText = data.heroTag;
}

// 3. SET LANGUAGE: This saves the choice and updates the page
function setLanguage(lang) {
    localStorage.setItem('selectedLanguage', lang); // Save the "sticky note"
    applyLanguage(lang);
}

// 4. ON PAGE LOAD: Check if we have a saved language and apply it
document.addEventListener('DOMContentLoaded', () => {
    const savedLang = localStorage.getItem('selectedLanguage') || 'en'; // Default to English
    applyLanguage(savedLang);
});