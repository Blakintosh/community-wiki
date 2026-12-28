---
layout: page
title: About
permalink: /about/
description: Who runs the wiki, and how to add to it.
---

The **BO3 Mod Tools Wiki** is a set of guides to modding Call of Duty. Most of it covers Black Ops III, but guides for the other games are welcome too.

The site is built with [Jekyll](https://jekyllrb.com/) and Datum, the BO3 Mod Tools design system.

The wiki was originally developed by **Philip/Scobalula**. It is now maintained by **Blakintosh**, **Kingslayer Kyle** and the community.

## Support

If you need help, please don't hesitate to [open an issue]({{ site.repo }}/issues) or join us on [Discord]({{ site.data.navigation.first.external_url }}).

## Contributing

Our goal is to build this wiki up with as much information as possible, and your help is highly appreciated.

1. **Fork the repo** on GitHub. New to forks? [GitHub's guide](https://docs.github.com/en/get-started/quickstart/fork-a-repo) walks you through it.
2. **Add your page** under `_docs/`. Copy an existing one for structure.
3. **Register it** in `_data/toc.yml` so it appears in the sidebar.
4. **Open a pull request.** We'll read it, tidy it up if needed, and merge it.

Not comfortable with GitHub? Drop your draft and images in Discord, or open an issue, and we'll do the rest.

### Help people learn from your guide

You can add a few extra lines to the front matter of a guide. They're all optional:

| Field | What it does |
| --- | --- |
| `level` | `beginner`, `intermediate` or `advanced` |
| `outcome` | What the reader will be able to do, shown on the learning paths page |
| `before` | What they need first. Each item has a `title`, plus a `url` if it is another guide |
| `tools` | The programs they will use |
| `terms` | Ids from `_data/glossary.yml` that are worth knowing |
| `status: unfinished` | Shows a notice that steps are missing |

To place a guide in a learning path, add it to `_data/paths.yml`.

<a class="button" href="{{ site.repo }}">Open on GitHub</a>
