---
layout: page
title: Glossary
permalink: /glossary/
description: Plain explanations of the words and file types you’ll meet in these guides.
---

<dl class="glossary">
{% for entry in site.data.glossary %}
  <div id="{{ entry.id }}">
    <dt>{{ entry.term | escape }}{% if entry.full %} <span>{{ entry.full | escape }}</span>{% endif %}</dt>
    <dd>{{ entry.text | escape }}{% if entry.guide %}{% capture entry_href %}{% include guide-url.html key=entry.guide %}{% endcapture %}{% assign entry_doc = site.docs | where: 'url', entry_href | first %} <a href="{{ entry_href }}">Read {{ entry_doc.title | escape }}</a>{% endif %}</dd>
  </div>
{% endfor %}
</dl>
