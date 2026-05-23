const toggle = document.getElementById('darkModeToggle');
toggle.addEventListener('click', () => {
  document.body.classList.toggle('light-mode');
  if(document.body.classList.contains('light-mode')) {
    document.body.style.background = "linear-gradient(135deg, #f0f0f0, #ffffff)";
    document.body.style.color = "#000";
  } else {
    document.body.style.background = "linear-gradient(135deg, #1f1f1f, #2c2c54)";
    document.body.style.color = "#fff";
  }
});
