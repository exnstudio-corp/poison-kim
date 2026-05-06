// ============================================================
//  KPC — CLUB PAGE | Membership Card System
// ============================================================

'use strict';

// ── Toast ─────────────────────────────────────────────────────
const TOAST = {
  container: null,
  init() { this.container = document.getElementById('toast-container'); },
  show(msg, type = 'default', duration = 3500) {
    if (!this.container) return;
    const t = document.createElement('div');
    const icons = { default: '◈', error: '✕', warn: '⚠', success: '✓' };
    t.className = `toast${type !== 'default' ? ' toast-' + type : ''}`;
    t.innerHTML = `<span class="toast-icon">${icons[type] || '◈'}</span><span>${msg}</span>`;
    this.container.appendChild(t);
    requestAnimationFrame(() => requestAnimationFrame(() => t.classList.add('show')));
    setTimeout(() => {
      t.classList.remove('show');
      setTimeout(() => t.remove(), 400);
    }, duration);
  }
};

// ── Generate member ID ────────────────────────────────────────
function generateMemberID() {
  const seg = () => Math.random().toString(36).substring(2, 6).toUpperCase();
  return `KPC-${seg()}-${seg()}-${seg()}`;
}

// ── Format join date ──────────────────────────────────────────
function formatJoinDate() {
  const d = new Date();
  return d.toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });
}

// ── Card State ────────────────────────────────────────────────
let memberID = '';
let photoDataURL = null;

function initCard() {
  memberID = localStorage.getItem('kpc_member_id') || generateMemberID();
  localStorage.setItem('kpc_member_id', memberID);

  const savedName = localStorage.getItem('kpc_member_name') || '';
  const nameInput = document.getElementById('input-name');
  if (nameInput && savedName) nameInput.value = savedName;

  updateCardDisplay();
}

function updateCardDisplay() {
  const nameInput = document.getElementById('input-name');
  const name = nameInput?.value.trim() || 'MEMBER NAME';

  // Update card fields
  const cardName = document.getElementById('card-name');
  const cardID = document.getElementById('card-id');
  const cardJoined = document.getElementById('card-joined');

  if (cardName) cardName.textContent = name.toUpperCase();
  if (cardID) cardID.textContent = memberID;
  if (cardJoined) cardJoined.textContent = formatJoinDate();

  // Photo
  const photoFrame = document.getElementById('card-photo-inner');
  if (photoFrame && photoDataURL) {
    photoFrame.innerHTML = `<img src="${photoDataURL}" alt="Member photo">`;
  }
}

// ── Photo Upload ──────────────────────────────────────────────
function initPhotoUpload() {
  const fileInput = document.getElementById('photo-upload');
  const photoFrame = document.getElementById('card-photo-inner');

  fileInput?.addEventListener('change', (e) => {
    const file = e.target.files[0];
    if (!file) return;

    if (file.size > 500 * 1024) {
      TOAST.show('Photo must be under 500KB', 'error');
      return;
    }

    if (!file.type.startsWith('image/')) {
      TOAST.show('Please upload an image file', 'error');
      return;
    }

    const reader = new FileReader();
    reader.onload = (ev) => {
      photoDataURL = ev.target.result;
      if (photoFrame) {
        photoFrame.innerHTML = `<img src="${photoDataURL}" alt="Member photo">`;
      }
      TOAST.show('Photo uploaded successfully', 'success');
    };
    reader.readAsDataURL(file);
  });
}

// ── Download Card ─────────────────────────────────────────────
async function downloadCard() {
  const card = document.getElementById('membership-card');
  if (!card) return;

  const nameInput = document.getElementById('input-name');
  const name = nameInput?.value.trim() || 'MEMBER';

  try {
    TOAST.show('Generating card...', 'default', 2000);

    const canvas = await html2canvas(card, {
      backgroundColor: '#0d0d0d',
      scale: 2,
      useCORS: true,
      allowTaint: true,
      logging: false,
    });

    const link = document.createElement('a');
    link.download = `KPC_Member_${name.replace(/\s+/g, '_')}.png`;
    link.href = canvas.toDataURL('image/png', 1.0);
    link.click();

    TOAST.show('Card downloaded!', 'success');
  } catch (err) {
    console.error(err);
    TOAST.show('Download failed. Try again.', 'error');
  }
}

// ── Share Card ────────────────────────────────────────────────
function shareCard() {
  const nameInput = document.getElementById('input-name');
  const name = nameInput?.value.trim() || 'Member';
  const shareURL = `${window.location.origin}/club.html?member=${encodeURIComponent(name)}&id=${encodeURIComponent(memberID)}`;

  if (navigator.clipboard) {
    navigator.clipboard.writeText(shareURL).then(() => {
      TOAST.show('Link copied to clipboard!', 'success');
    }).catch(() => {
      fallbackCopy(shareURL);
    });
  } else {
    fallbackCopy(shareURL);
  }
}

function fallbackCopy(text) {
  const el = document.createElement('textarea');
  el.value = text;
  el.style.position = 'fixed';
  el.style.opacity = '0';
  document.body.appendChild(el);
  el.select();
  document.execCommand('copy');
  document.body.removeChild(el);
  TOAST.show('Link copied!', 'success');
}

// ── Lock System ───────────────────────────────────────────────
function checkClubAccess() {
  const wins = parseInt(localStorage.getItem('kpc_wins') || '0');
  const unlocked = localStorage.getItem('kpc_unlocked') === '1' || wins >= 5;

  const lockOverlay = document.getElementById('club-lock-overlay');
  const lockFill = document.getElementById('lock-progress-fill');
  const lockText = document.getElementById('lock-progress-text');

  if (lockFill) lockFill.style.width = Math.min((wins / 5) * 100, 100) + '%';
  if (lockText) lockText.textContent = `${wins} / 5 SYNTHESES COMPLETE`;

  if (unlocked) {
    lockOverlay?.remove();
  } else {
    if (lockOverlay) lockOverlay.style.display = 'flex';
  }

  // Link to game
  const goGameBtn = document.getElementById('btn-go-game');
  goGameBtn?.addEventListener('click', () => {
    window.location.href = 'game.html';
  });
}

// ── Navbar ────────────────────────────────────────────────────
function initNavbar() {
  const navbar = document.getElementById('navbar');
  const hamburger = document.getElementById('nav-hamburger');
  const mobilePanel = document.getElementById('nav-mobile-panel');
  window.addEventListener('scroll', () => {
    if (window.scrollY > 60) navbar?.classList.add('scrolled');
    else navbar?.classList.remove('scrolled');
  }, { passive: true });
  hamburger?.addEventListener('click', () => {
    hamburger.classList.toggle('open');
    mobilePanel?.classList.toggle('open');
  });
}

// ── Boot ──────────────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
  TOAST.init();
  initNavbar();
  checkClubAccess();
  initCard();
  initPhotoUpload();

  document.getElementById('input-name')?.addEventListener('input', () => {
    const name = document.getElementById('input-name').value.trim();
    localStorage.setItem('kpc_member_name', name);
    updateCardDisplay();
  });

  document.getElementById('btn-download-card')?.addEventListener('click', downloadCard);
  document.getElementById('btn-share-card')?.addEventListener('click', shareCard);
  document.getElementById('btn-regen-id')?.addEventListener('click', () => {
    memberID = generateMemberID();
    localStorage.setItem('kpc_member_id', memberID);
    updateCardDisplay();
    TOAST.show('New ID generated', 'success');
  });
});
