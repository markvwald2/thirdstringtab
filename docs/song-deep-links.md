# Song links and previews

Give each tab a permanent URL. For example, Little May’s “Hide” would live at `https://www.zerobureau.com/songs/little_may-hide/`. Opening the link should select that song in the existing tab browser. Pasting it into a chat should show “Little May — Hide”, a short description, and a Zero Bureau preview image.

## Generate a static page per song

Use `data.js` as the catalog and generate `songs/<song-id>/index.html` from the existing app shell. The catalog currently has 540 unique, URL-safe song IDs. Keep IDs stable when titles or tab filenames change. The generator should validate IDs, escape titles and artist names for HTML, and give each page an absolute canonical URL.

Render the title, description, and Open Graph and Twitter card metadata into the original HTML so preview crawlers can read it before JavaScript runs. Reuse `https://www.zerobureau.com/img/tab-preview.png`, the existing 400 × 400 PNG previously used for link previews. The live site still serves the image, and the current homepage HTML omits its Open Graph tag. Reference the absolute image URL on the homepage and song pages. Preview titles and descriptions will identify each song.

## Connect the app to the URLs

Render song entries as links to their generated pages. On initial load, select the song from the URL and use the existing tab renderer and controls. In-app navigation should update the address bar and browser history, including Random. Back and Forward should restore the selected song. Keep ordinary link behavior for opening in a new tab, and add a Copy link button beside the song title. Resolve assets and tab files from the site root so nested URLs load correctly.

## Publish and verify

Generate pages as part of a GitHub Pages build so adding a song still only requires a tab file and catalog entry. If Pages currently publishes from a branch, switch the publishing source to GitHub Actions when the feature is ready to deploy.

Before release, verify that every catalog entry produces exactly one page, that two different songs return different preview metadata in their raw HTML, and that the preview image URL is reachable. Test direct loads, refresh, Back and Forward, Random, and copying a link. After deployment, paste links into the actual messaging apps to check their rendering and allow for any cached previews.

References

- [Open Graph protocol](https://ogp.me/)
- [GitHub Pages publishing sources](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)

## Try the prototype

Run `node scripts/build.mjs`, then serve the output with `python3 -m http.server 8000 --directory dist`. Open `http://localhost:8000/songs/little_may-hide/` to try a direct link. The build uses the domain in `CNAME` for canonical URLs and preview images.

The Pages workflow builds the site on pull requests. On `master`, it uploads and deploys `dist/` after a successful build. Set the Pages build source to GitHub Actions at cutover and keep the existing custom domain. After deployment, open the “Hide” URL and paste it into a messaging app to verify the preview.
