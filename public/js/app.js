const API_BASE = '/api';

async function apiGet(resource) {
  const res = await fetch(`${API_BASE}/${resource}`);
  if (!res.ok) throw new Error(`Failed to load ${resource}`);
  return res.json();
}

async function apiPost(resource, data) {
  const res = await fetch(`${API_BASE}/${resource}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(`Failed to create ${resource}`);
  return res.json();
}

async function apiPut(resource, id, data) {
  const res = await fetch(`${API_BASE}/${resource}/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(`Failed to update ${resource}`);
  return res.json();
}

async function apiDelete(resource, id) {
  const res = await fetch(`${API_BASE}/${resource}/${id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(`Failed to delete ${resource}`);
  return res.json();
}

const CASE_LABELS = {
  felony_impound: { label: 'Felony / impound (251700171)', cls: 'tag-a' },
  littering: { label: 'Littering (261000015)', cls: 'tag-b' },
};

function caseLabel(tag) {
  return CASE_LABELS[tag] || { label: tag, cls: 'tag-a' };
}

function escapeHtml(str) {
  if (str == null) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function formatDate(d) {
  if (!d) return '—';
  const date = new Date(d);
  if (isNaN(date.getTime())) return d;
  return date.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
}

function setActiveNav() {
  const path = window.location.pathname.replace(/\/$/, '') || '/index.html';
  document.querySelectorAll('nav.site-nav a').forEach((a) => {
    const href = a.getAttribute('href');
    if (href === path || (path === '/index.html' && href === '/')) {
      a.classList.add('active');
    }
  });
}

document.addEventListener('DOMContentLoaded', setActiveNav);
