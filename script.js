// Theme Toggle Logic
const themeBtn = document.getElementById('theme-switch');
const sunIcon = themeBtn.querySelector('#sun-icon');
const moonIcon = themeBtn.querySelector('#moon-icon');

const systemDark = window.matchMedia('(prefers-color-scheme: dark)');
const systemTheme = () => (systemDark.matches ? 'dark' : 'light');

function applyTheme(theme) {
    document.documentElement.setAttribute('data-theme', theme);
    syncThemeButton(theme);
}

// Only remember a choice that differs from the OS; toggling back to match
// the OS forgets it, so the site follows the system again
function setTheme(theme) {
    if (theme === systemTheme()) {
        localStorage.removeItem('theme');
    } else {
        localStorage.setItem('theme', theme);
    }
    applyTheme(theme);
}

// Follow live OS changes unless the visitor chose a theme
systemDark.addEventListener('change', () => {
    if (!localStorage.getItem('theme')) applyTheme(systemTheme());
});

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
    // pages with a wider content column set their own breakpoint
    const mediaQuery = window.matchMedia(tocDetails.closest('nav').dataset.media ?? '(min-width: 800px)');
    const handleScreenChange = (e) => {
        // Close on mobile, open on desktop
        e.matches ? tocDetails.setAttribute('open', '') : tocDetails.removeAttribute('open');
    };
    mediaQuery.addEventListener('change', handleScreenChange);
    handleScreenChange(mediaQuery);
}
