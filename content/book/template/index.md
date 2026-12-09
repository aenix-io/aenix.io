---
# Not a page of its own: the template book.aenix.io renders its booking
# pages from (book.aenix.io/discovery, /timur/30m, the change/cancel page).
# The service fetches it and fills in the [[= =]] actions; see
# themes/aenix-v2/layouts/_default/v2-book.html and data/v2/book.yaml.
layout: "v2-book"
title: "Book a call with the Ænix team"
description: "Pick a time for a call with the Ænix team. The invite with a Google Meet link comes from Google Calendar."
robots: "noindex, nofollow"
language: "en"
page_type: "flag-page"
sitemap:
  disable: true
build:
  list: never
---
