import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
import {languages} from '../../extension/core/languages.js';
import {localeFor} from '../../extension/core/i18n.js';

test('browser language selection supports regional variants and explicit Chinese scripts',()=>{
  for (const [locale,key] of Object.entries({'zh-Hant-HK':'zh_TW','zh_TW':'zh_TW','zh-SG':'zh_CN','zh-Hans':'zh_CN',
    'pt-PT':'pt_BR','fr-CA':'fr','ar-EG':'ar','id-ID':'id','ja-JP':'ja','sv':'sv','xx':'en'}))
    assert.equal(localeFor(locale),key);
});

test('all 20 locales cover static and dynamic strings on all three extension pages',()=>{
  const folder=new URL('../../extension/',import.meta.url);
  const read=path=>readFileSync(new URL(path,folder),'utf8');
  assert.equal(Object.keys(languages).length,20);
  assert.deepEqual(readdirSync(new URL('_locales/',folder)).filter(s=>!s.startsWith('.')).sort(),Object.keys(languages).sort());
  const keys=Object.keys(JSON.parse(read('_locales/en/messages.json'))).sort();
  for(const id of Object.keys(languages)){
    const catalog=JSON.parse(read('_locales/'+id+'/messages.json'));
    assert.deepEqual(Object.keys(catalog).sort(),keys,id);
    for(const [key,{message}] of Object.entries(catalog)) assert.ok(message?.trim(),id+' '+key);
    assert.ok(catalog.intro.message.length<=132);
  }
  for (const file of ['popup','help','download']) {
    const html=read(file+'.html');
    assert.match(html,/id="language"/);
    for(const [,key] of html.matchAll(/data-(?:msg|label)="(\w+)"/g)) assert.ok(keys.includes(key),key);
    for(const [,key] of read(file+'.js').matchAll(/\bt\('(\w+)'\)/g)) assert.ok(keys.includes(key),key);
  }
});
