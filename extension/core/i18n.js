import {languages} from './languages.js';

export function localeFor(value='') {
  const code=value.toLowerCase().replaceAll('_','-');
  if (/^zh(?:-|$)/.test(code)) return /-(hant|hk|tw|mo)(-|$)/.test(code) ? 'zh_TW' : 'zh_CN';
  if (/^pt(?:-|$)/.test(code)) return 'pt_BR';
  const base=code.split('-')[0];
  return Object.hasOwn(languages,base) ? base : 'en';
}

let messages={}, revision=0;
export const t=key => messages[key]?.message || chrome.i18n.getMessage(key) || key;

export function issueText(error) {
  const text=String(error?.message || error || '');
  const http=text.match(/HTTP(?: Error)?\s*(\d{3})/i);
  if (/DRM/i.test(text) && !/403/.test(text)) return t('drm');
  if (/Cookie|登录|权限|403|401/i.test(text)) return [http && 'HTTP '+http[1],t('denied')].filter(Boolean).join(' · ');
  if (/队列已满/.test(text)) return t('full');
  if (/重启/.test(text)) return t('restart');
  if (/助手|native host|native messaging/i.test(text)) return t('missing')+' · '+t('reconnect');
  return [http ? 'HTTP '+http[1] : t('failed'),t('retry')].join(' · ');
}

export function progressText(value) {
  const text=String(value || '');
  const percent=text.match(/\d+(?:\.\d+)?%/)?.[0];
  if (/转换/.test(text)) return [t('convert'),percent].filter(Boolean).join(' · ');
  if (/检查/.test(text)) return t('checking');
  return percent ? t('downloading')+' · '+text : t('downloading')+'…';
}

export async function initLanguage(onChange=()=>{}) {
  const select=document.getElementById('language');
  const browserLocale=()=>localeFor(chrome.i18n.getUILanguage());
  async function apply(preference) {
    const current=++revision;
    const chosen=Object.hasOwn(languages,preference) ? preference : 'auto';
    const locale=chosen==='auto' ? browserLocale() : chosen;
    const response=await fetch(chrome.runtime.getURL('_locales/'+locale+'/messages.json'));
    const next=await response.json();
    if(current!==revision) return;
    messages=next;
    const root=document.documentElement;
    root.lang=locale.replace('_','-');
    root.dir=locale==='ar' ? 'rtl' : 'ltr';
    for(const node of document.querySelectorAll('[data-msg]')) node.textContent=t(node.dataset.msg);
    for(const node of document.querySelectorAll('[data-label]')) {
      node.title=t(node.dataset.label);
      node.setAttribute('aria-label',node.title);
    }
    select.replaceChildren(new Option(t('auto')+' · '+languages[browserLocale()],'auto'));
    for(const [key,name] of Object.entries(languages)) {
      const option=new Option(name,key);
      option.lang=key.replace('_','-'); option.dir='auto'; select.add(option);
    }
    select.value=chosen;
    document.getElementById('locale-name').textContent=languages[locale];
    document.body.hidden=false;
  }
  await apply((await chrome.storage.local.get('language')).language);
  select.addEventListener('change',()=>chrome.storage.local.set({language:select.value}));
  chrome.storage.onChanged.addListener((changes,area)=>{
    if(area==='local' && changes.language) apply(changes.language.newValue).then(onChange);
  });
}
