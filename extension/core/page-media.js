// Shared with the content script. Stable identities come from an explicit
// watch-page URL, never from a page title or a guessed CDN filename.
(() => {
  const url=value=>{try{const u=new URL(value);return /^https?:$/.test(u.protocol)&&!u.username&&!u.password?u:null;}catch{return null;}};
  function asset(value) {
    const u=url(value);if(!u)return null;
    let id,provider,canonical,part='';
    if(/^(?:(?:www|m|music)\.)?youtube\.com$/.test(u.hostname)||u.hostname==='youtu.be') {
      id=u.hostname==='youtu.be'?u.pathname.slice(1).split('/')[0]:u.pathname==='/watch'?u.searchParams.get('v'):u.pathname.match(/^\/(?:shorts|embed|live)\/([^/]+)/)?.[1];
      if(!/^[\w-]{11}$/.test(id||''))return null;
      provider='youtube';canonical=`https://www.youtube.com/watch?v=${id}`;
    } else if(/^(?:(?:www|m)\.)?bilibili\.com$/.test(u.hostname)) {
      id=u.pathname.match(/^\/(?:[a-z]{2}(?:-[A-Za-z]{2})?\/)?video\/(BV[A-Za-z0-9]{10}|av\d+)(?:\/|$)/)?.[1];
      if(!id)return null;
      const p=u.searchParams.get('p');part=/^[1-9]\d{0,3}$/.test(p||'')&&p!=='1'?p:'';
      provider='bilibili';canonical=`https://www.bilibili.com/video/${id}/`+(part?`?p=${part}`:'');
    } else if(/^(?:(?:www|m|[a-z]{2})\.)?pornhub\.com$/.test(u.hostname)&&u.pathname==='/view_video.php') {
      id=u.searchParams.get('viewkey');if(!/^[\w-]{3,100}$/.test(id||''))return null;
      provider='pornhub';canonical=`https://www.pornhub.com/view_video.php?viewkey=${encodeURIComponent(id)}`;
    } else return null;
    return {provider,id,url:canonical,key:`page:${provider}:${id}${part?':p'+part:''}`};
  }
  function ownsResource(page,value) {
    const u=url(value);if(!u||!page)return false;
    const host=u.hostname;
    return page.provider==='youtube'?host.endsWith('.googlevideo.com'):
      page.provider==='bilibili'?host.endsWith('.bilivideo.com')||host.endsWith('.bilivideo.cn')||host=== 'www.bilibili.com':
      page.provider==='pornhub'?host.endsWith('.phncdn.com')||host==='www.pornhub.com':false;
  }
  function resource(value) {
    const u=url(value);if(!u||!u.hostname.endsWith('.googlevideo.com'))return null;
    const id=u.searchParams.get('id')||u.pathname.match(/\/id\/([^/]+)/)?.[1];
    if(!/^[\w.-]{4,160}$/.test(id||''))return null;
    return {key:`youtube-cdn:${id}`,id,master:/\/hls_variant\//.test(u.pathname)};
  }
  function cleanTitle(value) {
    const title=String(value || '').replace(/\s+/g,' ').trim()
      .replace(/^\(\d+\)\s*/,'').replace(/\s+[-–—|｜]\s+(?:YouTube(?: Music)?|Bilibili|哔哩哔哩(?:_bilibili)?)$/i,'').trim();
    return /^(?:YouTube(?: Music| Shorts)?|X|Twitter|Home\s*\/\s*X|Bilibili|哔哩哔哩|video(?: player)?|download|play|下载|播放|视频|网页视频|loading[.…]*|https?:\/\/.*)$/i.test(title)
      ? '' : title.slice(0,250);
  }
  function watchTitle(page, doc, stale='') {
    const declared = asset(doc.querySelector('meta[property="og:url"]')?.content)
      || asset(doc.querySelector('link[rel="canonical"]')?.href);
    const read = selector => doc.querySelector(selector)?.textContent;
    const meta = selector => doc.querySelector(selector)?.content;
    // A SPA may keep the previous heading, OG tags and inactive reels mounted.
    const candidates = [];
    if (page.provider==='youtube') {
      const root = doc.querySelector('ytd-watch-flexy:not([hidden])[video-id]');
      const reel = doc.querySelector('ytd-reel-video-renderer[is-active]');
      if (root?.getAttribute('video-id')===page.id)
        candidates.push(root.querySelector('#title h1, h1.ytd-watch-metadata, h1.title')?.textContent);
      if (reel && (!reel.getAttribute('video-id') || reel.getAttribute('video-id')===page.id))
        candidates.push(reel.querySelector('h2, [id="video-title"]')?.textContent);
      if (!root || root.getAttribute('video-id')===page.id)
        candidates.push(read('ytd-watch-metadata h1, #above-the-fold #title h1, #watch-headline-title, h1.title, ytm-slim-video-metadata-renderer h2, ytmusic-player-bar .title'));
    } else candidates.push(read('h1.video-title, h1.title, h1'));
    const previous=cleanTitle(stale);
    const pick = () => candidates.map(cleanTitle).find(value => value && value!==previous);
    if (declared && declared.key!==page.key) return pick() || '';
    candidates.push(meta('meta[property="og:title"]'),meta('meta[name="title"]'),meta('meta[name="twitter:title"]'),doc.title);
    return pick() || '';
  }
  function mediaTitle(video) {
    const container = video.closest('figure,article,[itemtype$="VideoObject"]');
    return [video.title,video.getAttribute('aria-label'),container?.querySelector('figcaption, [itemprop="name"], h2, h3')?.textContent]
      .map(cleanTitle).find(Boolean) || '';
  }
  globalThis.StreamCatchPage=Object.freeze({asset,ownsResource,resource,cleanTitle,watchTitle,mediaTitle});
})();
