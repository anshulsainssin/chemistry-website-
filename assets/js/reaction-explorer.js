/**
 * Virtual Chemistry Lab - Chemistry Reaction Explorer
 * Interactive chemical reaction exploration for the website
 */

(function() {
  'use strict';

  // ========================================
  // State
  // ========================================
  const state = {
    chemicals: [],
    reactions: [],
    safetyRules: {},
    selectedChemicals: [], // max 3
    currentReaction: null,
    filters: {
      search: '',
      type: 'all'
    }
  };

  // ========================================
  // DOM Elements
  // ========================================
  let elements = {};

  function cacheElements() {
    elements = {
      searchInput: document.getElementById('chemicalSearch'),
      typeFilter: document.getElementById('typeFilter'),
      chemicalList: document.getElementById('chemicalList'),
      beakerWrapper: document.querySelector('.explorer__beaker-wrapper'),
      dropZone: document.querySelector('.explorer__drop-zone'),
      beakerInfo: document.querySelector('.explorer__beaker-info'),
      volumeDisplay: document.getElementById('volumeDisplay'),
      tempDisplay: document.getElementById('tempDisplay'),
      colorDisplay: document.getElementById('colorDisplay'),
      phDisplay: document.getElementById('phDisplay'),
      stirBtn: document.getElementById('stirBtn'),
      heatBtn: document.getElementById('heatBtn'),
      coolBtn: document.getElementById('coolBtn'),
      resetBtn: document.getElementById('resetBtn'),
      panelContent: document.querySelector('.explorer__panel-content'),
      reactionSummary: document.getElementById('reactionSummary'),
      reactionSummaryContent: document.getElementById('reactionSummaryContent'),
      contentsList: document.getElementById('contentsList'),
      monkeySafety: document.querySelector('.monkey-safety'),
      monkeyBubble: document.querySelector('.monkey-safety__bubble'),
      monkeyMessage: document.querySelector('.monkey-safety__message')
    };
  }

  // ========================================
  // Data Loading
  // ========================================
  async function loadData() {
    try {
      const response = await fetch('assets/data/reactions.json');
      if (!response.ok) throw new Error('Failed to load reaction data');
      const data = await response.json();
      
      state.chemicals = data.chemicals || [];
      state.reactions = data.reactions || [];
      state.safetyRules = Object.fromEntries(
        (data.safetyRules || []).map(rule => [rule.hazard, rule])
      );
      
      renderChemicalList();
      updateSafetyMessage('welcome');
    } catch (error) {
      console.error('Error loading reaction data:', error);
      showErrorState();
    }
  }

  function showErrorState() {
    if (elements.chemicalList) {
      elements.chemicalList.innerHTML = `
        <div class="explorer__placeholder" style="padding: var(--space-6); text-align: center;">
          <p class="explorer__placeholder-text">Unable to load chemical data</p>
          <p class="explorer__placeholder-hint">Please refresh the page or try again later</p>
        </div>
      `;
    }
  }

  // ========================================
  // Chemical List Rendering
  // ========================================
  function renderChemicalList() {
    if (!elements.chemicalList) return;
    
    let filtered = state.chemicals.filter(chem => {
      const matchesSearch = chem.name.toLowerCase().includes(state.filters.search.toLowerCase()) ||
                           chem.formula.toLowerCase().includes(state.filters.search.toLowerCase());
      const matchesType = state.filters.type === 'all' || chem.type === state.filters.type;
      return matchesSearch && matchesType;
    });
    
    elements.chemicalList.innerHTML = filtered.map(chem => `
      <div class="chemical-item" draggable="true" data-chemical-id="${chem.id}">
        <div class="chemical-item__icon" style="background: ${chem.color}; color: ${getContrastColor(chem.color)};" aria-hidden="true">${chem.icon}</div>
        <div class="chemical-item__info">
          <div class="chemical-item__name">${escapeHtml(chem.name)}</div>
          <div class="chemical-item__formula">${escapeHtml(chem.formula)}</div>
        </div>
        <span class="chemical-item__type" style="background: var(--color-${chem.type}-soft, var(--color-primary-soft)); color: var(--color-${chem.type}, var(--color-primary)); padding: 2px 8px; border-radius: var(--radius-full); font-size: var(--text-xs); text-transform: capitalize;">${chem.type}</span>
      </div>
    `).join('');
    
    attachDragListeners();
  }

  function getContrastColor(hex) {
    // Simple contrast calculation
    const r = parseInt(hex.slice(1, 3), 16);
    const g = parseInt(hex.slice(3, 5), 16);
    const b = parseInt(hex.slice(5, 7), 16);
    const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
    return luminance > 0.5 ? '#333' : '#fff';
  }

  function attachDragListeners() {
    document.querySelectorAll('.chemical-item').forEach(item => {
      item.addEventListener('dragstart', handleDragStart);
      item.addEventListener('dragend', handleDragEnd);
      // Add click/tap support for mobile
      item.addEventListener('click', handleChemicalClick);
      item.addEventListener('touchend', handleChemicalTouch, { passive: true });
    });
  }

  function handleChemicalClick(e) {
    // Prevent click during drag
    if (e.currentTarget.classList.contains('dragging')) return;
    const chemId = e.currentTarget.dataset.chemicalId;
    addChemicalToBeaker(chemId);
  }

  function handleChemicalTouch(e) {
    // Prevent touch during drag
    if (e.currentTarget.classList.contains('dragging')) return;
    const chemId = e.currentTarget.dataset.chemicalId;
    // Add visual feedback
    e.currentTarget.classList.add('tap-active');
    setTimeout(() => e.currentTarget.classList.remove('tap-active'), 150);
    addChemicalToBeaker(chemId);
  }

  function handleDragStart(e) {
    const chemId = e.currentTarget.dataset.chemicalId;
    e.dataTransfer.setData('text/plain', chemId);
    e.currentTarget.classList.add('dragging');
    elements.dropZone.classList.add('active');
  }

  function handleDragEnd(e) {
    e.currentTarget.classList.remove('dragging');
    elements.dropZone.classList.remove('active');
  }

  // ========================================
  // Drop Zone Handling
  // ========================================
  function initDropZone() {
    if (!elements.dropZone) return;
    
    ['dragenter', 'dragover', 'dragleave', 'drop'].forEach(eventName => {
      elements.dropZone.addEventListener(eventName, preventDefaults, false);
      document.body.addEventListener(eventName, preventDefaults, false);
    });
    
    ['dragenter', 'dragover'].forEach(eventName => {
      elements.dropZone.addEventListener(eventName, highlight, false);
    });
    
    ['dragleave', 'drop'].forEach(eventName => {
      elements.dropZone.addEventListener(eventName, unhighlight, false);
    });
    
    elements.dropZone.addEventListener('drop', handleDrop, false);
  }

  function preventDefaults(e) {
    e.preventDefault();
    e.stopPropagation();
  }

  function highlight(e) {
    elements.dropZone.classList.add('active');
  }

  function unhighlight(e) {
    elements.dropZone.classList.remove('active');
  }

  function handleDrop(e) {
    const chemId = e.dataTransfer.getData('text/plain');
    addChemicalToBeaker(chemId);
    elements.dropZone.classList.remove('active');
  }

  // ========================================
  // Beaker Management
  // ========================================
  function addChemicalToBeaker(chemId) {
    const chemical = state.chemicals.find(c => c.id === chemId);
    if (!chemical) return;
    
    // Check if already in beaker
    if (state.selectedChemicals.some(c => c.id === chemId)) {
      showToast('Already in beaker', 'info');
      return;
    }
    
    // Limit to 3 chemicals
    if (state.selectedChemicals.length >= 3) {
      showToast('Beaker can hold maximum 3 chemicals', 'warning');
      return;
    }
    
    state.selectedChemicals.push({ ...chemical, amount: '10 mL' });
    updateBeakerUI();
    checkForReaction();
    updateSafetyMessage();
    showToast(`Added ${chemical.name}`, 'success');
  }

  function removeChemicalFromBeaker(chemId) {
    state.selectedChemicals = state.selectedChemicals.filter(c => c.id !== chemId);
    updateBeakerUI();
    checkForReaction();
    updateSafetyMessage();
  }

  function updateBeakerUI() {
    // Update contents list
    if (elements.contentsList) {
      if (state.selectedChemicals.length === 0) {
        elements.contentsList.innerHTML = '<li class="explorer__contents-empty" style="color: var(--color-400); text-align: center; padding: var(--space-4);">Beaker is empty</li>';
      } else {
        elements.contentsList.innerHTML = state.selectedChemicals.map((chem, index) => `
          <li class="content-item" data-chem-index="${index}">
            <div class="content-item__info">
              <div class="content-item__icon" style="background: ${chem.color}; color: ${getContrastColor(chem.color)};">${chem.icon}</div>
              <div>
                <div class="content-item__name">${escapeHtml(chem.name)}</div>
                <div class="content-item__amount">${chem.amount}</div>
              </div>
            </div>
            <button class="content-item__remove" aria-label="Remove ${escapeHtml(chem.name)}">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
            </button>
          </li>
        `).join('');
        
        // Attach remove listeners
        elements.contentsList.querySelectorAll('.content-item__remove').forEach((btn, index) => {
          btn.addEventListener('click', () => removeChemicalFromBeaker(state.selectedChemicals[index].id));
        });
      }
    }
    
    // Update beaker info displays
    updateBeakerInfo();
  }

  function updateBeakerInfo() {
    if (!elements.beakerInfo) return;
    
    if (state.selectedChemicals.length === 0) {
      elements.volumeDisplay.textContent = '0 mL';
      elements.tempDisplay.textContent = '25°C';
      elements.colorDisplay.textContent = 'Clear';
      if (elements.phDisplay) elements.phDisplay.textContent = '7.0';
      return;
    }
    
    // Calculate combined properties (simplified)
    const totalVolume = state.selectedChemicals.length * 10;
    elements.volumeDisplay.textContent = `${totalVolume} mL`;
    
    // Temperature: exothermic reactions increase temp
    let temp = 25;
    if (state.currentReaction && state.currentReaction.observations.some(o => o.toLowerCase().includes('temperature') || o.toLowerCase().includes('exothermic'))) {
      temp = 35 + Math.random() * 10;
    }
    elements.tempDisplay.textContent = `${Math.round(temp)}°C`;
    
    // Color: mix colors (simplified - take first colored chemical)
    const coloredChem = state.selectedChemicals.find(c => c.color !== '#FFFFFF' && c.color !== '#F0F0F0');
    elements.colorDisplay.textContent = coloredChem ? 'Mixed' : 'Clear';
    
    // pH: calculate based on acids/bases
    let ph = 7;
    const acids = state.selectedChemicals.filter(c => c.type === 'acid').length;
    const bases = state.selectedChemicals.filter(c => c.type === 'base').length;
    if (acids > bases) ph = Math.max(1, 7 - (acids - bases) * 2);
    else if (bases > acids) ph = Math.min(14, 7 + (bases - acids) * 2);
    if (elements.phDisplay) elements.phDisplay.textContent = ph.toFixed(1);
  }

  // ========================================
  // Reaction Detection
  // ========================================
  function checkForReaction() {
    if (state.selectedChemicals.length < 2) {
      state.currentReaction = null;
      renderNoReaction();
      return;
    }
    
    const chemIds = state.selectedChemicals.map(c => c.id).sort();
    
    // Find matching reaction (order-independent)
    const reaction = state.reactions.find(r => {
      const reactantIds = r.reactants.sort();
      return arraysEqual(chemIds, reactantIds);
    });
    
    if (reaction) {
      state.currentReaction = reaction;
      renderReaction(reaction);
    } else {
      state.currentReaction = null;
      renderNoReaction();
    }
  }

  function arraysEqual(a, b) {
    if (a.length !== b.length) return false;
    return a.every((val, i) => val === b[i]);
  }

  function renderReaction(reaction) {
    if (!elements.panelContent) return;
    
    // Show reaction summary
    if (elements.reactionSummary) elements.reactionSummary.hidden = false;
    if (elements.reactionSummaryContent) {
      elements.reactionSummaryContent.innerHTML = `
        <div class="reaction-detail">
          <div class="reaction-detail__label">Reactants</div>
          <div class="reaction-detail__value">${reaction.reactants.map(id => {
            const chem = state.chemicals.find(c => c.id === id);
            return chem ? `${chem.name} (${chem.formula})` : id;
          }).join(' + ')}</div>
        </div>
        <div class="reaction-detail">
          <div class="reaction-detail__label">Type</div>
          <div class="reaction-detail__value">${reaction.type.replace('-', ' ').replace(/\b\w/g, l => l.toUpperCase())}</div>
        </div>
        <div class="reaction-detail">
          <div class="reaction-detail__label">Balanced Equation</div>
          <div class="reaction-detail__value" style="font-family: var(--font-mono); white-space: pre-wrap;">${escapeHtml(reaction.equation)}</div>
        </div>
        <div class="reaction-detail">
          <div class="reaction-detail__label">Observations</div>
          <div class="reaction-detail__value">
            <ul style="margin: 0; padding-left: var(--space-4);">
              ${reaction.observations.map(obs => `<li>${escapeHtml(obs)}</li>`).join('')}
            </ul>
          </div>
        </div>
        <div class="reaction-detail">
          <div class="reaction-detail__label">Explanation</div>
          <div class="reaction-detail__value">${escapeHtml(reaction.explanation)}</div>
        </div>
        <div class="reaction-detail">
          <div class="reaction-detail__label">Safety Notes</div>
          <div class="reaction-detail__value" style="color: var(--color-error);">${escapeHtml(reaction.safety)}</div>
        </div>
        ${reaction.conditions ? `<div class="reaction-detail"><div class="reaction-detail__label">Conditions</div><div class="reaction-detail__value">${escapeHtml(reaction.conditions)}</div></div>` : ''}
      `;
    }
    
    // Update panel content
    elements.panelContent.innerHTML = `
      <div class="explorer__reaction-summary">
        <h4 class="explorer__summary-title">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>
          Reaction Detected!
        </h4>
        <div class="explorer__summary-content">
          <div class="reaction-detail">
            <div class="reaction-detail__label">Reactants</div>
            <div class="reaction-detail__value">${reaction.reactants.map(id => {
              const chem = state.chemicals.find(c => c.id === id);
              return chem ? `${chem.name} (${chem.formula})` : id;
            }).join(' + ')}</div>
          </div>
          <div class="reaction-detail">
            <div class="reaction-detail__label">Type</div>
            <div class="reaction-detail__value">${reaction.type.replace('-', ' ').replace(/\b\w/g, l => l.toUpperCase())}</div>
          </div>
          <div class="reaction-detail">
            <div class="reaction-detail__label">Balanced Equation</div>
            <div class="reaction-detail__value" style="font-family: var(--font-mono); white-space: pre-wrap;">${escapeHtml(reaction.equation)}</div>
          </div>
          <div class="reaction-detail">
            <div class="reaction-detail__label">Key Observations</div>
            <div class="reaction-detail__value">
              <ul style="margin: 0; padding-left: var(--space-4);">
                ${reaction.observations.slice(0, 3).map(obs => `<li>${escapeHtml(obs)}</li>`).join('')}
              </ul>
            </div>
          </div>
        </div>
      </div>
    `;
  }

  function renderNoReaction() {
    if (elements.reactionSummary) elements.reactionSummary.hidden = true;
    if (elements.panelContent) {
      elements.panelContent.innerHTML = `
        <div class="explorer__placeholder">
          <svg class="explorer__placeholder-icon" viewBox="0 0 60 60" aria-hidden="true">
            <circle cx="30" cy="30" r="25" fill="none" stroke="currentColor" stroke-width="2" opacity="0.3"/>
            <path d="M30 15v20l15 15" stroke="currentColor" stroke-width="2" stroke-linecap="round" opacity="0.5"/>
          </svg>
          <p class="explorer__placeholder-text">${state.selectedChemicals.length < 2 ? 'Add at least 2 chemicals to see reactions' : 'No known reaction for this combination'}</p>
          <p class="explorer__placeholder-hint">Try: Acid + Base, Acid + Metal, Acid + Carbonate, Metal + Salt solution...</p>
        </div>
      `;
    }
  }

  // ========================================
  // Action Buttons
  // ========================================
  function initActionButtons() {
    if (elements.stirBtn) {
      elements.stirBtn.addEventListener('click', () => {
        showToast('Mixture stirred', 'info');
        animateBeaker('stir');
      });
    }
    
    if (elements.heatBtn) {
      elements.heatBtn.addEventListener('click', () => {
        showToast('Heating started', 'info');
        animateBeaker('heat');
        updateSafetyMessage('heat');
      });
    }
    
    if (elements.coolBtn) {
      elements.coolBtn.addEventListener('click', () => {
        showToast('Cooling started', 'info');
        animateBeaker('cool');
      });
    }
    
    if (elements.resetBtn) {
      elements.resetBtn.addEventListener('click', resetBeaker);
    }
  }

  function animateBeaker(action) {
    const beaker = document.querySelector('.explorer__beaker');
    if (!beaker) return;
    
    beaker.style.transition = 'transform 0.5s ease';
    
    switch (action) {
      case 'stir':
        beaker.style.transform = 'rotate(-3deg)';
        setTimeout(() => { beaker.style.transform = 'rotate(3deg)'; }, 150);
        setTimeout(() => { beaker.style.transform = 'rotate(0deg)'; }, 300);
        break;
      case 'heat':
        beaker.style.transform = 'scale(1.02)';
        beaker.style.filter = 'drop-shadow(0 0 10px var(--color-secondary))';
        break;
      case 'cool':
        beaker.style.transform = 'scale(1)';
        beaker.style.filter = 'none';
        break;
    }
  }

  function resetBeaker() {
    state.selectedChemicals = [];
    state.currentReaction = null;
    updateBeakerUI();
    checkForReaction();
    updateSafetyMessage('welcome');
    showToast('Beaker cleared', 'success');
    
    const beaker = document.querySelector('.explorer__beaker');
    if (beaker) {
      beaker.style.transform = 'scale(1)';
      beaker.style.filter = 'none';
    }
  }

  // ========================================
  // Safety Messages (Monkey Mascot)
  // ========================================
  function updateSafetyMessage(context = 'welcome') {
    if (!elements.monkeyMessage || !elements.monkeyBubble) return;
    
    // Collect all hazards from selected chemicals
    const hazards = [...new Set(state.selectedChemicals.map(c => c.hazard))];
    
    let message = '';
    let bubbleText = '';
    
    switch (context) {
      case 'welcome':
        message = 'Welcome to the Chemistry Reaction Explorer! Drag chemicals from the left into the beaker to discover reactions.';
        bubbleText = 'Hi! I\'m Dr. Bandar. Let\'s explore chemistry safely! 🐒';
        break;
      case 'heat':
        message = 'Heating chemicals can change reaction rates and products. Always use a water bath for flammable liquids. Never heat closed containers!';
        bubbleText = 'Careful! Heating needs adult supervision. 🔥';
        break;
      case 'corrosive':
        message = 'You have corrosive chemicals in the beaker. Wear goggles and gloves. Rinse any spills immediately with lots of water.';
        bubbleText = 'Ouch! Corrosive chemicals burn! Wear your goggles! 😰';
        break;
      case 'flammable':
        message = 'Flammable substances detected. Keep away from open flames, sparks, and heat sources. Use in a well-ventilated area.';
        bubbleText = 'Whoa! Flammable! No open flames near me! 🔥';
        break;
      case 'oxidizer':
        message = 'Oxidizer present. Can cause fire when in contact with flammable materials. Store separately from organic compounds.';
        bubbleText = 'Watch out! Oxidizers make fires worse! ⚡';
        break;
      case 'explosive':
        message = '⚠️ EXPLOSIVE HAZARD! This combination can form explosive compounds. Do not perform without expert supervision.';
        bubbleText = '💥 DANGER! Explosive! Don\'t try this! 💥';
        break;
      default:
        // Check for specific hazards
        if (hazards.includes('explosive')) {
          updateSafetyMessage('explosive');
          return;
        }
        if (hazards.includes('corrosive')) {
          updateSafetyMessage('corrosive');
          return;
        }
        if (hazards.includes('flammable')) {
          updateSafetyMessage('flammable');
          return;
        }
        if (hazards.includes('oxidizer')) {
          updateSafetyMessage('oxidizer');
          return;
        }
        if (hazards.includes('toxic') || hazards.includes('harmful')) {
          message = 'Some chemicals here are toxic or harmful. Avoid skin contact and inhalation. Wash hands after use.';
          bubbleText = 'Be careful! Toxic stuff! Wash your paws after! 😷';
          break;
        }
        if (hazards.includes('irritant')) {
          message = 'Irritant chemicals present. Wear goggles and gloves. Ensure good ventilation.';
          bubbleText = 'Achoo! Irritants make me sneeze! 😷';
          break;
        }
        // Default safe message
        message = 'Good choice! These chemicals are relatively safe. Remember: always wear goggles in the lab!';
        bubbleText = 'Smart choices! Safety first, young scientist! 👍';
    }
    
    elements.monkeyMessage.textContent = message;
    elements.monkeyBubble.textContent = bubbleText;
  }

  // ========================================
  // Search & Filter
  // ========================================
  function initSearchAndFilter() {
    if (elements.searchInput) {
      elements.searchInput.addEventListener('input', debounce(() => {
        state.filters.search = elements.searchInput.value;
        renderChemicalList();
      }, 200));
    }
    
    if (elements.typeFilter) {
      elements.typeFilter.addEventListener('change', () => {
        state.filters.type = elements.typeFilter.value;
        renderChemicalList();
      });
    }
  }

  // ========================================
  // Utility Functions
  // ========================================
  function debounce(func, wait) {
    let timeout;
    return function(...args) {
      clearTimeout(timeout);
      timeout = setTimeout(() => func.apply(this, args), wait);
    };
  }

  function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
  }

  function showToast(message, type = 'info') {
    if (window.VCL && window.VCL.showToast) {
      window.VCL.showToast(message, type);
    } else {
      console.log(`[${type.toUpperCase()}] ${message}`);
    }
  }

  // ========================================
  // Initialize
  // ========================================
  function init() {
    cacheElements();
    loadData();
    initDropZone();
    initActionButtons();
    initSearchAndFilter();
    
    console.log('Chemistry Reaction Explorer initialized');
  }

  // Auto-init when DOM ready
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

  // Expose for debugging
  window.ReactionExplorer = {
    state: () => ({ ...state }),
    addChemical: addChemicalToBeaker,
    reset: resetBeaker
  };

})();