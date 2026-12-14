// 3A Durian — motion and interaction
(function() {
    'use strict';

    const root = document.documentElement;
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    let lenis = null;

    if (reduceMotion) root.classList.add('no-reveal');

    document.addEventListener('DOMContentLoaded', function() {
        initSmoothScroll();
        initHeader();
        initMobileMenu();
        initScrollProgress();
        initReveal();
        initHeroParallax();
        initCarousels();
        initLightbox();
        initWeChat();
        initPageTransitions();
    });

    // Back/forward cache restores the page with the curtain still down
    window.addEventListener('pageshow', function(e) {
        if (e.persisted) root.classList.remove('is-leaving');
    });

    // ---------- Smooth scroll (Lenis); touch keeps native scrolling ----------
    function initSmoothScroll() {
        if (reduceMotion || typeof window.Lenis !== 'function') return;

        lenis = new window.Lenis({
            duration: 1.2,
            easing: t => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
            anchors: true
        });

        function raf(time) {
            lenis.raf(time);
            requestAnimationFrame(raf);
        }
        requestAnimationFrame(raf);
    }

    function onScroll(callback) {
        if (lenis) {
            lenis.on('scroll', callback);
        } else {
            window.addEventListener('scroll', callback, { passive: true });
        }
        callback();
    }

    function lockScroll(locked) {
        if (lenis) {
            locked ? lenis.stop() : lenis.start();
        } else {
            document.body.style.overflow = locked ? 'hidden' : '';
        }
    }

    // ---------- Header: glass once scrolled, tucks away when scrolling down ----------
    function initHeader() {
        const header = document.querySelector('.site-header');
        if (!header) return;
        let last = window.scrollY;

        onScroll(function() {
            const y = window.scrollY;
            header.classList.toggle('is-scrolled', y > 24);

            if (document.body.classList.contains('menu-open')) {
                header.classList.remove('is-hidden');
            } else if (y > last + 4 && y > 320) {
                header.classList.add('is-hidden');
                closeLanguageDropdown();
            } else if (y < last - 4 || y <= 320) {
                header.classList.remove('is-hidden');
            }
            last = y;
        });
    }

    function closeLanguageDropdown() {
        const switcher = document.querySelector('.language-switcher');
        if (switcher) switcher.classList.remove('active');
    }

    // ---------- Mobile menu ----------
    function initMobileMenu() {
        const toggle = document.querySelector('.menu-toggle');
        if (!toggle) return;

        function setOpen(open) {
            document.body.classList.toggle('menu-open', open);
            toggle.setAttribute('aria-expanded', String(open));
            lockScroll(open);
        }

        toggle.addEventListener('click', function() {
            setOpen(!document.body.classList.contains('menu-open'));
        });

        document.addEventListener('keydown', function(e) {
            if (e.key === 'Escape' && document.body.classList.contains('menu-open')) setOpen(false);
        });

        window.addEventListener('resize', function() {
            if (window.innerWidth > 900 && document.body.classList.contains('menu-open')) setOpen(false);
        });
    }

    // ---------- Scroll progress hairline ----------
    function initScrollProgress() {
        const bar = document.createElement('div');
        bar.className = 'scroll-progress';
        document.body.appendChild(bar);

        onScroll(function() {
            const max = root.scrollHeight - window.innerHeight;
            bar.style.transform = `scaleX(${max > 0 ? Math.min(window.scrollY / max, 1) : 0})`;
        });
    }

    // ---------- Scroll reveal; elements entering together are staggered ----------
    function initReveal() {
        const items = document.querySelectorAll('[data-reveal]');
        if (!items.length || reduceMotion || !('IntersectionObserver' in window)) {
            items.forEach(el => el.classList.add('is-in'));
            return;
        }

        const observer = new IntersectionObserver(entries => {
            entries
                .filter(entry => entry.isIntersecting)
                .map(entry => entry.target)
                .sort((a, b) => {
                    const ra = a.getBoundingClientRect();
                    const rb = b.getBoundingClientRect();
                    return (ra.top - rb.top) || (ra.left - rb.left);
                })
                .forEach((el, i) => {
                    el.style.setProperty('--reveal-delay', `${Math.min(i * 0.08, 0.48)}s`);
                    el.classList.add('is-in');
                    observer.unobserve(el);
                });
        }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });

        items.forEach(el => observer.observe(el));
    }

    // ---------- Hero image drifts with the pointer ----------
    function initHeroParallax() {
        const hero = document.querySelector('.hero');
        const target = document.querySelector('.hero-arch-inner');
        if (!hero || !target || reduceMotion || !finePointer) return;

        hero.addEventListener('mousemove', function(e) {
            const rect = hero.getBoundingClientRect();
            const x = (e.clientX - rect.left) / rect.width - 0.5;
            const y = (e.clientY - rect.top) / rect.height - 0.5;
            target.style.translate = `${x * -18}px ${y * -14}px`;
        });

        hero.addEventListener('mouseleave', function() {
            target.style.translate = '0 0';
        });
    }

    // ---------- Gallery carousel: drag with momentum, buttons, keys, progress ----------
    function initCarousels() {
        document.querySelectorAll('[data-carousel]').forEach(initCarousel);
    }

    function initCarousel(carousel) {
        const track = carousel.querySelector('.carousel-track');
        const slides = Array.from(track.children);
        const section = carousel.closest('section') || carousel;
        const prev = section.querySelector('[data-carousel-prev]');
        const next = section.querySelector('[data-carousel-next]');
        const bar = carousel.querySelector('[data-carousel-bar]');
        const current = carousel.querySelector('[data-carousel-current]');
        const cursor = carousel.querySelector('.drag-cursor');

        const maxScroll = () => track.scrollWidth - track.clientWidth;
        const step = () => slides[0].getBoundingClientRect().width + parseFloat(getComputedStyle(track).columnGap || 0);

        function update() {
            const max = maxScroll();
            const x = track.scrollLeft;
            if (bar) bar.style.transform = `scaleX(${max > 0 ? Math.max(0.08, x / max) : 1})`;
            if (current) {
                const index = x >= max - 2 ? slides.length - 1 : Math.round(x / step());
                current.textContent = String(index + 1).padStart(2, '0');
            }
            if (prev) prev.disabled = x <= 2;
            if (next) next.disabled = x >= max - 2;
        }

        // Ease scrollLeft to a target (native smooth scrolling feels abrupt here)
        let anim = null;
        function glideTo(target) {
            cancelAnimationFrame(anim);
            target = Math.max(0, Math.min(maxScroll(), target));
            const start = track.scrollLeft;
            const distance = target - start;
            const duration = reduceMotion ? 0 : 900;
            const t0 = performance.now();
            function frame(now) {
                const t = duration ? Math.min((now - t0) / duration, 1) : 1;
                track.scrollLeft = start + distance * (1 - Math.pow(1 - t, 4));
                if (t < 1) anim = requestAnimationFrame(frame);
            }
            anim = requestAnimationFrame(frame);
        }

        function go(direction) {
            const s = step();
            glideTo(Math.round(track.scrollLeft / s + direction) * s);
        }

        if (prev) prev.addEventListener('click', () => go(-1));
        if (next) next.addEventListener('click', () => go(1));

        track.addEventListener('keydown', e => {
            if (e.key === 'ArrowRight') { e.preventDefault(); go(1); }
            if (e.key === 'ArrowLeft') { e.preventDefault(); go(-1); }
        });

        track.addEventListener('scroll', update, { passive: true });
        window.addEventListener('resize', update);
        update();

        // Sideways trackpad swipes scroll the carousel natively instead of the page
        track.addEventListener('wheel', e => {
            if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) e.stopPropagation();
        }, { passive: true });

        // Mouse drag with inertia; touch devices use native swipe + snap
        let down = false, dragged = false, startX = 0, startScroll = 0, lastX = 0, lastT = 0, velocity = 0, inertia = null;

        track.addEventListener('pointerdown', e => {
            if (e.pointerType !== 'mouse' || e.button !== 0) return;
            down = true;
            dragged = false;
            startX = lastX = e.clientX;
            startScroll = track.scrollLeft;
            lastT = performance.now();
            velocity = 0;
            cancelAnimationFrame(anim);
            cancelAnimationFrame(inertia);
            if (cursor) cursor.classList.add('is-pressed');
        });

        window.addEventListener('pointermove', e => {
            if (!down) return;
            const dx = e.clientX - startX;
            if (!dragged && Math.abs(dx) > 5) {
                dragged = true;
                track.classList.add('is-dragging');
            }
            if (!dragged) return;
            track.scrollLeft = startScroll - dx;
            const now = performance.now();
            velocity = (e.clientX - lastX) / Math.max(now - lastT, 1);
            lastX = e.clientX;
            lastT = now;
        });

        window.addEventListener('pointerup', () => {
            if (!down) return;
            down = false;
            track.classList.remove('is-dragging');
            if (cursor) cursor.classList.remove('is-pressed');
            if (!dragged || reduceMotion) return;

            let v = -velocity * 16;
            function coast() {
                v *= 0.94;
                track.scrollLeft += v;
                if (Math.abs(v) > 0.4) inertia = requestAnimationFrame(coast);
            }
            inertia = requestAnimationFrame(coast);
        });

        // A drag must not open the lightbox on release
        track.addEventListener('click', e => {
            if (dragged) {
                e.stopPropagation();
                e.preventDefault();
                dragged = false;
            }
        }, true);

        // Pointer-following "Drag" badge
        if (cursor && finePointer && !reduceMotion) {
            let tx = 0, ty = 0, cx = 0, cy = 0, following = false;
            function follow() {
                cx += (tx - cx) * 0.18;
                cy += (ty - cy) * 0.18;
                cursor.style.transform = `translate3d(${cx}px, ${cy}px, 0)`;
                if (following || Math.abs(tx - cx) > 0.5) requestAnimationFrame(follow);
            }
            track.addEventListener('pointerenter', e => {
                tx = cx = e.clientX;
                ty = cy = e.clientY;
                following = true;
                cursor.classList.add('is-visible');
                requestAnimationFrame(follow);
            });
            track.addEventListener('pointermove', e => { tx = e.clientX; ty = e.clientY; });
            track.addEventListener('pointerleave', () => {
                following = false;
                cursor.classList.remove('is-visible');
            });
        }
    }

    // ---------- Lightbox for any [data-lightbox] element ----------
    function initLightbox() {
        const triggers = document.querySelectorAll('[data-lightbox]');
        if (!triggers.length) return;

        const box = document.createElement('div');
        box.className = 'lightbox';
        box.setAttribute('role', 'dialog');
        box.setAttribute('aria-modal', 'true');
        box.innerHTML = '<button class="lightbox-close" aria-label="Close"><i class="fa-solid fa-xmark"></i></button>' +
            '<figure><img alt=""><figcaption></figcaption></figure>';
        document.body.appendChild(box);

        const img = box.querySelector('img');
        const caption = box.querySelector('figcaption');

        function open(trigger) {
            const source = trigger.querySelector('img') || trigger;
            img.src = trigger.getAttribute('data-lightbox') || source.currentSrc || source.src;
            img.alt = source.alt || '';
            const label = trigger.closest('[data-caption-root]');
            const captionEl = label && label.querySelector('[data-caption]');
            caption.textContent = captionEl ? captionEl.textContent : img.alt;
            box.classList.add('is-open');
            lockScroll(true);
        }

        function close() {
            box.classList.remove('is-open');
            lockScroll(false);
        }

        triggers.forEach(trigger => {
            trigger.setAttribute('tabindex', '0');
            trigger.addEventListener('click', () => open(trigger));
            trigger.addEventListener('keydown', e => {
                if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    open(trigger);
                }
            });
        });

        box.addEventListener('click', close);
        document.addEventListener('keydown', e => {
            if (e.key === 'Escape' && box.classList.contains('is-open')) close();
        });
    }

    // ---------- Toast notification (replaces the browser alert) ----------
    let toastTimer = null;
    window.showToast = function(message) {
        let toast = document.querySelector('.toast');
        if (!toast) {
            toast = document.createElement('div');
            toast.className = 'toast';
            toast.setAttribute('role', 'status');
            toast.setAttribute('aria-live', 'polite');
            toast.innerHTML = '<i class="fa-solid fa-check"></i><span></span>';
            document.body.appendChild(toast);
        }
        toast.querySelector('span').textContent = message;
        // Restart the entrance if a toast is already showing
        toast.classList.remove('is-visible');
        void toast.offsetWidth;
        toast.classList.add('is-visible');
        clearTimeout(toastTimer);
        toastTimer = setTimeout(() => toast.classList.remove('is-visible'), 2600);
    };

    // ---------- WeChat: QR + ID panel, copy buttons ----------
    function initWeChat() {
        // Show the placeholder until a real QR image exists at images/brand/wechat-qr.png
        document.querySelectorAll('[data-wechat-qr]').forEach(img => {
            const box = img.closest('.wechat-qr');
            const markMissing = () => box.classList.add('qr-missing');
            img.addEventListener('error', markMissing);
            img.addEventListener('load', () => box.classList.remove('qr-missing'));
            if (img.complete && img.naturalWidth === 0) markMissing();
        });

        document.querySelectorAll('[data-copy-wechat]').forEach(button => {
            let timer = null;
            button.addEventListener('click', e => {
                e.preventDefault();
                e.stopPropagation();
                if (typeof window.copyWeChatID !== 'function') return;
                window.copyWeChatID().then(() => {
                    button.classList.add('is-copied');
                    clearTimeout(timer);
                    timer = setTimeout(() => button.classList.remove('is-copied'), 2000);
                });
            });
        });

        const panel = document.getElementById('wechat-panel');
        if (!panel) return;
        const bubble = document.querySelector('.wechat-bubble');

        function setOpen(open) {
            panel.classList.toggle('is-open', open);
            panel.setAttribute('aria-hidden', String(!open));
            document.body.classList.toggle('wechat-open-state', open);
            if (bubble) bubble.setAttribute('aria-expanded', String(open));
        }

        document.querySelectorAll('[data-wechat-toggle]').forEach(toggle => {
            toggle.addEventListener('click', e => {
                e.preventDefault();
                e.stopPropagation();
                setOpen(!panel.classList.contains('is-open'));
            });
        });

        panel.querySelector('[data-wechat-close]').addEventListener('click', () => setOpen(false));
        panel.addEventListener('click', e => e.stopPropagation());
        document.addEventListener('click', () => {
            if (panel.classList.contains('is-open')) setOpen(false);
        });
        document.addEventListener('keydown', e => {
            if (e.key === 'Escape' && panel.classList.contains('is-open')) setOpen(false);
        });
    }

    // ---------- Curtain wipe before navigating to another page of the site ----------
    function initPageTransitions() {
        if (reduceMotion || !document.querySelector('.page-curtain')) return;

        document.addEventListener('click', function(e) {
            const link = e.target.closest('a[href]');
            if (!link || e.defaultPrevented) return;
            if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
            if ((link.target && link.target !== '_self') || link.hasAttribute('download')) return;

            const url = new URL(link.href, window.location.href);
            if (!/^https?:$/.test(url.protocol) || url.host !== window.location.host) return;
            if (url.pathname === window.location.pathname && url.hash) return;

            e.preventDefault();
            root.classList.add('is-leaving');
            setTimeout(() => { window.location.href = url.href; }, 560);
        });
    }

})();
