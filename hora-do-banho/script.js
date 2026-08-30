// Mobile menu toggle
const navToggle = document.getElementById('navToggle');
const mainNav = document.getElementById('mainNav');

navToggle.addEventListener('click', () => {
  const isOpen = mainNav.classList.toggle('open');
  navToggle.classList.toggle('open', isOpen);
  navToggle.setAttribute('aria-expanded', String(isOpen));
});

mainNav.querySelectorAll('a').forEach((link) => {
  link.addEventListener('click', () => {
    mainNav.classList.remove('open');
    navToggle.classList.remove('open');
    navToggle.setAttribute('aria-expanded', 'false');
  });
});

// Highlight active nav link on scroll
const sections = document.querySelectorAll('main section[id]');
const navLinks = document.querySelectorAll('.main-nav a');

const highlightNav = () => {
  let current = sections[0]?.id;
  sections.forEach((section) => {
    const top = section.offsetTop - 120;
    if (window.scrollY >= top) current = section.id;
  });
  navLinks.forEach((link) => {
    link.classList.toggle('active', link.getAttribute('href') === `#${current}`);
  });
};

window.addEventListener('scroll', highlightNav, { passive: true });
highlightNav();

// Simple testimonial dots (visual only, cards are static per breakpoint)
const dots = document.querySelectorAll('.dots .dot');
const reviewCards = document.querySelectorAll('.review-card');

dots.forEach((dot, i) => {
  dot.addEventListener('click', () => {
    dots.forEach((d) => d.classList.remove('active'));
    dot.classList.add('active');
    reviewCards[i]?.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' });
  });
});
