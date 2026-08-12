# Cloudflare Pages 静态部署

本目录为“两学通”的纯静态发布版本。题库、解析和页面资源会作为静态文件发布；答题记录仍保存在访问者自己的浏览器中。

## Cloudflare Pages 设置

1. 在 GitHub 创建仓库并推送本项目。
2. 在 Cloudflare Dashboard 中进入 **Workers & Pages → Create application → Pages → Connect to Git**。
3. 选择仓库，设置：
   - **Build command**：`npm run pages:build`
   - **Build output directory**：`cloudflare-pages/dist`
4. 保存并部署。之后每次推送 `main` 分支都会自动发布。

该版本不需要 Cloudflare API Token 或 GitHub Actions；Pages 的 Git 集成会自动构建发布。
