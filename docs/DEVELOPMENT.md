# 开发与贡献 / Development

[简体中文首页](../README.md) · [English overview](../README.en.md)

扩展源码位于 `extension/`，可直接加载，无需编译。Windows 和 macOS 共用的助手源码位于 `native/`。

The extension lives in `extension/` and can be loaded without a build step. The shared Windows and macOS helper lives in `native/`.

## 检查 / Checks

Node.js 22+:

```sh
npm test
npm run check
```

Python:

```sh
python3 -m pip install 'yt-dlp[default]>=2026.10.26'
python3 -m unittest discover -s tests -p '*_test.py'
```

## 翻译 / Translations

在 `extension/_locales/<locale>/messages.json` 编辑翻译。用 `node scripts/readmes.mjs` 同步 GitHub 多语言文档。原生安装完成页也使用这套文案。

Edit translations in `extension/_locales/<locale>/messages.json`. Run `node scripts/readmes.mjs` to regenerate the 20 README files. Installation guides use the same catalogs.

## 打包 / Packaging

构建需要 Python 3.12 和 Go 1.26。用户无需预装这些工具。

Build with Python 3.12 and Go 1.26. The installer prepares its own runtime for end users.

```sh
python3 scripts/package-release.py
```

运行打包脚本后，Windows EXE、macOS ZIP、扩展 ZIP 和校验文件位于 `dist/`。

The Windows EXE, macOS ZIP, extension ZIP and SHA-256 checksums are written to `dist/`. Runtime downloads are pinned in the two launchers and `native/runtime.lock`. When updating, verify upstream SHA-256 values and use binary wheels for all three platforms. Installer tests run in disposable Windows and macOS environments. They generate a one-second clip, serve it on loopback and verify the host returns playable MP4 files. Do not run the installer smoke test against a personal download directory.

## 参与 / Contributing

欢迎提交 Issue 和 Pull Request。请说明问题、改动与验证方式，运行相关检查，并删除日志中的凭据、签名链接和私人内容。

Issues and pull requests are welcome. Describe the problem, changes and validation, run the relevant checks, and remove credentials, signed URLs and private content from logs.

[MIT 许可证 / MIT license](../LICENSE)
