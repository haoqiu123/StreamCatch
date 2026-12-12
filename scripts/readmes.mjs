import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {languages} from '../extension/core/languages.js';

const download='https://github.com/haoqiu123/StreamCatch/releases/latest/download/StreamCatch-';
const paths={en:'README.en.md',zh_CN:'README.md'};
mkdirSync('docs/i18n',{recursive:true});
for(const id of Object.keys(languages)) paths[id] ??= 'docs/i18n/README.'+id.replace('_','-')+'.md';
for(const [id,file] of Object.entries(paths)) {
  const root=file.startsWith('docs/')?'../../':'';
  const messages=JSON.parse(readFileSync('extension/_locales/'+id+'/messages.json','utf8'));
  const t=key=>messages[key].message;
  const nav=Object.entries(languages).map(([key,name])=>key===id?'**'+name+'**':'['+name+']('+root+paths[key]+')').join(' · ');
  const zh=id==='zh_CN';
  const en=id==='en';
  const quick=zh?'首次运行会自动准备 Python、yt-dlp、FFmpeg 和 Node.js，无需 Homebrew 或管理员权限。安装包尚未签名，系统可能提示确认来源。':
    en?'Setup downloads and verifies Python, yt-dlp, FFmpeg and Node.js for your account. No Homebrew or administrator privileges required. These installers are unsigned. Your OS may ask you to verify the source.':'';
  const details=zh?'[安装、更新与卸载](docs/INSTALL.md) · [隐私与权限](docs/PRIVACY.md) · [开发与贡献](docs/DEVELOPMENT.md)':
    en?'[Install, update and uninstall](docs/INSTALL.en.md) · [Privacy](docs/PRIVACY.en.md) · [Development](docs/DEVELOPMENT.md)':
      '[Setup · English](../../docs/INSTALL.en.md) · [Privacy · English](../../docs/PRIVACY.en.md)';
  const title=zh?'标题会按视频或帖子匹配。YouTube 播放列表切换时会重新识别，X 引用帖与原帖分别处理。点铅笔图标可改名。':
    en?'Titles follow the current YouTube video and the individual post on X, including quoted posts. Use the pencil to rename a file.':'';
  const extension=zh?'仅下载扩展':en?'Extension only':'Chrome';
  const blocks=[
    '# StreamCatch',nav,t('intro'),
    '**[Windows 10/11 x64]('+download+'Windows-x64.exe) · [macOS 13+ (Apple silicon / Intel)]('+download+'macOS.zip)** · ['+extension+']('+download+'extension.zip)',
    '## '+t('install'),quick,
    '1. '+t('setup').replace('Install StreamCatch.command','\x60Install StreamCatch.command\x60')+'\n2. '+t('load').replace('chrome://extensions','\x60chrome://extensions\x60')+'\n3. '+t('play'),
    '## '+t('language'),t('switchLang'),
    zh || en ? '!['+(zh?'StreamCatch 1.5.0 弹窗，示例数据':'StreamCatch 1.5.0 popup with sample data')+'](docs/images/'+(zh?'popup':'popup.en')+'.png)':'',
    '## '+t('help'),title,'- '+t('local')+' · \x60Downloads/StreamCatch\x60 · MP4 (H.264 / AAC)\n- '+t('continues')+'\n- '+t('privacy')+'\n- '+t('retry')+'\n- '+t('drm'),
    details+' · [MIT]('+root+'LICENSE)',
  ];
  writeFileSync(file,blocks.filter(Boolean).join('\n\n')+'\n');
}
