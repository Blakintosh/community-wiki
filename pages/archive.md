---
layout: page
search_summary_only: true
title: News Archive
permalink: /archive/
description: Every news post, by year.
---

{% for post in site.posts %}
{% capture this_year %}{{ post.date | date: "%Y" }}{% endcapture %}
{% capture next_year %}{{ post.previous.date | date: "%Y" }}{% endcapture %}
{% if forloop.first %}
<h2 class="c-archives__year linked-section" id="{{ this_year }}-ref">{{ this_year }}</h2>
<ul class="c-archives__list">
{% endif %}
<li class="c-archives__item">
  {{ post.date | date: "%b %-d, %Y" }} — <a href="{{ post.url | prepend: site.baseurl }}">{{ post.title }}</a>
</li>
{% if forloop.last %}
</ul>
{% else %}
{% if this_year != next_year %}
</ul>
<h2 class="c-archives__year linked-section" id="{{ next_year }}-ref">{{ next_year }}</h2>
<ul class="c-archives__list">
{% endif %}
{% endif %}
{% endfor %}

{% if site.posts.size == 0 %}No news posts have been published yet. [Subscribe to RSS]({{ "/feed.xml" | relative_url }}) for updates.{% endif %}
