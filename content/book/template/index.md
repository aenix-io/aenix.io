---
# Not a page of its own: the template book.aenix.io renders its booking
# pages from (book.aenix.io/discovery, /timur/30m, the change/cancel page).
# The service fetches it and fills in the [[= =]] actions; see
# themes/aenix-v2/layouts/_default/v2-book.html and data/v2/book.yaml.
layout: "v2-book"
title: "Book a call with the Ænix team"
description: "Pick a time for a call with the Ænix team. The invite with a Google Meet link comes from Google Calendar."
robots: "noindex, nofollow"
# Each rendered page is its own canonical and og:url (book.aenix.io/demo/30m,
# …), filled in by the service. Without this, link previews (LinkedIn) used
# this template's own URL and opened the unfilled template.
canonical: "[[=.URL=]]"
language: "en"
page_type: "flag-page"
sitemap:
  disable: true
build:
  list: never
---
