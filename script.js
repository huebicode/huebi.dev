// Theme Toggle Logic
const themeBtn = document.getElementById('theme-switch');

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

// Label and tooltip name the action
function syncThemeButton(theme) {
    const label = theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme';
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

// Mark the TOC entry of the section being read: the last heading above a line in the
// top quarter of the window. Over the last screen the line slides down to the bottom,
// so short sections at the end are reached too. Runs once the page has built its TOC.
document.addEventListener('DOMContentLoaded', () => {
    const links = [...document.querySelectorAll('nav#toc a[href^="#"]')];
    const headings = links.map(a => document.getElementById(a.getAttribute('href').slice(1)));
    if (!links.length || headings.includes(null)) return;
    const indexOf = hash => headings.findIndex(h => '#' + h.id === hash);
    // a heading jumped to by a link stays marked until the reader scrolls by themselves,
    // as the last sections land below the line
    let jumped = indexOf(location.hash);
    let active = null;
    const markCurrent = () => {
        const left = document.documentElement.scrollHeight - innerHeight - scrollY;
        const line = innerHeight / 4 + Math.max(0, innerHeight * 3 / 4 - left);
        const index = jumped >= 0 ? jumped : headings.findLastIndex(h => h.getBoundingClientRect().top <= line);
        const link = links[index] ?? null;
        if (link === active) return;
        active?.removeAttribute('aria-current');
        link?.setAttribute('aria-current', 'location');
        active = link;
    };
    addEventListener('click', e => {
        const index = indexOf(e.target.closest('a[href^="#"]')?.getAttribute('href'));
        if (index < 0) return;
        jumped = index;
        markCurrent();
    });
    for (const type of ['wheel', 'touchmove', 'keydown', 'mousedown']) {
        addEventListener(type, () => { jumped = -1; }, { passive: true });
    }
    let pending = false;
    addEventListener('scroll', () => {
        if (pending) return;
        pending = true;
        requestAnimationFrame(() => {
            pending = false;
            markCurrent();
        });
    }, { passive: true });
    addEventListener('resize', markCurrent);
    markCurrent();
});
