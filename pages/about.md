---
layout: page
title: About
permalink: /about/
description: A community-driven knowledge base for modding Call of Duty.
---

The **BO3 Mod Tools Wiki** is a community-driven knowledge base for modding Call of Duty. We focus primarily on Call of Duty: Black Ops III but welcome contributions for any title in the franchise.

This site is published with [Jekyll](https://jekyllrb.com/) on Datum, the BO3 Mod Tools design system, with no off-the-shelf framework dependencies.

The wiki was originally developed by **Philip/Scobalula**. It is now maintained by **Blakintosh**, **Kingslayer Kyle** and the community.

## Support

If you need help, please don't hesitate to [open an issue]({{ site.repo }}/issues) or join us on [Discord]({{ site.data.navigation.first.external_url }}).

## Contributing

Our goal is to build this wiki up with as much information as possible, and your help is highly appreciated.

1. **Fork the repo** on GitHub. New to forks? [GitHub's guide](https://docs.github.com/en/get-started/quickstart/fork-a-repo) walks you through it.
2. **Add your page** under `_docs/`. Copy an existing one for structure.
3. **Register it** in `_data/toc.yml` so it appears in the sidebar.
4. **Open a pull request.** We'll review, polish, and merge.

If that workflow is daunting, drop your draft with images and assets in Discord or open an issue and we'll handle the rest.

### Help people learn from your guide

A few extra lines of front matter help people learn from a guide. All of them are optional:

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
