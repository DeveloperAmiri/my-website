'use strict';

function setupNavigation() {
  const header = document.querySelector('.site-header');
  const toggle = header.querySelector('.menu-toggle');
  const desktop = window.matchMedia('(min-width: 55rem)');
  const isOpen = () => toggle.getAttribute('aria-expanded') === 'true';

  function setOpen(open) {
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? 'Close navigation' : 'Open navigation');
  }

  toggle.addEventListener('click', () => setOpen(!isOpen()));
  document.addEventListener('click', (event) => {
    if (isOpen() && (!header.contains(event.target) || event.target.closest('a'))) {
      setOpen(false);
    }
  });
  header.addEventListener('focusout', (event) => {
    if (isOpen() && !header.contains(event.relatedTarget)) setOpen(false);
  });
  header.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && isOpen()) {
      setOpen(false);
      toggle.focus();
    }
  });
  desktop.addEventListener('change', () => setOpen(false));
}

function setupSectionTracking() {
  const links = [...document.querySelectorAll('#primary-nav a, .header-cta')];
  const sections = links.map((link) => document.querySelector(link.hash));
  let active = 0;
  let scheduled = false;

  function update() {
    scheduled = false;
    const readingLine = Math.max(100, window.innerHeight * 0.35);
    const atEnd = window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 2;
    let current = 0;
    for (let index = 1; index < sections.length; index += 1) {
      if (sections[index].getBoundingClientRect().top > readingLine) break;
      current = index;
    }
    // The last section can be shorter than the viewport.
    if (atEnd) current = sections.length - 1;
    if (current !== active) {
      links[active].removeAttribute('aria-current');
      links[current].setAttribute('aria-current', 'location');
      active = current;
    }
  }

  function schedule() {
    if (!scheduled) {
      scheduled = true;
      requestAnimationFrame(update);
    }
  }

  window.addEventListener('scroll', schedule, { passive: true });
  window.addEventListener('resize', schedule);
  update();
}

function setupClock() {
  const time = document.querySelector('#local-time');
  const formatter = new Intl.DateTimeFormat('en-US', {
    hour: 'numeric', minute: '2-digit', timeZone: 'Asia/Tehran'
  });
  let timer;

  function refresh() {
    clearTimeout(timer);
    if (document.hidden) return;
    const now = new Date();
    time.textContent = formatter.format(now);
    time.dateTime = now.toISOString();
    timer = setTimeout(refresh, 60000 - now.getTime() % 60000);
  }

  document.addEventListener('visibilitychange', refresh);
  refresh();
}

// Both the skill filter and the preview switcher allow a single selection.
function setupChoices(group, onChange) {
  const buttons = group.querySelectorAll('button');
  function select(value) {
    buttons.forEach((button) => {
      button.setAttribute('aria-pressed', String(button.value === value));
    });
    onChange(value);
  }

  buttons.forEach((button) => button.addEventListener('click', () => select(button.value)));
  group.hidden = false;
  return select;
}

function setupSkills() {
  const skills = document.querySelectorAll('#skill-list li');
  const status = document.querySelector('#skill-status');
  setupChoices(document.querySelector('.filters'), (category) => {
    let count = 0;
    skills.forEach((skill) => {
      skill.hidden = category !== 'all' && skill.dataset.category !== category;
      if (!skill.hidden) count += 1;
    });
    status.textContent = `Showing ${count} of ${skills.length} skills.`;
  });
}

function setupProjects() {
  const dialog = document.querySelector('#project-dialog');
  if (!dialog.showModal) return;

  const title = dialog.querySelector('#project-dialog-title');
  const details = dialog.querySelector('#project-details');
  const selectPreview = setupChoices(dialog.querySelector('.device-controls'), (view) => {
    details.querySelectorAll('[data-view]').forEach((image) => {
      image.hidden = image.dataset.view !== view;
    });
    dialog.classList.toggle('is-mobile', view === 'mobile');
  });

  function openProject(button) {
    const card = button.closest('.project-card');
    const content = card.querySelector('.project-details').content.cloneNode(true);
    const name = card.querySelector('.project-info h3').textContent;
    const dot = document.createElement('span');
    dot.className = 'accent';
    dot.textContent = '.';

    title.replaceChildren(name, dot);
    details.replaceChildren(content);
    selectPreview(window.innerWidth < 600 ? 'mobile' : 'desktop');
    dialog.showModal();
    dialog.scrollTop = 0;
  }

  document.querySelectorAll('.project-open').forEach((button) => {
    button.hidden = false;
    button.addEventListener('click', () => openProject(button));
  });

  dialog.querySelector('.dialog-close').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', (event) => {
    if (event.target === dialog) dialog.close();
  });
}

function setupEmailCopy() {
  const button = document.querySelector('.copy-email');
  const icon = button.querySelector('use');
  const address = document.querySelector('#email-address');
  const feedback = document.querySelector('.copy-feedback');
  let reset;

  button.hidden = false;
  button.addEventListener('click', async () => {
    let copied = false;
    try {
      await navigator.clipboard.writeText(address.textContent);
      copied = true;
    } catch {
      // A restricted browser may require the visitor to copy the selection manually.
      const selection = window.getSelection();
      selection.selectAllChildren(address);
      try { copied = document.execCommand('copy'); } catch { /* Keep the selection. */ }
      if (copied) selection.removeAllRanges();
    }

    feedback.textContent = copied ? 'Email copied' : 'Email selected. Use Copy to save it.';
    icon.setAttribute('href', copied ? '#check' : '#copy');
    clearTimeout(reset);
    reset = setTimeout(() => {
      feedback.textContent = '';
      icon.setAttribute('href', '#copy');
    }, 2400);
  });
}

function setupEntrances() {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches ||
      !('IntersectionObserver' in window)) return;

  const observer = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      entry.target.classList.add('entered');
      observer.unobserve(entry.target);
    }
  });
  document.querySelectorAll('[data-reveal]').forEach((element) => observer.observe(element));
}

setupNavigation();
setupSectionTracking();
setupClock();
setupSkills();
setupProjects();
setupEmailCopy();
setupEntrances();
document.querySelector('#copyright-year').textContent = new Date().getFullYear();
