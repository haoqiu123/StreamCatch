import './page-media.js';
import './x-media.js';
const pages=globalThis.StreamCatchPage;
const x=globalThis.StreamCatchX;

export function videoName(item,tab,groupCount,label) {
  const media=x.asset(item.url);
  const page=pages.asset(item.url);
  const resource=pages.resource(item.url);
  if (media) return {title:item.title || [item.author || 'X',label,media.id].join(' · ')};
  const own=pages.cleanTitle(item.title);
  if (own) return {title:own};
  if (page) {
    // Do not use a tab title for embedded players or stale SPA documents.
    return {title:(page.provider==='youtube'?'YouTube':label)+' · '+page.id,automatic:true};
  }
  if (resource) return {title:'YouTube · '+resource.id.slice(0,14)};
  if (!x.isPage(tab?.url) && (groupCount===1 || item.kind==='page')) {
    const title=pages.cleanTitle(tab?.title);
    if (title) return {title};
  }
  let basename='';
  try { basename=decodeURIComponent(new URL(item.url).pathname.split('/').pop()).replace(/\.\w{2,5}$/,''); } catch {}
  const readable=/^[\p{L}\p{N} _.-]{2,90}$/u.test(basename) && !/^(?:index|master|manifest|playlist|video|\w{32,})$/i.test(basename);
  return {title:readable ? basename : label,automatic:item.kind==='page'};
}

// Only the canonical public watch URL goes to YouTube. Never send a tab's
// original query, playlist, referrer, session or other sites' media URLs.
export async function youtubeTitle(url,fetcher=fetch) {
  const page=pages.asset(url);
  if (page?.provider!=='youtube') return '';
  const endpoint=new URL('https://www.youtube.com/oembed');
  endpoint.searchParams.set('format','json');
  endpoint.searchParams.set('url',page.url);
  try {
    const response=await fetcher(endpoint.href,{credentials:'omit',referrerPolicy:'no-referrer',
      redirect:'error',signal:AbortSignal.timeout(3500)});
    if (!response.ok) return '';
    const data=await response.json();
    return pages.cleanTitle(data?.title);
  } catch { return ''; }
}
