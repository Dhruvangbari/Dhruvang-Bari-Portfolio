(() => {
  'use strict';
  const dialog = document.getElementById('filmDialog');
  if (!dialog) return;
  const title = document.getElementById('filmDialogTitle');
  const player = document.getElementById('filmPlayer');
  const external = document.getElementById('filmExternal');
  const images = document.querySelectorAll('.film-thumb');
  function fallback(img) {
    if (img.dataset.fallbackApplied) return;
    img.dataset.fallbackApplied = 'true';
    img.src = img.dataset.fallback;
    img.closest('.film-media').classList.add('film-cover-fallback');
  }
  images.forEach(img => {
    img.addEventListener('error', () => fallback(img));
    if (img.complete && img.naturalWidth === 0) fallback(img);
  });
  let opener;
  document.querySelectorAll('[data-video-src]').forEach(link => {
    link.addEventListener('click', event => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || !dialog.showModal) return;
      if (!link.dataset.videoSrc) return;
      event.preventDefault();
      opener = link;
      title.textContent = link.dataset.videoTitle;
      external.href = link.href;
      if(link.dataset.videoSrc){const video=document.createElement('video');video.controls=true;video.playsInline=true;video.preload='metadata';video.src=link.dataset.videoSrc;video.style.cssText='width:100%;max-height:70vh;display:block;background:#000';player.replaceChildren(video);external.textContent='Open video';dialog.querySelector('.film-dialog-inner > p').textContent='Video uploaded to this portfolio. You can also open the original file.';dialog.showModal();document.documentElement.classList.add('film-open');return;}
    });
  });
  document.getElementById('closeFilm').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', event => { if (event.target === dialog) dialog.close(); });
  dialog.addEventListener('close', () => {
    player.replaceChildren();
    document.documentElement.classList.remove('film-open');
    opener?.focus({preventScroll: true});
  });
})();
