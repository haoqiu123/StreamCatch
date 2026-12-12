// Shared by the classic content script and the extension's ES modules. Keep
// identities based on CDN media IDs, never the page title or request order.
(() => {
  const url = value => {
    try {
      const u = new URL(value);
      return /^https?:$/.test(u.protocol) && !u.username && !u.password ? u : null;
    } catch { return null; }
  };
  function asset(value) {
    const u = url(value);
    if (u?.hostname !== 'video.twimg.com') return null;
    const match = u.pathname.match(/^\/(ext_tw_video|amplify_video)\/(\d+)\/(.*)$/);
    const gif = u.pathname.match(/^\/tweet_video\/([\w-]+)\.mp4$/i);
    if (gif) return {key:`x:tweet_video:${gif[1]}`, id:gif[1], master:false, audio:false, segment:false};
    if (!match) return null;
    const tail = match[3];
    const playlist = /\.m3u8?$/i.test(tail);
    return {
      key:`x:${match[1]}:${match[2]}`, id:match[2],
      // X's /pl/<name>.m3u8 is the master; /pl/<codec>/... are
      // individual renditions. Do not select an audio-only leaf.
      master:playlist && /^(?:pu\/)?pl\/[^/]+\.m3u8?$/i.test(tail),
      audio:/(?:^|\/)(?:mp4a|aac)(?:\/|\.)/i.test(tail),
      segment:/(?:^|\/)\d+\.(?:m4s|ts)$/i.test(tail) || /\.(?:m4s|ts)$/i.test(tail)
        || /(?:^|\/)(?:seg|segment|chunk|init)[-_\d.]/i.test(tail),
    };
  }
  function posterAsset(value) {
    const u = url(value);
    if (u?.hostname !== 'pbs.twimg.com') return null;
    const match = u.pathname.match(/^\/(ext_tw_video|amplify_video)_thumb\/(\d+)\//);
    if (match) return {key:`x:${match[1]}:${match[2]}`,id:match[2]};
    const gif = u.pathname.match(/^\/tweet_video_thumb\/([\w-]+)\.[a-z0-9]+$/i);
    return gif ? {key:`x:tweet_video:${gif[1]}`,id:gif[1]} : null;
  }
  function isPage(value) {
    const u = url(value);
    return Boolean(u && /^(?:(?:www|mobile)\.)?(?:x\.com|twitter\.com)$/.test(u.hostname));
  }
  function postUrl(value) {
    const u = url(value);
    if (!u || !isPage(value)) return null;
    const match = u.pathname.match(/^\/([\w]{1,50})\/status\/(\d+)(?:\/|$)/);
    return match ? `https://x.com/${match[1]}/status/${match[2]}` : null;
  }
  // Quoted posts are often links nested inside an article, not articles
  // themselves. Never read their enclosing author's text or status link.
  function context(media) {
    const article = media.closest('article');
    if (!article) return null;
    const boundary = 'article, [data-testid="quoteTweet"], [data-testid="quotedTweet"]';
    function scopeOf(node) {
      for (let scope=node; scope && scope!==article; scope=scope.parentElement) {
        if (scope.matches(boundary) || (scope.matches('[role="link"]') &&
          scope.querySelector('[data-testid="User-Name"], [data-testid="tweetText"]'))) return scope;
      }
      return article;
    }
    const scope=scopeOf(media);
    const own=selector => [...scope.querySelectorAll(selector)].filter(node => scopeOf(node)===scope);
    const clean=(value, limit) => String(value || '').replace(/\s+/g,' ').trim().slice(0,limit);
    const author=clean(own('[data-testid="User-Name"]')[0]?.textContent?.split('·')[0],120).replace(/([^\s])@/,'$1 @');
    const title=clean(own('[data-testid="tweetText"]')[0]?.textContent?.replace(/https?:\/\/t\.co\/\S+/g,''),250);
    const links=own('a[href*="/status/"]').filter(link=>postUrl(link.href));
    const link=links.find(a=>a.querySelector('time')) || links.find(a=>/\/video\/\d+/.test(a.pathname));
    return {title,author,postUrl:postUrl(link?.href || scope.href)};
  }
  globalThis.StreamCatchX = Object.freeze({asset,posterAsset,isPage,postUrl,context});
})();
