import {initLanguage,t} from './core/i18n.js';
const update=()=>{ document.title='StreamCatch · '+t('help'); };
await initLanguage(update);
update();
document.getElementById('version').textContent=chrome.runtime.getManifest().version;
