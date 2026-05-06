// ============================================================
//  KPC — KIM POISON CLUB | Main JS (index.html)
// ============================================================

'use strict';

// ── Toast System ──────────────────────────────────────────────
const TOAST = {
  container: null,
  init() {
    this.container = document.getElementById('toast-container');
  },
  show(msg, type = 'default', duration = 3500) {
    const t = document.createElement('div');
    const icons = { default: '◈', error: '✕', warn: '⚠', success: '✓' };
    t.className = `toast${type !== 'default' ? ' toast-' + type : ''}`;
    t.innerHTML = `<span class="toast-icon">${icons[type] || icons.default}</span><span>${msg}</span>`;
    this.container.appendChild(t);
    requestAnimationFrame(() => { requestAnimationFrame(() => { t.classList.add('show'); }); });
    setTimeout(() => {
      t.classList.remove('show');
      setTimeout(() => t.remove(), 400);
    }, duration);
  }
};

// ── Navbar ────────────────────────────────────────────────────
function initNavbar() {
  const navbar = document.getElementById('navbar');
  const hamburger = document.getElementById('nav-hamburger');
  const mobilePanel = document.getElementById('nav-mobile-panel');

  // Scroll shrink
  window.addEventListener('scroll', () => {
    if (window.scrollY > 60) navbar.classList.add('scrolled');
    else navbar.classList.remove('scrolled');
  }, { passive: true });

  // Hamburger
  hamburger?.addEventListener('click', () => {
    hamburger.classList.toggle('open');
    mobilePanel?.classList.toggle('open');
  });

  // Close mobile on link click
  mobilePanel?.querySelectorAll('a').forEach(a => {
    a.addEventListener('click', () => {
      hamburger?.classList.remove('open');
      mobilePanel.classList.remove('open');
    });
  });

  // Active section highlighting
  const sections = document.querySelectorAll('section[id]');
  const navLinks = document.querySelectorAll('.nav-links a[href^="#"], .nav-mobile-panel a[href^="#"]');
  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        navLinks.forEach(link => {
          link.classList.toggle('active', link.getAttribute('href') === '#' + entry.target.id);
        });
      }
    });
  }, { threshold: 0.35 });
  sections.forEach(s => observer.observe(s));
}

// ── Blog Read More ────────────────────────────────────────────
function initBlog() {
  document.querySelectorAll('.btn-read-more').forEach(btn => {
    btn.addEventListener('click', () => {
      const card = btn.closest('.blog-card');
      const full = card?.querySelector('.blog-card-full');
      const isOpen = btn.classList.toggle('open');
      if (full) full.classList.toggle('open', isOpen);
      btn.querySelector('.text').textContent = isOpen ? 'Collapse' : 'Read more';
    });
  });
}

// ── Modals ────────────────────────────────────────────────────
function initModals() {
  document.querySelectorAll('[data-modal]').forEach(trigger => {
    trigger.addEventListener('click', (e) => {
      e.preventDefault();
      const modal = document.getElementById(trigger.dataset.modal);
      modal?.classList.add('open');
    });
  });
  document.querySelectorAll('.modal-close, .modal-overlay').forEach(el => {
    el.addEventListener('click', (e) => {
      if (e.target === el) {
        e.target.closest('.modal-overlay')?.classList.remove('open');
        document.querySelectorAll('.modal-overlay').forEach(m => {
          if (m.contains(el) || el === m) m.classList.remove('open');
        });
      }
    });
  });
  document.querySelectorAll('.modal-close').forEach(btn => {
    btn.addEventListener('click', () => {
      btn.closest('.modal-overlay')?.classList.remove('open');
    });
  });
}

// ── Hero CTA unlock state ─────────────────────────────────────
function checkUnlockState() {
  const wins = parseInt(localStorage.getItem('kpc_wins') || '0');
  const joinBtn = document.getElementById('hero-join-btn');
  if (joinBtn) {
    if (wins >= 5) {
      joinBtn.textContent = 'Enter KPC Club';
      joinBtn.setAttribute('href', 'club.html');
      joinBtn.classList.remove('btn-ghost');
      joinBtn.classList.add('btn-solid');
    } else {
      joinBtn.removeAttribute('href');
      joinBtn.addEventListener('click', () => {
        TOAST.show(`Complete ${5 - wins} more syntheses to unlock KPC`, 'warn');
      });
    }
  }
}

// ── Scroll-triggered reveal animations ───────────────────────
function initReveal() {
  const els = document.querySelectorAll('[data-reveal]');
  const obs = new IntersectionObserver((entries) => {
    entries.forEach(e => {
      if (e.isIntersecting) {
        e.target.style.opacity = '1';
        e.target.style.transform = 'translateY(0)';
        obs.unobserve(e.target);
      }
    });
  }, { threshold: 0.1 });
  els.forEach(el => {
    el.style.opacity = '0';
    el.style.transform = 'translateY(24px)';
    el.style.transition = 'opacity 0.5s ease, transform 0.5s ease';
    const delay = el.dataset.reveal || '0';
    el.style.transitionDelay = delay + 'ms';
    obs.observe(el);
  });
}

// ── Boot ──────────────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
  TOAST.init();
  initNavbar();
  initBlog();
  initModals();
  checkUnlockState();
  initReveal();
});
