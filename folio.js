
    (function () {
      const url = new URL(location.href);
      if (url.searchParams.get('utm_source') === 'chatgpt.com') {
        url.searchParams.delete('utm_source');
        history.replaceState(history.state, '', url.pathname + url.search + url.hash);
      }
    }());
  
const viewer = document.querySelector('#viewer');
if (viewer?.showModal) {
  const image = viewer.querySelector('img');
  const pane = viewer.querySelector('.pane');
  const zoom = viewer.querySelector('#zoom');
  function setZoom(on) {
    pane.classList.toggle('full', on);
    zoom.textContent = on ? 'Fit' : 'Zoom in';
    pane.scrollTo(0, 0);
    if (on) pane.focus({preventScroll:true});
  }
  zoom.onclick = () => setZoom(!pane.classList.contains('full'));
  viewer.querySelector('#dismiss').onclick = () => viewer.close();
  viewer.onclick = e => { if (e.target === viewer) viewer.close(); };
  for (const shot of document.querySelectorAll('.plate img')) {
    const button = document.createElement('button');
    const title = shot.closest('article').querySelector('h3').textContent;
    button.type = 'button';
    button.className = 'expand';
    button.setAttribute('aria-label', 'Enlarge ' + title);
    button.setAttribute('aria-haspopup', 'dialog');
    const icon = '<svg xmlns="http://www.w3.org/2000/svg" width="19" height="19" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M3 8V3h5m4 0h5v5m0 4v5h-5m-4 0H3v-5"/></svg>';
    const svg = new DOMParser().parseFromString(icon, 'image/svg+xml');
    button.append(document.importNode(svg.documentElement, true));
    button.onclick = () => {
      image.src = shot.src;
      image.alt = shot.alt;
      viewer.querySelector('strong').textContent = title;
      viewer.showModal();
      setZoom(false);
    };
    shot.closest('.plate').append(button);
  }
}
