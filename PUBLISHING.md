# 发布到 GitHub

> ⏸ 当前状态：**暂缓发布**。先探索升级方向（见 [docs/ROADMAP.md](docs/ROADMAP.md)），方向收敛后再回来更新版本号、打 tag 和发布。

本地仓库已由大肥鱼初始化并提交到 `main`（如果 `git log` 为空，先看文末「首次提交」）。
本机没装 `gh` CLI，所以下面以网页流程为主。

> 文中默认 GitHub 账号是 `UnicornG23`（据本机 git config 推断）。
> 如果你的仓库在别的账号或组织下，把 README.md、package.json、本文里的 `UnicornG23` 全部替换掉。

## 1. 在 GitHub 建空仓库

1. 打开 <https://github.com/new>
2. Repository name 填 `dsh-fish-meter`
3. 选 **Public**
4. **不要**勾选 Add a README / .gitignore / license（本地已经有了）
5. 点 Create repository

## 2. 关联并推送

```sh
cd F:\GameProject\dsh-fish-meter
git remote add origin https://github.com/UnicornG23/dsh-fish-meter.git
git push -u origin main
```

认证方式随你：浏览器登录、PAT 或 SSH 都行。本机 git 身份是 `UNI <72367880+UnicornG23@users.noreply.github.com>`。

## 3. 确认 CI

push 之后打开仓库的 **Actions**，应自动跑 `CI`（`npm run check` + `npm test`）。
如果没有运行，检查 **Settings → Actions → General** 是否允许 Actions。

## 4. 发首个版本 v0.3.0

```sh
git tag -a v0.3.0 -m "v0.3.0"
git push origin v0.3.0
```

然后打开仓库 **Releases → Draft a new release**：

1. 选 tag `v0.3.0`
2. Title 填 `v0.3.0`
3. 正文粘贴 [CHANGELOG.md](CHANGELOG.md) 里 v0.3.0 的段落
4. Publish release

（以后装了 `gh` CLI 可以省掉网页步骤：`gh release create v0.3.0 --title "v0.3.0" --notes-file CHANGELOG.md`）

## 5. 发布前检查清单

- [ ] README 安装命令里的 GitHub 用户名正确
- [ ] package.json 的 `repository` / `homepage` / `bugs` 用户名正确
- [ ] LICENSE 的版权人要不要改成你的名字（现在是 `dsh-fish-meter contributors`）
- [ ] 可选：补一张真实界面截图到 `docs/` 并在 README 引用（别放带个人壁纸、账号信息的截图）
- [ ] `npm test` 与 `npm run check` 在本地全绿
- [ ] `.gitignore` 挡住了 `node_modules/`、日志、密钥
- [ ] CI 绿了

## 6. 可选：发布 npm

当前 package.json 是 `"private": true`，只打算发 GitHub，防误发 npm。
以后真要发 npm：去掉 `private`，核对 `files` 清单，补 npm 账号与 2FA，`npm login && npm publish`。

## 首次提交（仅当 git log 为空时）

```sh
git init -b main
git add .
git commit -m "feat: initial public release v0.3.0"
```
