/**
 * Virtual Chemistry Lab - Official Website
 * Main JavaScript Module
 */

(function() {
  'use strict';

  // ========================================
  // State Management
  // ========================================
  const state = {
    theme: 'light',
    navOpen: false,
    currentPage: getCurrentPage()
  };

  // ========================================
  // DOM Elements
  // ========================================
  const elements = {
    html: document.documentElement,
    header: document.querySelector('.header'),
    navLinks: document.querySelector('.nav__links'),
    menuToggle: document.querySelector('.nav__menu-toggle'),
    themeToggle: document.querySelector('.nav__theme-toggle'),
    langToggle: document.querySelector('.nav__lang-toggle'),
    langText: document.querySelector('.lang-current'),
    navLinksList: document.querySelectorAll('.nav__link'),
    footerYear: document.querySelector('.footer__copyright')
  };

  // ========================================
  // Utility Functions
  // ========================================
  function getCurrentPage() {
    const path = window.location.pathname;
    const page = path.split('/').pop().replace('.html', '');
    return page || 'index';
  }

  function setTheme(theme) {
    state.theme = theme;
    elements.html.setAttribute('data-theme', theme);
    localStorage.setItem('vcl-theme', theme);
    updateThemeIcon();
  }

  function toggleTheme() {
    setTheme(state.theme === 'light' ? 'dark' : 'light');
  }

  function updateThemeIcon() {
    const isDark = state.theme === 'dark';
    if (elements.themeToggle) {
      elements.themeToggle.setAttribute('aria-pressed', isDark);
      elements.themeToggle.setAttribute('aria-label', isDark ? 'Switch to light mode' : 'Switch to dark mode');
    }
  }

  function toggleNav() {
    state.navOpen = !state.navOpen;
    elements.navLinks.classList.toggle('open', state.navOpen);
    elements.menuToggle.setAttribute('aria-expanded', state.navOpen);
    elements.menuToggle.setAttribute('aria-label', state.navOpen ? 'Close menu' : 'Open menu');
    document.body.style.overflow = state.navOpen ? 'hidden' : '';
  }

  function closeNav() {
    if (state.navOpen) {
      state.navOpen = false;
      elements.navLinks.classList.remove('open');
      elements.menuToggle.setAttribute('aria-expanded', 'false');
      elements.menuToggle.setAttribute('aria-label', 'Open menu');
      document.body.style.overflow = '';
    }
  }

  function setActiveNavLink() {
    const currentPath = window.location.pathname;
    elements.navLinksList.forEach(link => {
      const href = link.getAttribute('href');
      if (href === currentPath || (currentPath === '/' && href === 'index.html')) {
        link.classList.add('nav__link--active');
        link.setAttribute('aria-current', 'page');
      } else {
        link.classList.remove('nav__link--active');
        link.removeAttribute('aria-current');
      }
    });
  }

  function handleHeaderScroll() {
    if (window.scrollY > 20) {
      elements.header.classList.add('scrolled');
    } else {
      elements.header.classList.remove('scrolled');
    }
  }

  function initTheme() {
    const savedTheme = localStorage.getItem('vcl-theme');
    const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    const initialTheme = savedTheme || (prefersDark ? 'dark' : 'light');
    setTheme(initialTheme);

    // Listen for system theme changes
    window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', e => {
      if (!localStorage.getItem('vcl-theme')) {
        setTheme(e.matches ? 'dark' : 'light');
      }
    });
  }

  function initLanguage() {
    const savedLang = localStorage.getItem('vcl-lang') || 'en';
    updateLanguage(savedLang);
  }

  function updateLanguage(lang) {
    localStorage.setItem('vcl-lang', lang);
    if (elements.langText) {
      elements.langText.textContent = lang === 'en' ? 'EN' : 'हि';
    }
    elements.langToggle.setAttribute('aria-pressed', lang === 'hi');
    elements.langToggle.setAttribute('aria-label', lang === 'en' ? 'हिंदी में बदलें' : 'Switch to English');
    document.documentElement.lang = lang;
    
    // Trigger language change event for page-specific translations
    window.dispatchEvent(new CustomEvent('vcl:langchange', { detail: { lang } }));
  }

  function toggleLanguage() {
    const currentLang = localStorage.getItem('vcl-lang') || 'en';
    updateLanguage(currentLang === 'en' ? 'hi' : 'en');
  }

  function showToast(message, type = 'info', title = '') {
    const container = getOrCreateToastContainer();
    const toast = createToast(message, type, title);
    container.appendChild(toast);
    
    // Auto remove after 5 seconds
    setTimeout(() => {
      toast.style.animation = 'toastIn 0.3s ease reverse';
      setTimeout(() => toast.remove(), 300);
    }, 5000);
  }

  function getOrCreateToastContainer() {
    let container = document.querySelector('.toast-container');
    if (!container) {
      container = document.createElement('div');
      container.className = 'toast-container';
      container.setAttribute('aria-live', 'polite');
      container.setAttribute('aria-label', 'Notifications');
      document.body.appendChild(container);
    }
    return container;
  }

  function createToast(message, type, title) {
    const toast = document.createElement('div');
    toast.className = `toast toast--${type}`;
    toast.setAttribute('role', 'alert');
    toast.setAttribute('aria-live', 'polite');
    
    const icons = {
      success: '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>',
      error: '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/></svg>',
      warning: '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>',
      info: '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/></svg>'
    };
    
    toast.innerHTML = `
      <div class="toast__icon" aria-hidden="true">${icons[type] || icons.info}</div>
      <div class="toast__content">
        ${title ? `<div class="toast__title">${escapeHtml(title)}</div>` : ''}
        <div class="toast__message">${escapeHtml(message)}</div>
      </div>
      <button class="toast__close" aria-label="Dismiss notification">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
      </button>
    `;
    
    toast.querySelector('.toast__close').addEventListener('click', () => {
      toast.style.animation = 'toastIn 0.3s ease reverse';
      setTimeout(() => toast.remove(), 300);
    });
    
    return toast;
  }

  function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
  }

  function setFooterYear() {
    if (elements.footerYear) {
      elements.footerYear.textContent = elements.footerYear.textContent.replace(/\d{4}/, new Date().getFullYear());
    }
  }

  // ========================================
  // Form Handling
  // ========================================
  function initForms() {
    document.querySelectorAll('form[data-ajax]').forEach(form => {
      form.addEventListener('submit', handleFormSubmit);
    });
  }

  async function handleFormSubmit(event) {
    event.preventDefault();
    const form = event.target;
    const submitBtn = form.querySelector('button[type="submit"]');
    const messageEl = form.querySelector('[data-form-message]');
    
    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.dataset.originalText = submitBtn.textContent;
      submitBtn.textContent = 'Submitting...';
    }
    
    try {
      const formData = new FormData(form);
      const data = Object.fromEntries(formData);
      
      // In production, replace with actual API endpoint
      const response = await submitFormData(data, form.dataset.endpoint);
      
      if (response.success) {
        showToast(response.message || 'Submitted successfully!', 'success');
        form.reset();
        if (messageEl) {
          messageEl.textContent = response.message || 'Submitted successfully!';
          messageEl.className = 'form-message form-message--success';
        }
      } else {
        throw new Error(response.message || 'Submission failed');
      }
    } catch (error) {
      showToast(error.message, 'error');
      if (messageEl) {
        messageEl.textContent = error.message;
        messageEl.className = 'form-message form-message--error';
      }
    } finally {
      if (submitBtn) {
        submitBtn.disabled = false;
        submitBtn.textContent = submitBtn.dataset.originalText || 'Submit';
      }
    }
  }

  async function submitFormData(data, endpoint) {
    // Placeholder - replace with actual backend integration
    // For now, simulate success
    console.log('Form submission:', data, 'to', endpoint);
    
    // Simulate network delay
    await new Promise(resolve => setTimeout(resolve, 1000));
    
    // TODO: Replace with actual API call
    // const response = await fetch(endpoint, {
    //   method: 'POST',
    //   headers: { 'Content-Type': 'application/json' },
    //   body: JSON.stringify(data)
    // });
    // return response.json();
    
    return { success: true, message: 'Thank you! Your submission has been received.' };
  }

  // ========================================
  // Intersection Observer for Animations
  // ========================================
  function initScrollAnimations() {
    const observerOptions = {
      root: null,
      rootMargin: '0px 0px -50px 0px',
      threshold: 0.1
    };
    
    const observer = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('animate-in');
          observer.unobserve(entry.target);
        }
      });
    }, observerOptions);
    
    document.querySelectorAll('.animate-on-scroll').forEach(el => {
      observer.observe(el);
    });
  }

  // ========================================
  // Smooth Scroll for Anchor Links
  // ========================================
  function initSmoothScroll() {
    document.querySelectorAll('a[href^="#"]').forEach(anchor => {
      anchor.addEventListener('click', function(e) {
        const targetId = this.getAttribute('href');
        if (targetId === '#') return;
        
        const target = document.querySelector(targetId);
        if (target) {
          e.preventDefault();
          closeNav();
          const headerHeight = elements.header.offsetHeight;
          const targetPosition = target.getBoundingClientRect().top + window.pageYOffset - headerHeight;
          
          window.scrollTo({
            top: targetPosition,
            behavior: 'smooth'
          });
          
          // Focus target for accessibility
          target.setAttribute('tabindex', '-1');
          target.focus({ preventScroll: true });
        }
      });
    });
  }

  // ========================================
  // Keyboard Navigation
  // ========================================
  function initKeyboardNav() {
    document.addEventListener('keydown', (e) => {
      // Escape closes mobile nav
      if (e.key === 'Escape') {
        closeNav();
      }
      
      // Tab trapping in mobile nav
      if (state.navOpen && e.key === 'Tab') {
        const focusableElements = elements.navLinks.querySelectorAll(
          'a[href], button, input, select, textarea, [tabindex]:not([tabindex="-1"])'
        );
        const firstElement = focusableElements[0];
        const lastElement = focusableElements[focusableElements.length - 1];
        
        if (e.shiftKey && document.activeElement === firstElement) {
          e.preventDefault();
          lastElement.focus();
        } else if (!e.shiftKey && document.activeElement === lastElement) {
          e.preventDefault();
          firstElement.focus();
        }
      }
    });
  }

  // ========================================
  // Initialize Everything
  // ========================================
  function init() {
    initTheme();
    initLanguage();
    setActiveNavLink();
    setFooterYear();
    initForms();
    initScrollAnimations();
    initSmoothScroll();
    initKeyboardNav();
    
    // Event Listeners
    if (elements.menuToggle) {
      elements.menuToggle.addEventListener('click', toggleNav);
    }
    
    if (elements.themeToggle) {
      elements.themeToggle.addEventListener('click', toggleTheme);
    }
    
    if (elements.langToggle) {
      elements.langToggle.addEventListener('click', toggleLanguage);
    }
    
    // Close nav on link click
    elements.navLinksList.forEach(link => {
      link.addEventListener('click', closeNav);
    });
    
    // Header scroll effect
    window.addEventListener('scroll', handleHeaderScroll, { passive: true });
    
    // Handle page transitions
    window.addEventListener('pageshow', (e) => {
      if (e.persisted) {
        setActiveNavLink();
      }
    });
    
    console.log('Virtual Chemistry Lab Website initialized');
  }

  // ========================================
  // Public API
  // ========================================
  window.VCL = {
    showToast,
    setTheme,
    toggleTheme,
    updateLanguage,
    getCurrentPage: () => state.currentPage,
    state: () => ({ ...state })
  };

  // Initialize when DOM is ready
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

})();