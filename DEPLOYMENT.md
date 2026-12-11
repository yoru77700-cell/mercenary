# GitHub Pages deployment

The repository stays private. The Pages workflow is intentionally `workflow_dispatch`-only, so pushing code does not publish or replace a live site automatically.

## Enable and deploy

1. In the private repository, open **Settings → Pages** and choose **GitHub Actions** as the build/deployment source. Private-repository Pages availability and visitor access depend on the GitHub plan and repository settings; verify the site's access level there before deployment.
2. Open **Actions → Deploy to GitHub Pages → Run workflow** and select `main`. The workflow runs tests and the deterministic benchmark, builds the Vite app with its `/mercenary/` base, packages the five existing GLB files unchanged, and deploys `dist/`.
3. The expected project URL is `https://yoru77700-cell.github.io/mercenary/`.

The deployed bundle and character models are served to anyone allowed to visit the site. Keeping the source repository private does not make the delivered website assets secret. The source GLB files are copied into the build output without being modified or moved in the repository.
