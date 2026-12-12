(() => {
  if (globalThis.__streamCatchInstalled) return;
  globalThis.__streamCatchInstalled = true;
  const sent = new Map();
  const mediaPattern = /\.(?:mp4|m4v|webm|mov|mkv|ogv|avi|m3u8?|mpd)(?:[?#]|$)/i;
  const xMedia = globalThis.StreamCatchX;
  const pageMedia=globalThis.StreamCatchPage;
  let timer, lastMetadata = '{}', lastContexts = '[]', lastPage = location.href, resourceStart = 0;
  let currentTitle='', staleTitle='';
  function syncPage() {
    if (lastPage === location.href) return;
    if (pageMedia.asset(lastPage)?.key !== pageMedia.asset(location.href)?.key) {
      staleTitle=currentTitle || staleTitle; currentTitle='';
    }
    lastPage = location.href; resourceStart = performance.now();
    sent.clear(); lastMetadata = '{}'; lastContexts = '[]';
  }
  function posterUrl(value) {
    try {
      if (!value) return undefined;
      const url = new URL(value, document.baseURI);
      return /^https?:$/.test(url.protocol) && !url.username && !url.password ? url.href : undefined;
    } catch { return undefined; }
  }
  function videoMetadata(video) {
    const poster = posterUrl(video.poster);
    const duration = Number.isFinite(video.duration) && video.duration > 0 ? video.duration : undefined;
    return {...(poster ? {poster} : {}), ...(duration ? {duration} : {})};
  }
  function mainVideoMetadata(videos) {
    const candidates = videos.map(video => {
      const metadata = videoMetadata(video);
      const rect = video.getBoundingClientRect();
      const style = getComputedStyle(video);
      const area = style.display !== 'none' && style.visibility !== 'hidden' && Number(style.opacity) !== 0
        ? Math.max(0, rect.width) * Math.max(0, rect.height) : 0;
      return {metadata, area, playing: !video.paused && !video.ended};
    }).filter(candidate => candidate.metadata.poster || candidate.metadata.duration);
    candidates.sort((a, b) => Number(b.area > 0) - Number(a.area > 0)
      || Number(b.playing) - Number(a.playing) || b.area - a.area
      || Number(Boolean(b.metadata.duration)) - Number(Boolean(a.metadata.duration)));
    return candidates[0]?.metadata || {};
  }
  function xContexts(videos) {
    if (!xMedia?.isPage(location.href)) return [];
    const contexts = new Map();
    // Some unplayed/quoted posts have an image before they mount a video.
    const elements = [...document.querySelectorAll('article img'), ...videos];
    for (const media of elements) {
      const poster = posterUrl(media.tagName === 'VIDEO' ? media.poster : media.currentSrc || media.src);
      const source = media.tagName==='VIDEO' ? [media.currentSrc,media.src,...Array.from(media.querySelectorAll('source'),s=>s.src)]
        .find(value=>xMedia.asset(value)) || '' : '';
      const direct=xMedia.asset(source);
      const thumb=xMedia.posterAsset(poster);
      const asset=direct || thumb;
      const context=asset && xMedia.context(media);
      if (!context) continue;
      const {title,author,postUrl}=context;
      const rect = media.getBoundingClientRect();
      const style = getComputedStyle(media);
      const inViewport = rect.width > 0 && rect.height > 0 && rect.bottom > 0 && rect.right > 0
        && rect.top < innerHeight && rect.left < innerWidth && style.display !== 'none' && style.visibility !== 'hidden';
      const previous = contexts.get(asset.key) || {};
      if (previous.title && !title && previous.postUrl!==postUrl) continue;
      contexts.set(asset.key,{title,author,postUrl,source:direct ? source : undefined,
        poster:thumb?.key===asset.key ? poster : undefined,
        duration:media.tagName==='VIDEO' ? videoMetadata(media).duration : undefined,
        inViewport:inViewport || Boolean(previous.inViewport)});
    }
    return [...contexts.values()].slice(0,100);
  }
  function emit(items = [], drm = false, metadata, contexts) {
    const fresh = [];
    for (const item of items) {
      if (!/^https?:\/\//i.test(item.url)) continue;
      const previous = sent.get(item.url);
      const details = {...previous};
      // Network observations must not erase metadata obtained from the player.
      for (const key of ['height', 'poster', 'duration', 'title', 'author', 'postUrl']) if (item[key]) details[key] = item[key];
      if (previous && JSON.stringify(previous) === JSON.stringify(details)) continue;
      sent.set(item.url, details);
      if (sent.size > 500) sent.delete(sent.keys().next().value);
      fresh.push({...item, ...details});
    }
    const metadataChanged = metadata !== undefined && JSON.stringify(metadata) !== lastMetadata;
    if (metadataChanged) lastMetadata = JSON.stringify(metadata);
    const contextsChanged = contexts !== undefined && JSON.stringify(contexts) !== lastContexts;
    if (contextsChanged) lastContexts = JSON.stringify(contexts);
    if (!fresh.length && !drm && !metadataChanged && !contextsChanged) return;
    chrome.runtime.sendMessage({type: 'FOUND', items: fresh.slice(0, 100), title: pageMedia.cleanTitle(document.title), drm,
      documentUrl:location.href,...(metadata !== undefined ? {metadata} : {}),
      ...(contexts !== undefined ? {mediaContexts:contexts} : {})}).catch(() => {});
  }
  function scan() {
    syncPage();
    const items = [], videos = [], roots = [document], playerSources = new Set();
    const isX = xMedia.isPage(location.href);
    for (let i = 0; i < roots.length; i++) {
      const root = roots[i];
      for (const video of root.querySelectorAll('video')) {
        videos.push(video);
        const title=isX ? '' : pageMedia.mediaTitle(video);
        for (const source of [{url:video.currentSrc},{url:video.src},...Array.from(video.querySelectorAll('source'), s => ({url:s.src,mime:s.type}))]) {
          if (!source.url) continue;
          if (title) playerSources.add(source.url);
          items.push({...source, fromVideo:true, height:video.videoHeight, source:'player', ...videoMetadata(video), title});
        }
      }
      for (const frame of root.querySelectorAll('iframe[src]')) {
        try {
          const url=new URL(frame.src,document.baseURI);
          const match=url.pathname.match(/^\/(media_attachments|media_objects)_iframe\/([\w-]+)$/);
          if (url.hostname.endsWith('.instructure.com') && match) items.push({url:`${url.origin}/${match[1]}/${match[2]}/info`,source:'Canvas 播放器'});
        } catch {}
      }
      for (const source of root.querySelectorAll('a[href],meta[property="og:video"],meta[property="og:video:url"],meta[property="og:video:secure_url"]')) {
        const url = source.href || source.content;
        if (!url || !mediaPattern.test(url) || playerSources.has(url)) continue;
        const title=isX ? '' : pageMedia.cleanTitle(source.title || source.textContent);
        items.push({url, source:'link', title});
      }
      for (const el of root.querySelectorAll('*')) if (el.shadowRoot) roots.push(el.shadowRoot);
    }
    // A blob player can have no downloadable DOM URL. Send its metadata independently
    // so the popup can attach it when network requests resolve to one grouped video.
    // Players may keep hidden preload/alternate video elements alongside the main one.
    // Feed pages contain independent posts. Never spread one player's poster
    // or the profile's Open Graph image across unrelated X videos.
    const metadata = isX ? {} : mainVideoMetadata(videos);
    if (!isX && !metadata.poster) {
      const poster = posterUrl(document.querySelector('meta[property="og:image"],meta[name="twitter:image"]')?.content);
      if (poster) metadata.poster = poster;
    }
    const page=pageMedia?.asset(location.href);
    if(page) {
      const declared=pageMedia.asset(document.querySelector('meta[property="og:url"]')?.content || document.querySelector('link[rel="canonical"]')?.href);
      const exact=declared?.key===page.key;
      if(declared && declared.id!==page.id)for(const key of Object.keys(metadata))delete metadata[key];
      const title=pageMedia.watchTitle(page, document, staleTitle);
      if (title) currentTitle=title;
      const poster=page.provider==='youtube'?`https://i.ytimg.com/vi/${page.id}/hqdefault.jpg`:
        exact?posterUrl(document.querySelector('meta[property="og:image"]')?.content):metadata.poster;
      items.unshift({url:page.url,kind:'page',source:'视频网页',title:String(title).trim().slice(0,250),...metadata,...(poster?{poster}:{})});
    }
    emit(items, false, metadata, isX ? xContexts(videos) : undefined);
  }
  function resources() {
    syncPage();
    emit(performance.getEntriesByType('resource').filter(r => r.startTime >= resourceStart && mediaPattern.test(r.name)).map(r => ({url:r.name, source:'已加载资源'})));
  }
  function schedule() {
    // Throttle rather than debounce: busy feeds can mutate continuously.
    if (timer) return;
    timer = setTimeout(() => { timer = null; scan(); resources(); }, 450);
  }
  // Time counters and progress labels can change several times per second.
  new MutationObserver(records=>{
    if (records.some(record=>record.type!=='characterData' ||
      record.target.parentElement?.closest('title,h1,h2,h3,figcaption,[data-testid="tweetText"],[data-testid="User-Name"]'))) schedule();
  }).observe(document, {subtree:true, childList:true, characterData:true, attributes:true, attributeFilter:['src', 'poster', 'content','title','video-id','is-active']});
  for (const event of ['loadedmetadata', 'durationchange', 'play']) document.addEventListener(event, schedule, true);
  for (const event of ['yt-navigate-finish','yt-page-data-updated','yt-player-updated']) document.addEventListener(event,schedule,true);
  document.addEventListener('scroll', schedule, {passive:true,capture:true});
  document.addEventListener('encrypted', () => emit([], true), true);
  try { new PerformanceObserver(list => {
    syncPage();
    emit(list.getEntries().filter(r => r.startTime >= resourceStart && mediaPattern.test(r.name)).map(r => ({url:r.name, source:'网络资源'})));
  }).observe({type:'resource', buffered:true}); } catch {}
  chrome.runtime.onMessage.addListener(message => {
    if (message?.type === 'SCAN') {
      sent.clear(); lastMetadata = '{}'; lastContexts = '[]';
      scan(); resources();
    }
  });
  schedule();
})();
