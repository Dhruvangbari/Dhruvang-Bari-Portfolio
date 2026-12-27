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
  document.querySelectorAll('[data-video-id],[data-video-src]').forEach(link => {
    link.addEventListener('click', event => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || !dialog.showModal) return;
      const id = link.dataset.videoId;
      if (!link.dataset.videoSrc && !/^[\w-]{11}$/.test(id)) return;
      event.preventDefault();
      opener = link;
      title.textContent = link.dataset.videoTitle;
      external.href = link.href;
      player.classList.toggle('vertical-player', link.dataset.videoKind === 'shorts');
      if(link.dataset.videoSrc){const video=document.createElement('video');video.controls=true;video.playsInline=true;video.preload='metadata';video.src=link.dataset.videoSrc;video.style.cssText='width:100%;max-height:70vh;display:block;background:#000';player.replaceChildren(video);external.textContent='Open video';dialog.querySelector('.film-dialog-inner > p').textContent='Video uploaded to this portfolio. You can also open the original file.';dialog.showModal();document.documentElement.classList.add('film-open');return;}
      external.textContent='Open on YouTube';dialog.querySelector('.film-dialog-inner > p').textContent='Video hosted on YouTube. If the player is unavailable, open the original video directly.';
      const iframe = document.createElement('iframe');
      iframe.title = link.dataset.videoTitle;
      iframe.src = 'https://www.youtube-nocookie.com/embed/' + id + '?rel=0&playsinline=1';
      iframe.allow = 'accelerometer; encrypted-media; gyroscope; picture-in-picture; fullscreen';
      iframe.allowFullscreen = true;
      iframe.referrerPolicy = 'strict-origin-when-cross-origin';
      player.replaceChildren(iframe);
      dialog.showModal();
      document.documentElement.classList.add('film-open');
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
