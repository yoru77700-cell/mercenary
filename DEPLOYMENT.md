# GitHub Pages deployment

The repository stays private. The Pages workflow is intentionally `workflow_dispatch`-only, so pushing code does not publish or replace a live site automatically. The current Pages API reports the deployed site as public; the game bundle and model files are therefore downloadable by site visitors.

## Enable and deploy

1. In the private repository, open **Settings → Pages** and choose **GitHub Actions** as the build/deployment source. Private-repository Pages availability and visitor access depend on the GitHub plan and repository settings.
2. Open **Actions → Deploy to GitHub Pages → Run workflow** and select `main`. The workflow runs tests and the deterministic benchmark, builds the Vite app with its `/mercenary/` base, packages the five existing GLB files unchanged, and deploys `dist/`. It has been run successfully once; dispatch it again after future changes you want to publish.
3. The expected project URL is `https://yoru77700-cell.github.io/mercenary/`.

## Custom domain status

The repository contains a `CNAME` file for `mercenary.io`, but the custom domain is not active as of 2026-12-11: GitHub Pages reports no configured CNAME, DNS returned no records, and the current deployed artifact does not include a `CNAME` file. Use the GitHub Pages URL above for now. To activate `mercenary.io`, configure its DNS for GitHub Pages, set the custom domain under **Settings → Pages**, and ensure the deployment artifact includes `CNAME`; then verify DNS and HTTPS before using the custom URL.

Keeping the source repository private does not make the delivered website assets secret. The source GLB files are copied into the build output without being modified or moved in the repository. If the site should be owner-restricted instead of public, configure that in GitHub Pages settings/plan before sharing the URL.
