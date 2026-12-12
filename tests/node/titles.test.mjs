import test from 'node:test';
import assert from 'node:assert/strict';
import {videoName,youtubeTitle} from '../../extension/core/titles.js';
const p=globalThis.StreamCatchPage;
const watch='https://www.youtube.com/watch?v=ABCDEFGHIJK';
const doc=(title,og='YouTube',url=watch)=>({title,querySelector(selector){
  if(selector==='meta[property="og:title"]')return {content:og};
  if(selector==='meta[property="og:url"]')return {content:url};
  if(selector==='h1') return {textContent:'YouTube'};
}});

test('YouTube ignores the site name and notification count, and preserves the actual song',()=>{
  const title='示例乐团 Example Band - 新的一天 [Official MV]';
  assert.equal(p.watchTitle(p.asset(watch),doc('(12) '+title+' - YouTube')),title);
  assert.equal(p.watchTitle(p.asset(watch),doc('YouTube')),'');
  assert.equal(p.watchTitle(p.asset(watch),doc('YouTube','Title by ID')),'Title by ID');
  assert.equal(p.watchTitle(p.asset(watch),doc('Previous','Previous',watch.replace('ABCDEFGHIJK','12345678901'))),'');
  assert.equal(p.watchTitle(p.asset(watch),doc('Previous','Previous'),'Previous'),'');
});

test('YouTube fallback sends only the canonical URL and omits credentials',async()=>{
  let calls=0;
  const fake=async(url,options)=>{
    calls++; assert.equal(new URL(url).searchParams.get('url'),watch);
    assert.equal(options.credentials,'omit');assert.equal(options.referrerPolicy,'no-referrer');
    return {ok:true,json:async()=>({title:'A title'})};
  };
  assert.equal(await youtubeTitle(watch+'&list=private&t=42',fake),'A title');
  assert.equal(await youtubeTitle('https://x.com/home',fake),'');
  assert.equal(calls,1);
});

test('media, posts and embeds are never named after an unrelated tab',()=>{
  const tab={title:'Other post',url:'https://x.com/home'};
  const file={url:'https://video.twimg.com/amplify_video/876/pl/main.m3u8'};
  assert.equal(videoName({...file,title:'My post'},tab,2,'Video').title,'My post');
  assert.equal(videoName({...file,author:'@creator'},tab,2,'Video').title,'@creator · Video · 876');
  assert.equal(videoName({url:watch,title:'YouTube'},tab,1,'Video').automatic,true);
  assert.equal(videoName({url:'https://example.org/My%20clip.mp4'},tab,2,'Video').title,'My clip');
  assert.equal(videoName({url:'https://example.org/clip.mp4',title:'Episode 2'},tab,2,'Video').title,'Episode 2');
});

test('quoted X posts do not inherit outer captions or status links',()=>{
  const x=globalThis.StreamCatchX;
  const article={};
  const quote={matches:sel=>sel.includes('quoteTweet'),querySelectorAll:sel=>sel.includes('tweetText')?[caption]:[]};
  const caption={matches:()=>false,parentElement:quote,textContent:'Quoted caption https://t.co/123'};
  const result=x.context({closest:()=>article,matches:()=>false,parentElement:quote});
  assert.deepEqual(result,{title:'Quoted caption',author:'',postUrl:null});
});
