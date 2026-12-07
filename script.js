// Theme Toggle Logic
const themeBtn = document.getElementById('theme-switch');
const sunIcon = themeBtn.querySelector('#sun-icon');
const moonIcon = themeBtn.querySelector('#moon-icon');

function setTheme(theme) {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('theme', theme);
    syncThemeButton(theme);
}

// Icon shows the current theme; label and tooltip name the action
function syncThemeButton(theme) {
    const isDark = theme === 'dark';
    sunIcon.style.display = isDark ? 'none' : 'block';
    moonIcon.style.display = isDark ? 'block' : 'none';
    const label = isDark ? 'Switch to light theme' : 'Switch to dark theme';
    themeBtn.setAttribute('aria-label', label);
    themeBtn.title = label;
}

// Sync button with the theme set in <head>
syncThemeButton(document.documentElement.getAttribute('data-theme'));

themeBtn.addEventListener('click', () => {
    const currentTheme = document.documentElement.getAttribute('data-theme');
    setTheme(currentTheme === 'dark' ? 'light' : 'dark');
});

// Sync TOC open state with layout
const tocDetails = document.querySelector('nav#toc details');
if (tocDetails) {
    const mediaQuery = window.matchMedia('(min-width: 800px)');
    const handleScreenChange = (e) => {
        // Close on mobile, open on desktop
        e.matches ? tocDetails.setAttribute('open', '') : tocDetails.removeAttribute('open');
    };
    mediaQuery.addEventListener('change', handleScreenChange);
    handleScreenChange(mediaQuery);
}
