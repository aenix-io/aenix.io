---
title: "CCF exam"
description: "Ænix Certification for Cozystack — Fundamentals — 60 questions, 90 minutes. Access required."
eyebrow: "Ænix Certification for Cozystack — Fundamentals · beta"
layout: "v2-cert-exam"
# 2026 design (Figma 447:8949 "CCF exam · Overview", sign-in card 447:9095).
lead: "Ænix Certification for Cozystack · Fundamentals"
actions:
  - { label: "Start the exam", type: "button", id: "exam-open", attrs: "aria-haspopup=\"dialog\"" }
  - { label: "Study materials", url: "/certification/materials/" }
overview:
  label: "Exam overview"
  facts:
    - { value: "60", label: "Questions" }
    - { value: "90 min", label: "Exam time" }
    - { value: "English", label: "Exam language" }
  text: "An individual account is required. Request your login details from Timur Tukaev before starting."
  links:
    - { label: "Get exam access on Telegram", url: "https://t.me/tym83", external: true }
    - { label: "Read exam rules", url: "/certification/rules/" }
signin:
  title: "Sign in to the exam"
  text: "Use the login and password issued for your CCF exam."
  login: "Login"
  login_placeholder: "e.g. ccf-ab12cd"
  password: "Password"
  password_placeholder: "Enter your password"
  submit: "Sign in and start"
  close: "Back to exam"
  request: { label: "Request access", url: "https://t.me/tym83" }
  errors:
    empty: "Enter your login and password."
    wrong: "Incorrect login or password."
    down: "The service is unavailable. Try again later or message @tym83."
language: "en"
url: "/certification/exam/"
hreflang_ru: "/ru/certification/exam/"
page_type: "flag-page"
---

<!-- 2026 design: the "Start the exam" button and the sign-in dialog live in the
     layout (v2-cert-exam.html, partial v2/cert/exam-signin.html, copy in the
     front matter above); the page introduction and overview card are the
     Figma's (447:8949). The text below is the exam guide from before. -->

## Before you start

The exam is 60 questions, 90 minutes. You sign in with a login and password: we issue them personally, one person — one account.

<p class="cert-note"><strong>Get your login and password first.</strong> Timur issues them personally — message
<a href="https://t.me/tym83" target="_blank" rel="noopener">@tym83 on Telegram</a> or
<a href="https://www.linkedin.com/in/timur-tukaev/" target="_blank" rel="noopener">Timur Tukaev on LinkedIn</a>.
You will need your name in Latin script — it goes on the certificate and cannot be changed afterwards.</p>

Managers enrolling a team can also [contact us](/contact/) with the number of engineers and their names in Latin script.

**Make sure you have an hour and a half in one sitting.** The clock runs on the server and does not
stop while you are away. A dropped connection is not a problem — answers are saved immediately, and you
will return to the same question — but the time keeps running meanwhile.

**The exam is in English.** If it is not your native language, ask for an extra 30 minutes in advance,
not during the exam.

**It is better to take it on a computer.** A phone technically works, but reading the
wording on a small screen for an hour and a half is a dubious pleasure.

## What it looks like

Sixty questions, one at a time. You can see which question you are on and how much time is left. You can
skip a question and come back to it.

Answer options are shuffled: in the source set the correct answer often sits under the same
letter, and we remove that hint.

The questions themselves are also different for each person — they are drawn from a shared pool so that the topic weights
match. Two people sitting side by side will see different forms.

## After the last question

The result appears immediately: pass or fail, with an overall score and an assessment for each topic — not as
scores, but in words: “below expected”, “at expected”, “above”. That is enough to work out
what to reread if the attempt did not work out.

If you passed, the certificate link is right there. Save it: the link is the certificate.
If you lose it, we will restore it, but it is easier not to lose it.

## What counts and what doesn't

The passing score is not published. This is not an evasion: a published number becomes a promise
that cannot be moved once data from real attempts comes in — and it will have to be moved.
The threshold will be set by a panel of engineers based on the beta statistics.

Prepare to know the material. All the [rules](/certification/rules/) are on a separate page.
