<p align="center">
  <img src="assets/ip-wordmark.svg" alt="projectPicasso" width="320">
</p>

# projectPicasso

Picasso gives an agent a way to make real project media: a considered interface, a store image, or a short film. One install. Four layers. Clone a layer only when the job needs that tool.

| If the user asks for | Read | Then |
|---|---|---|
| A better website, app, or landing page | [picasso.md](picasso.md) and [skills/picasso-taste/SKILL.md](skills/picasso-taste/SKILL.md) | Search design, open 2 or 3 references, rebuild with their copy |
| A 30 second ad or launch film | [picasso.md](picasso.md) and [skills/picasso-video/SKILL.md](skills/picasso-video/SKILL.md) | Clone video, direct a new edit, preview, then verify |
| A favicon, Open Graph card, or mark | [skills/picasso-curation/SKILL.md](skills/picasso-curation/SKILL.md) | Clone curation, export, then look at the PNG |
| A font, icon, snippet, or reference | [skills/picasso-design/SKILL.md](skills/picasso-design/SKILL.md) | Search the CDN and open the returned URL |

## Install

```bash
git clone https://github.com/Picassoify/projectPicasso.git
node projectPicasso/bin/picasso.mjs setup
```

Skills land in `.cursor/skills`. The first file to read is [picasso.md](picasso.md).

```bash
node projectPicasso/bin/picasso.mjs search "saas hero" --kind inspiration --limit 6
node projectPicasso/bin/picasso.mjs clone video
node projectPicasso/bin/picasso.mjs doctor
```

`npx picassoify` is the same CLI once that package is on npm.

Search talks to https://picasso-design.nic-58f.workers.dev. Files under 25 MiB are there. `node projectPicasso/bin/picasso.mjs clone design` is for the larger local packs.

## Layers

| Layer | Repo | What it does |
|---|---|---|
| Design | https://github.com/Picassoify/picassoDesign | References, snippets, fonts, icons, textures, specs, sound |
| Taste | https://github.com/Picassoify/picassoTaste | How an interface should look and what it must not do |
| Curation | https://github.com/Picassoify/picassoCuration | Favicons, Open Graph cards, marks, cutouts, promo sizes |
| Video | https://github.com/Picassoify/picassoVideo | Match cuts, cutouts, launch films, sound, verification |

Taste decides. Design supplies files. Curation and Video make media. Do not copy Design assets into the other layers.

## What an agent should do with a link to this repo

1. Clone this repo and run `node projectPicasso/bin/picasso.mjs setup`.
2. Read `picasso.md` and pick the row that matches the request.
3. Inspect the user's repo or site before asking questions.
4. Ask once if the product, audience, or message is still unknown.
5. Do the job in that layer. Do not install the other layers "just in case."



<p align="right">
  <img src="https://github.com/Picassoify/.github/blob/main/ip.png?raw=true" alt="Picassoify Mark" width="36" />
</p>
