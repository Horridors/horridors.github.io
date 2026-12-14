// Horridors 2 teaser on the title screen (v1.4.3).
// The video only plays when tapped. It pauses as soon as the title screen
// is hidden (a level starts) so it never plays over the game.
(function () {
  const v = document.getElementById('title-teaser-video');
  const title = document.getElementById('overlay-title');
  if (!v || !title) return;
  const stop = () => { try { if (!v.paused) v.pause(); } catch (e) {} };
  try {
    new MutationObserver(() => { if (title.classList.contains('hidden')) stop(); })
      .observe(title, { attributes: true, attributeFilter: ['class'] });
  } catch (e) {}
  document.addEventListener('visibilitychange', () => { if (document.hidden) stop(); });
  // Keys pressed while the video has focus belong to the video, not the game.
  v.addEventListener('keydown', (e) => { e.stopPropagation(); });
  window.HorridorsTeaser = { stop, video: v };
})();
