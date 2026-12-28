---
layout: home
title: BO3 Mod Tools Wiki
permalink: /
show_breadcrumbs: false
flush: true
heading: [The BO3 Mod Tools, Manual]
lead: Engine internals, Radiant workflows, asset pipelines, and verified field guides — maintained by the community building the tools.
queries: [Zone splitting, Ambient rooms, Radiant, LUI, Sound aliases, APE]
# An empty search lists these guides first. Keep them in step with _data/manual.yml tracks.
start:
  - docs/launcher/ape
  - docs/launcher/radiant
  - docs/lui/2-setting-up-lua-files-in-your-map
---

<section class="community">
  <h2 id="about-heading">Community</h2>
  <p>These guides are written and maintained by modders. Share a guide or help improve an existing one.</p>
  <div id="contrib-heading">
    <a href="{{ '/about/' | relative_url }}#contributing">How to contribute</a>
    {% include community-links.html icons=true %}
    <a href="{{ site.repo }}">GitHub repository</a>
    <a href="{{ site.repo }}/issues">Report an issue</a>
  </div>
</section>
