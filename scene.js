'use strict';
{
  const page = document.body;
  const strike = document.querySelector('#strike');
  const link = document.querySelector('#download');
  const greeting = document.querySelector('.greeting');
  const status = document.querySelector('#status');
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const captions = ['В снежном шаре подарок. Постучите три раза.', 'На стекле появилась трещина.', 'Трещины стали глубже. Еще один удар.', 'Стекло рассыпается.'];
  let hits = 0;
  let lastKnock = -Infinity;
  let lastContact = -Infinity;
  let freshLinkPress = false;
  let finishTimer;

  // A checkout contains no archive. Only explicitly paired local copies use one.
  function giftURL() {
    if (location.protocol === 'file:' && location.hash === '#local') {
      return './agent-core-harness.zip';
    }
    const card = /^#([a-f0-9]{32})$/.exec(location.hash);
    const owner = /^([a-z0-9-]+)\.github\.io$/.exec(location.hostname);
    if (!card || !owner || location.protocol !== 'https:' || location.port) return null;
    return `https://gist.githubusercontent.com/${owner[1]}/${card[1]}/raw/agent-core-harness.zip`;
  }

  function showParcel() {
    if (page.dataset.state !== 'open') return;
    const url = giftURL();
    freshLinkPress = false;
    lastContact = performance.now();
    link.hidden = !url;
    if (url) {
      link.setAttribute('href', url);
      page.dataset.gift = '';
      status.textContent = 'Подарок открыт. Нажмите на коробку, чтобы скачать его.';
      link.focus({preventScroll: true});
    } else {
      link.removeAttribute('href');
      delete page.dataset.gift;
      status.textContent = 'Коробка открыта. Для скачивания откройте ссылку с карточки.';
      greeting.focus({preventScroll: true});
    }
  }

  function reveal() {
    if (page.dataset.state !== 'shattering') return;
    clearTimeout(finishTimer);
    page.dataset.state = 'open';
    strike.hidden = true;
    showParcel();
  }

  strike.addEventListener('click', event => {
    if (page.dataset.state !== 'ready') return;
    const now = performance.now();
    if (event.detail && now - lastKnock < 300) return;
    lastKnock = now;
    page.dataset.step = String(++hits);
    status.textContent = captions[hits];
    if (hits < 3) return;
    page.dataset.state = 'shattering';
    strike.disabled = true;
    if (motion.matches) reveal();
    else finishTimer = setTimeout(reveal, 960);
  });

  window.addEventListener('hashchange', showParcel);
  const motionChanged = () => { if (motion.matches) reveal(); };
  if (motion.addEventListener) motion.addEventListener('change', motionChanged);
  else motion.addListener(motionChanged);

  // The press that breaks the glass must not also download the file.
  document.addEventListener('pointerdown', event => {
    const now = performance.now();
    freshLinkPress = !link.hidden && event.isPrimary && event.button === 0 &&
      now - lastContact >= 500 && link.contains(event.target) &&
      link.contains(document.elementFromPoint(event.clientX, event.clientY));
    lastContact = now;
  }, true);
  document.addEventListener('pointercancel', () => { freshLinkPress = false; }, true);
  link.addEventListener('click', event => {
    const url = giftURL();
    if (link.hidden || !url || link.getAttribute('href') !== url ||
        (event.detail && !freshLinkPress)) event.preventDefault();
    freshLinkPress = false;
  });
  document.addEventListener('keydown', event => {
    if (event.repeat && (event.key === 'Enter' || event.key === ' ') &&
        (event.target === strike || event.target === link)) event.preventDefault();
  });
  status.textContent = captions[0];
  strike.hidden = false;
}
