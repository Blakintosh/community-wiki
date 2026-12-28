---
layout: page
title: Learning paths
permalink: /learn/
show_title: false
show_breadcrumbs: false
flush: true
description: Short routes through the guides, in the order to read them.
---

  <header class="page-head">
    {% include breadcrumbs.html current="learn" label="Learning paths" %}
    <h1>Learning paths</h1>
    <p>Pick something to make and read its guides in order. New to the mod tools? Do the first path, then go wherever you like.</p>
  </header>
<!--/intro-->
<div class="landing paths" id="TableOfContents">
  {%- comment %}Not named path: guide-url.html assigns that.{% endcomment %}
  {%- for course in site.data.paths %}
  <section class="shelf path" id="{{ course.id }}" aria-labelledby="path-{{ course.id }}">
    <div class="path-head"><h2 id="path-{{ course.id }}">{{ course.title | escape }}</h2><span data-total="{{ course.steps.size }}">{{ course.steps.size }} guides</span></div>
    <p>{{ course.description | escape }}</p>
    <ol>
      {%- for step in course.steps %}
      {%- capture step_href -%}{% include guide-url.html key=step %}{%- endcapture -%}
      {%- assign step_doc = site.docs | where: 'url', step_href | first %}
      <li><a class="entry" href="{{ step_href }}"><i aria-hidden="true">{{ forloop.index }}</i><b>{{ step_doc.title | escape }}</b><span>{{ step_doc.outcome | default: step_doc.description | escape }}</span><small>{% include guide-level.html doc=step_doc %} · {% include read-minutes.html body=step_doc.content %} min</small></a></li>
      {%- endfor %}
    </ol>
  </section>
  {%- endfor %}
  <p class="path-note">Mark a guide as done at the foot of its page to tick it off here. Your progress stays in this browser.</p>
</div>
