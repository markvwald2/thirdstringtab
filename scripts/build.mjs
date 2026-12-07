import { cp, mkdir, readFile, rm, stat, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import vm from "node:vm";

const root = new URL("../", import.meta.url);
const output = new URL("dist/", root);
const origin = `https://${(await readFile(new URL("CNAME", root), "utf8")).trim()}`;
const template = await readFile(new URL("index.html", root), "utf8");
const catalog = await readFile(new URL("data.js", root), "utf8");
const data = vm.runInNewContext(`${catalog}\ndata`);
const siteName = "Zero Bureau Guitar Tablature";
const image = new URL("/img/tab-preview.png", origin).href;
const escapes = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
const escapeHtml = value => value.replace(/[&<>"']/g, char => escapes[char]);

function renderPage(path, title, description, heading = "Zero Bureau Tab") {
    const canonical = new URL(path, origin).href;
    const tags = [
        `<title>${escapeHtml(title)}</title>`,
        `<link rel="canonical" href="${escapeHtml(canonical)}">`,
        `<meta name="description" content="${escapeHtml(description)}">`,
        ...Object.entries({
            type: "website",
            title,
            description,
            url: canonical,
            image,
            "image:type": "image/png",
            "image:width": "400",
            "image:height": "400",
            "image:alt": "Zero Bureau guitar tablature",
            site_name: siteName
        }).map(([key, value]) => `<meta property="og:${key}" content="${escapeHtml(value)}">`),
        '<meta name="twitter:card" content="summary">'
    ];

    return template
        .replace(/<title>[^<]*<\/title>/, () => tags.join("\n    "))
        .replace("<h2>Zero Bureau Tab</h2>", () => `<h2>${escapeHtml(heading)}</h2>`);
}

const songs = new Map();
for (const artist of data) {
    for (const song of artist.items) {
        if (!/^[a-z0-9_-]+$/.test(song.id) || songs.has(song.id)) {
            throw new Error(`Invalid or duplicate song ID: ${song.id}`);
        }
        const tab = new URL(song.url, root);
        if (!tab.href.startsWith(new URL("tab/", root).href) || !(await stat(tab)).isFile()) {
            throw new Error(`Invalid tab path for ${song.id}: ${song.url}`);
        }
        songs.set(song.id, { artist: artist.text, title: song.text });
    }
}

await rm(output, { recursive: true, force: true });
await mkdir(output);
for (const asset of ["CNAME", "data.js", "script.js", "style.css", "favicon.ico", "favicon", "img", "tab"]) {
    await cp(new URL(asset, root), new URL(asset, output), { recursive: true });
}
await writeFile(new URL("index.html", output), renderPage("/", siteName, "Browse the Zero Bureau guitar tab library."));

for (const [id, song] of songs) {
    const path = `/songs/${id}/`;
    const directory = new URL(`songs/${id}/`, output);
    const title = `${song.artist} — ${song.title}`;
    await mkdir(directory, { recursive: true });
    await writeFile(new URL("index.html", directory), renderPage(path, title, `Guitar tablature for “${song.title}” by ${song.artist}.`, title));
}
console.log(`Built ${songs.size} song pages in ${fileURLToPath(output)}`);
