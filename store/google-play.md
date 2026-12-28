# Kamo on Google Play

Copy these into Play Console. Check each answer is still true if the app changes.

## Listing

**App name:** Kamo: Study Planner

**Short description:** Plans your study around your life, then helps you learn it.

**Full description:**

Kamo is a study partner for college and university students. Tell it when you wake, when you have lectures and when your exams are, and it builds a timetable that fits around the rest of your life.

PLAN
• A study timetable shaped around lectures, work and rest
• Exam countdowns, with study shared across the days you have left
• Add a past paper or module guide, and Kamo finds the topics and suggests how to tackle it
• Reminders before each session, only if you want them

LEARN
• Clear one-page lessons, with worked examples and properly written maths
• A quick check when you want one, never forced
• A study timer that counts what you really did

ASK
• Ask a question or photograph one
• Turn on hints to work it out yourself
• Say "I have a shift on Friday" and your week moves around it

No account, no adverts and no tracking. Your timetable stays on your phone.

Answers come from Claude, an AI made by Anthropic, and can be wrong, so check anything important. Kamo is not affiliated with Anthropic or any exam body. There is a daily limit on questions. For students aged 18 and over.

**Category:** Education. **Contains ads:** No. **Price:** Free.

**Pictures** (in `graphics`): `icon-512.png`, `feature.png`, and the phone screenshots.

## App content forms

| Form | Answer |
|---|---|
| Privacy policy | Your server address followed by `/privacy` |
| App access | All functionality is available without special access |
| Ads | No ads |
| Target age | 18 and over only |
| News, health, finance, government | None |
| Advertising ID | Not used |
| AI-generated content | Yes: a text assistant. Reporting is the flag under each answer |
| Content rating | Reference or education. No violence, sexual content, language, drugs or gambling. No chat between users, no location sharing, no purchases |

## Data safety

Collects or shares user data: **Yes**. Encrypted in transit: **Yes**. Way to ask for deletion: **Yes** (contact email; everything else is deleted in the app under My life, Privacy).

| Data | Collected | Handled only in passing | Why | Optional |
|---|---|---|---|---|
| Other in-app messages (questions) | Yes | No: Anthropic may keep requests briefly, and reports are kept about 90 days | App functionality | Yes |
| Photos | Yes, only ones added | No, as above | App functionality | Yes |
| Files and docs | Yes, only ones added | No, as above | App functionality | Yes |
| Calendar events (timetable, sent with Ask) | Yes | No, as above | App functionality | Yes |
| Other user-generated content (subjects, reports) | Yes | No, as above | App functionality | Yes |
| Device or other IDs (a random app code, stored scrambled for up to three days) | Yes | No | Fraud prevention, security | No |

Shared with third parties: **No**, provided Cloudflare and Anthropic act only as service providers for you. Google does not count that as sharing.

## Order of work

1. Set up the server (see the main README) and fill in `PUBLISHER` and `CONTACT` in its settings, with the same name and email as your Play developer account.
2. Set a monthly spending limit in the Claude Console as well. It is the backstop to the server's daily budget.
3. Build the app with that server address, and upload the `.aab` file to a closed test.
4. Personal developer accounts made after 13 November 2023 need 12 testers opted in for 14 days in a row before asking for production access.
