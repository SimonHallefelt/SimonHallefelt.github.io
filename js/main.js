// Shared behaviour for every page: theme toggle, mobile menu, header state,
// reveal-on-scroll animations and the footer year.
(() => {
    const root = document.documentElement;

    // Theme toggle. The initial theme is set by a small inline script in <head>
    // so the page never flashes the wrong colours.
    const themeToggle = document.querySelector('[data-theme-toggle]');
    if (themeToggle) {
        themeToggle.addEventListener('click', () => {
            const next = root.dataset.theme === 'dark' ? 'light' : 'dark';
            root.dataset.theme = next;
            try { localStorage.setItem('theme', next); } catch (_) { /* private mode */ }
        });
    }

    // Mobile navigation
    const navToggle = document.querySelector('[data-nav-toggle]');
    const header = document.querySelector('[data-header]');
    if (navToggle && header) {
        const setOpen = (open) => {
            header.classList.toggle('nav-open', open);
            navToggle.setAttribute('aria-expanded', String(open));
            navToggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
        };
        navToggle.addEventListener('click', () => setOpen(!header.classList.contains('nav-open')));
        header.querySelectorAll('.nav-links a').forEach(a => a.addEventListener('click', () => setOpen(false)));
        document.addEventListener('keydown', e => { if (e.key === 'Escape') setOpen(false); });
    }

    // Give the header a border once the page is scrolled
    if (header) {
        const onScroll = () => header.classList.toggle('is-scrolled', window.scrollY > 8);
        onScroll();
        window.addEventListener('scroll', onScroll, { passive: true });
    }

    // Reveal elements as they scroll into view. The inline <head> script adds
    // .js-reveal (unless the visitor prefers reduced motion) so content that
    // starts hidden is never shown and then hidden again.
    const revealEls = document.querySelectorAll('[data-reveal]');
    if (!('IntersectionObserver' in window)) {
        root.classList.remove('js-reveal');
    } else if (root.classList.contains('js-reveal')) {
        const observer = new IntersectionObserver(entries => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    entry.target.classList.add('is-visible');
                    observer.unobserve(entry.target);
                }
            });
        }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
        revealEls.forEach(el => observer.observe(el));
    }

    // Footer year
    document.querySelectorAll('[data-year]').forEach(el => { el.textContent = new Date().getFullYear(); });
})();
