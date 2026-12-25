/* BankLearn global voice guidance.
 * Reads the currently displayed interface in the selected app language.
 * Uses the device/browser speech engine so it works offline when the device
 * has an installed voice for the selected language.
 */
(() => {
  'use strict';

  if (!('speechSynthesis' in window) || !('SpeechSynthesisUtterance' in window)) {
    console.warn('BankLearn voice guidance: speech synthesis is unavailable on this device.');
    return;
  }

  const synth = window.speechSynthesis;
  const root = document.getElementById('view');
  if (!root) return;

  let timer = 0;
  let lastText = '';
  let generation = 0;
  let activeLang = document.documentElement.lang || 'en';

  const clean = (value) => String(value || '')
    .replace(/\s+/g, ' ')
    // Never read account-like identifiers, PINs, phone numbers or amounts.
    .replace(/\b\d{4,}\b/g, '')
    .replace(/₦\s*[\d,]+(?:\.\d{1,2})?/g, ' money amount ')
    .replace(/\s+/g, ' ')
    .trim();

  const isVisible = (el) => {
    if (!el || el.closest('[hidden], [aria-hidden="true"]')) return false;
    const style = window.getComputedStyle(el);
    return style.display !== 'none' && style.visibility !== 'hidden';
  };

  function displayedText() {
    const selectors = [
      'h1', 'h2', 'h3', 'p', 'label', 'li', 'dt', 'dd',
      '.msg', '.err', '.feedback', '.note', '.hint', '.warn',
      'button', 'a'
    ].join(',');
    const parts = [];
    const seen = new Set();

    root.querySelectorAll(selectors).forEach((el) => {
      if (!isVisible(el) || el.matches('input, textarea, select, .tag, .token')) return;
      if (el.closest('.tabs, .audio')) return;
      const text = clean(el.innerText || el.textContent);
      if (!text || text.length < 2 || text.length > 240 || seen.has(text)) return;
      seen.add(text);
      parts.push(text);
    });

    // Speak modal prompts and transient status messages as they appear.
    ['#dlg-text', '#toast'].forEach((selector) => {
      const el = document.querySelector(selector);
      if (el && isVisible(el)) {
        const text = clean(el.innerText || el.textContent);
        if (text && !seen.has(text)) parts.push(text);
      }
    });

    return parts.join('. ').slice(0, 1100);
  }

  function chooseVoice(lang) {
    const voices = synth.getVoices();
    const prefix = lang === 'ha' ? 'ha' : 'en';
    return voices.find(v => (v.lang || '').toLowerCase() === (prefix === 'ha' ? 'ha-ng' : 'en-ng'))
      || voices.find(v => (v.lang || '').toLowerCase().startsWith(prefix))
      || null;
  }

  function speak(text) {
    const lang = (document.documentElement.lang || 'en').toLowerCase().startsWith('ha') ? 'ha' : 'en';
    activeLang = lang;
    if (!text || text === lastText) return;
    lastText = text;
    const token = ++generation;
    synth.cancel();

    // Split into short sentences to avoid long utterance limits in Android WebView.
    const sentences = text.match(/[^.!?]+[.!?]?/g) || [text];
    let index = 0;
    const next = () => {
      if (token !== generation || index >= sentences.length) return;
      const sentence = sentences[index++].trim();
      if (!sentence) { next(); return; }
      const utterance = new SpeechSynthesisUtterance(sentence);
      utterance.lang = lang === 'ha' ? 'ha-NG' : 'en-NG';
      utterance.rate = 0.94;
      utterance.pitch = 1;
      const voice = chooseVoice(lang);
      if (voice) utterance.voice = voice;
      utterance.onend = next;
      utterance.onerror = (event) => {
        if (event.error !== 'canceled' && event.error !== 'interrupted') {
          console.warn('BankLearn voice guidance playback issue:', event.error);
        }
      };
      synth.speak(utterance);
    };
    next();
  }

  function schedule() {
    window.clearTimeout(timer);
    timer = window.setTimeout(() => speak(displayedText()), 650);
  }

  const observer = new MutationObserver((records) => {
    const relevant = records.some((record) => {
      if (record.type === 'attributes') return record.attributeName === 'lang' || record.attributeName === 'hidden';
      return true;
    });
    if (relevant) schedule();
  });

  observer.observe(root, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['hidden', 'aria-hidden'] });
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
  const toast = document.getElementById('toast');
  const dialog = document.getElementById('dlg');
  [toast, dialog].filter(Boolean).forEach(el => observer.observe(el, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['hidden', 'class'] }));

  // Stop the previous screen's narration immediately when the learner acts or navigates.
  document.addEventListener('click', (event) => {
    if (event.target.closest('a, button, [data-act], [data-s]')) {
      generation++;
      synth.cancel();
      lastText = '';
      schedule();
    }
  }, true);
  window.addEventListener('hashchange', () => {
    generation++;
    synth.cancel();
    lastText = '';
    schedule();
  });
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
      generation++;
      synth.cancel();
    }
  });

  if (synth.getVoices().length === 0) synth.addEventListener('voiceschanged', schedule, { once: true });
  schedule();
})();
