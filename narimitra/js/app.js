// 1. VIDEO ROTATION LOGIC
const videoPlayer = document.getElementById('heroVideo');
const videoFiles = [
    'assets/video/hero_1.mp4',
    'assets/video/hero_2.mp4',
    'assets/video/hero_3.mp4'
];
let currentVideoIndex = 0;

// When the current video ends, play the next one in the list
videoPlayer.onended = function() {
    currentVideoIndex++;
    
    // If we reach the end of the list, go back to the first video
    if (currentVideoIndex >= videoFiles.length) {
        currentVideoIndex = 0;
    }
    
    videoPlayer.src = videoFiles[currentVideoIndex];
    videoPlayer.play();
};

// 2. NAVBAR SCROLL EFFECT
// Changes the navbar from transparent to solid when you scroll down
window.onscroll = function() {
    const nav = document.querySelector('.navbar');
    if (window.scrollY > 50) {
        nav.style.background = '#6a1b9a'; // Becomes solid purple
        nav.style.boxShadow = '0 2px 10px rgba(0,0,0,0.2)';
    } else {
        nav.style.background = 'transparent'; // Stays transparent at the top
        nav.style.boxShadow = 'none';
    }
};

// 3. MOBILE HAMBURGER MENU TOGGLE
window.toggleCategories = function () {
    const menu = document.querySelector('.nav-center');

    if (!menu) return;

    menu.classList.toggle('mobile-open');
};