const themeBtn = document.getElementById('theme-switch');

const systemDark = window.matchMedia('(prefers-color-scheme: dark)');
const systemTheme = () => (systemDark.matches ? 'dark' : 'light');

function applyTheme(theme) {
    document.documentElement.setAttribute('data-theme', theme);
    syncThemeButton(theme);
}

function setTheme(theme) {
    if (theme === systemTheme()) {
        localStorage.removeItem('theme');
    } else {
        localStorage.setItem('theme', theme);
    }
    applyTheme(theme);
}

systemDark.addEventListener('change', () => {
    if (!localStorage.getItem('theme')) applyTheme(systemTheme());
});

function syncThemeButton(theme) {
    const label = theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme';
    themeBtn.setAttribute('aria-label', label);
    themeBtn.title = label;
}

syncThemeButton(document.documentElement.getAttribute('data-theme'));

themeBtn.addEventListener('click', () => {
    const currentTheme = document.documentElement.getAttribute('data-theme');
    setTheme(currentTheme === 'dark' ? 'light' : 'dark');
});

const tocDetails = document.querySelector('nav#toc details');
if (tocDetails) {
    const mediaQuery = window.matchMedia(tocDetails.closest('nav').dataset.media ?? '(min-width: 800px)');
    const handleScreenChange = (e) => {
        e.matches ? tocDetails.setAttribute('open', '') : tocDetails.removeAttribute('open');
    };
    mediaQuery.addEventListener('change', handleScreenChange);
    handleScreenChange(mediaQuery);
}

document.addEventListener('DOMContentLoaded', () => {
    const links = [...document.querySelectorAll('nav#toc a[href^="#"]')];
    const headings = links.map(a => document.getElementById(a.getAttribute('href').slice(1)));
    if (!links.length || headings.includes(null)) return;
    const indexOf = hash => headings.findIndex(h => '#' + h.id === hash);
    let jumped = indexOf(location.hash);
    let active = null;
    const markCurrent = () => {
        const left = document.documentElement.scrollHeight - innerHeight - scrollY;
        const line = innerHeight / 4 + Math.max(0, innerHeight * 3 / 4 - left);
        let index = jumped;
        if (index < 0) {
            index = headings.length - 1;
            while (index >= 0 && headings[index].getBoundingClientRect().top > line) index--;
        }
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
