# 贵州大学机械工程学院保研经验分享站

以雪景书法为入口的静态经验站。点击封面进入学院主页，沿专业通道查看 174 个目标院校和院所的保研经验、复试资料与入营门槛参考。点赞和收藏保存在当前浏览器，投稿由同学生成 Markdown 或 JSON 后发给站长。

## GitHub Pages 免费上线

1. 登录 GitHub，右上角点 **+ → New repository**。选择公开仓库。仓库名用 `gzu-me-baoyan` 会得到项目网址 `https://你的用户名.github.io/gzu-me-baoyan/`。如果仓库名正好是 `你的用户名.github.io`，站点网址就是 `https://你的用户名.github.io/`。如果你将通过命令推送本项目，创建仓库时保持为空。
2. 在本地项目目录打开 PowerShell，用下方命令首次提交，然后把远程地址替换成你刚创建的仓库地址。已有提交或远程地址时，沿用现有仓库并核对 `git remote -v`。
3. 在 GitHub 仓库打开 **Settings → Pages → Build and deployment → Source**，选择 **GitHub Actions**。仓库已有 Pages 设置时，核对发布来源即可。
4. 点击仓库顶部 **Actions → Deploy GitHub Pages → Run workflow**，选择 `main` 并运行。之后每次向 `main` 提交都会自动部署。首次上线常常只需几分钟，工作流显示绿色勾后，从 **Settings → Pages** 或部署日志打开网址。

~~~powershell
git add .
git status --short
git commit -m "Build GZU Mechanical Baoyan site"
git branch -M main
git remote add origin https://github.com/你的用户名/你的仓库.git
git push -u origin main
~~~

工作流自动计算项目子路径，构建 `out/` 并发布其中的文件。`public/.nojekyll` 会一起导出，让 `_next/` 静态资源可访问。GitHub Free 的 Pages 使用公开仓库。[GitHub Pages 自定义工作流](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages)

## 在 GitHub 网页上更新内容

- 进入仓库的 **Code → content**，点击 JSON 文件右上角的铅笔。把模板按手册追加到外层数组，点 **Commit changes**。如仓库开启了保护分支，先提交到分支，再合并 Pull Request。
- 新作者先更新 `authors.json`。面试经验写入 `posts.json`，入面未参营写入 `shortlists.json`。两类记录通过 `authorId` 引用作者。初始的 5 篇经验和 3 条入面记录为虚构演示。
- 填写 `site.json` 可启用问卷、站长邮箱或 GitHub 投稿入口，也可隐藏主页充电卡。收款码原图位于 `public/images/donate-wechat.png` 和 `public/images/donate-alipay.jpg`。
- 网页和附件会公开访问。发布前请检查作者授权、文件版权及隐私信息。使用昵称，并移除个人联系方式、证件号码、准考证号等。

[内容维护与模板](content/README.md) · [图片替换与来源](public/images/README.md)

## 本地预览

使用 Node.js 24 或更高版本，在项目目录运行以下命令。打开终端显示的地址，点击封面进入主页。

~~~powershell
npm ci
$env:NEXT_PUBLIC_BASE_PATH = ''
npm run build
npm run start
~~~

模拟项目子路径时，将变量改为 `/gzu-me-baoyan` 并重新构建，然后访问 `http://127.0.0.1:3000/gzu-me-baoyan/`。本地编辑也可用 `npm run dev`。使用 `npm run smoke` 可构建并验证两种路径和 522 个院校详情页。只需部署 `out/`，无需运行 Node.js 服务。

旧版若有 `data/`、`uploads/` 或 `.env.local`，它们仍可在本地留存备份，由 Git 忽略。新站从 `content/` 和 `public/` 读取可发布内容。
