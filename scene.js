'use strict';
{
  const page = document.body;
  const strike = document.querySelector('#strike');
  const link = document.querySelector('#download');
  const status = document.querySelector('#status');
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const captions = ['В снежном шаре подарок. Постучите три раза.', 'На стекле появилась трещина.', 'Трещины стали глубже. Еще один удар.', 'Стекло рассыпается.'];
  let hits = 0, lastKnock = -Infinity, lastContact = -Infinity, freshLinkPress = false, finishTimer;
  // The card carries an unlisted asset ID in the fragment (never in a Pages request).
  // Without a card link the online globe is a demo, not a broken download.
  const cardID = /^#([a-f0-9]{32})$/.exec(location.hash)?.[1];
  const pagesOwner = /^([a-z0-9-]+)\.github\.io$/.exec(location.hostname)?.[1];
  const local = location.protocol === 'file:';
  const hasGift = local || Boolean(cardID && pagesOwner && location.protocol === 'https:');
  if (!local && hasGift) link.href = `https://gist.githubusercontent.com/${pagesOwner}/${cardID}/raw/agent-core-harness.zip`;
  if (!hasGift) link.removeAttribute('href');
  function reveal() {
    if (page.dataset.state !== 'shattering') return;
    clearTimeout(finishTimer);
    page.dataset.state = 'open';
    strike.hidden = true;
    link.hidden = !hasGift;
    lastContact = performance.now();
    status.textContent = hasGift ? 'Подарок открыт. Нажмите на коробку, чтобы скачать его.' : 'Коробка открыта. Для скачивания откройте ссылку с карточки.';
    if (hasGift) link.focus({preventScroll:true});
  }
  strike.addEventListener('click', event => {
    if (page.dataset.state !== 'ready') return;
    const now = performance.now(), gap = now - lastKnock;
    if (event.detail && gap < 300) return;
    lastKnock = now;
    page.dataset.step = String(++hits);
    status.textContent = captions[hits];
    if (hits < 3) return;
    page.dataset.state = 'shattering';
    strike.disabled = true;
    if (motion.matches) reveal();
    else finishTimer = setTimeout(reveal, 960);
  });
  motion.addEventListener('change', () => { if (motion.matches) reveal(); });
  // Require a new press ON the parcel after a quiet interval. Taps during the
  // break or after instant (reduced-motion) reveal must not carry into the link.
  document.addEventListener('pointerdown', e => {
    const now = performance.now();
    freshLinkPress = link.contains(e.target) && link.contains(document.elementFromPoint(e.clientX,e.clientY)) && now - lastContact >= 500;
    lastContact = now;
  }, true);
  link.addEventListener('click', e => {
    if (e.detail && !freshLinkPress) e.preventDefault();
    freshLinkPress = false;
  });
  document.addEventListener('keydown', e => {
    if (e.repeat && (e.key === 'Enter' || e.key === ' ') && (e.target === strike || e.target === link)) e.preventDefault();
  });
  status.textContent = captions[0];
  strike.hidden = false;
}
