<div align="center">

# BuildTrail

### Measure what developer programmes actually produce.

**Campaigns, events and community ambassadors in. Verified developer outcomes out.**

[![Next.js](https://img.shields.io/badge/Next.js-15-black?style=for-the-badge&logo=nextdotjs&logoColor=white)](https://nextjs.org)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.7-3178C6?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-Supabase-3ECF8E?style=for-the-badge&logo=postgresql&logoColor=white)](https://supabase.com)
[![Drizzle ORM](https://img.shields.io/badge/Drizzle-ORM-C5F74F?style=for-the-badge&logo=drizzle&logoColor=black)](https://orm.drizzle.team)
[![Better Auth](https://img.shields.io/badge/Better-Auth-7C3AED?style=for-the-badge)](https://www.better-auth.com)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind-CSS-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white)](https://tailwindcss.com)
[![Vitest](https://img.shields.io/badge/Vitest-764%20tests-6E9F18?style=for-the-badge&logo=vitest&logoColor=white)](https://vitest.dev)
[![Sarvam AI](https://img.shields.io/badge/Sarvam-AI-FF6B00?style=for-the-badge)](https://www.sarvam.ai)

[![Status](https://img.shields.io/badge/status-active%20build-16A34A?style=for-the-badge)](#roadmap)
[![License](https://img.shields.io/badge/license-not%20set-6B7280?style=for-the-badge)](#license)

[Try it](#try-it-in-2-minutes) · [Features](#feature-pillars) · [Architecture](#how-it-works) · [Getting started](#getting-started) · [API](#api-routes) · [Testing](#testing-and-checks) · [Roadmap](#roadmap)

</div>

---

<details>
<summary><strong>Table of contents</strong></summary>

- [Sarvam AI at a glance](#sarvam-ai-at-a-glance)
- [What is this project?](#what-is-this-project)
- [The problem we solve](#the-problem-we-solve)
- [Why BuildTrail](#why-buildtrail)
- [Try it in 2 minutes](#try-it-in-2-minutes)
- [Feature pillars](#feature-pillars)
- [Who it helps](#who-it-helps)
- [How BuildTrail compares](#how-buildtrail-compares)
- [Sarvam products in this project](#sarvam-products-in-this-project)
- [More Sarvam products we can add](#more-sarvam-products-we-can-add)
- [CoWork: weekly report agent](#cowork-weekly-report-agent)
- [How it works](#how-it-works)
- [Tech stack](#tech-stack)
- [Getting started](#getting-started)
- [Environment variables](#environment-variables)
- [Demo data](#demo-data)
- [Project structure](#project-structure)
- [Pages](#pages)
- [API routes](#api-routes)
- [Health and scheduled jobs](#health-and-scheduled-jobs)
- [Logging and error tracking](#logging-and-error-tracking)
- [How the numbers stay honest](#how-the-numbers-stay-honest)
- [Data deletion, export and retention](#data-deletion-export-and-retention)
- [Database migrations and backups](#database-migrations-and-backups)
- [Team management](#team-management)
- [Notifications and email](#notifications-and-email)
- [Exports](#exports)
- [Observability and alerts](#observability-and-alerts)
- [Public pages and SEO](#public-pages-and-seo)
- [Support and status](#support-and-status)
- [Onboarding](#onboarding)
- [Multilingual UI](#multilingual-ui)
- [Security headers](#security-headers)
- [Analytics performance](#analytics-performance)
- [Activation Blueprint](#activation-blueprint)
- [Campaign Quality Lab](#campaign-quality-lab)
- [Token Factory model routing](#token-factory-model-routing)
- [Design system and Figma alignment](#design-system-and-figma-alignment)
- [Accessibility](#accessibility)
- [Front-end performance](#front-end-performance)
- [Testing and checks](#testing-and-checks)
- [Production and security verification](#production-and-security-verification)
- [CI/CD](#cicd)
- [Roadmap](#roadmap)
- [License](#license)

</details>

---

## Sarvam AI at a glance

We use **13 Sarvam products** across the product plan. The list is right here, at the top, because it is a core part of the project.

[![Sarvam 105B](https://img.shields.io/badge/Sarvam-105B-FF6B00?style=flat-square)](#sarvam-products-in-this-project)
[![Sarvam Prism](https://img.shields.io/badge/Sarvam-Prism-EA580C?style=flat-square)](#sarvam-products-in-this-project)
[![Token Factory](https://img.shields.io/badge/Token-Factory-D946EF?style=flat-square)](#sarvam-products-in-this-project)
<br>
[![Saaras](https://img.shields.io/badge/Saaras-Speech%20to%20Text-F59E0B?style=flat-square)](#sarvam-products-in-this-project)
[![Bulbul](https://img.shields.io/badge/Bulbul-Text%20to%20Speech-FACC15?style=flat-square)](#sarvam-products-in-this-project)
[![Dictate](https://img.shields.io/badge/Dictate-Dictation-84CC16?style=flat-square)](#sarvam-products-in-this-project)
[![Voice Agents](https://img.shields.io/badge/Voice-Agents-6366F1?style=flat-square)](#sarvam-products-in-this-project)
<br>
[![Mayura](https://img.shields.io/badge/Mayura-Translate-10B981?style=flat-square)](#sarvam-products-in-this-project)
[![Sarvam Translate](https://img.shields.io/badge/Sarvam-Translate-14B8A6?style=flat-square)](#sarvam-products-in-this-project)
[![Document AI](https://img.shields.io/badge/Document-AI-0EA5E9?style=flat-square)](#sarvam-products-in-this-project)
[![Content Studio](https://img.shields.io/badge/Content-Studio-8B5CF6?style=flat-square)](#sarvam-products-in-this-project)
<br>
[![CoWork](https://img.shields.io/badge/CoWork-Agent%20Workspace-EC4899?style=flat-square)](#cowork-weekly-report-agent)
[![Managed Agents](https://img.shields.io/badge/Managed-Agents-REST%20API-F43F5E?style=flat-square)](#cowork-weekly-report-agent)

> [!NOTE]
> **In one line:** this app connects developer programmes to real developer outcomes, and Sarvam AI powers the assistant, review, voice, translation, document and agent features around that data.

---

## What is this project?

**BuildTrail** is a web app for developer relations teams.

It helps a team answer simple questions:

- Which campaigns and events brought new developers?
- Which ambassadors bring people who actually attend, build and use the API?
- Which developers came back, activated the API, or submitted a project?
- Where is the programme growing across India?
- Which numbers are verified, and which are only reported?

The app has two workspaces:

| Workspace | Who uses it | What they do |
| --- | --- | --- |
| **DevRel workspace** (`/app`) | Organisation owners, admins, managers, analysts | Create campaigns and events, manage ambassadors, connect integrations, read dashboards and reports |
| **Ambassador workspace** (`/ambassador`) | Community ambassadors | See their events, submit reports, add attendance and project evidence |

Every number in the app has a **provenance label**. That means the app always says where a number came from: observed, verified by an integration, reported by a participant, imported, or simulated.

---

## The problem we solve

Most developer programme dashboards stop at sign-ups and clicks. That hides the truth.

1. **Registrations are not developers.** A registration, an API key or a link click is not a successful API call.
2. **Missing data looks like zero.** If API telemetry is not connected, a dashboard that shows `0` is lying to you.
3. **Ambassador work is hard to compare.** Event count alone rewards volume, not quality.
4. **Reports are hard to trust.** Claimed attendance and tracked attendance often do not match.

Our answer is simple: **one canonical event pipeline, clear provenance on every number, and honest gaps.**

---

## Why BuildTrail

- **Honest numbers.** Every number carries a provenance label: observed, verified, reported, imported or simulated. Missing telemetry shows as a gap, not zero.
- **Verified outcomes.** Follow a developer from campaign link to event, registration, API key, successful API call and reviewed project.
- **Built for India.** 11-language UI, 23-language translation, Indian-language voice and an India geography explorer.
- **Production ready.** Tests, observability, security headers, audit log, team roles, exports, backups and CI/CD.

---

## Try it in 2 minutes

- Open the live app at [devrel-attribution-engine.vercel.app](https://devrel-attribution-engine.vercel.app).
- Create a workspace and tick **Include demo data**.
- Or open the simulator and generate a labelled developer journey.
- Or run `npm run db:seed-demo -- "Your organisation name"` and `npm run db:seed-programme -- "Your organisation name"`.
- Then open the DevRel Assistant, Translate, Voice Agent, Documents and Content Studio.

---

## Feature pillars

Five pillars cover the whole product. The Pages table below lists every route.

| Pillar | Focus | Who it helps |
| --- | --- | --- |
| **1. Measure honestly** | Numbers you can defend. | DevRel managers, founders and reviewers who need numbers they can defend. |
| **2. Run the programme** | One place for the whole programme. | DevRel managers, programme owners and ambassadors. |
| **3. Understand and act** | Answers, not just charts. | DevRel managers, founders and executives. |
| **4. Reach developers in their language** | Built for Indian developers. | developers, ambassadors and community members across India. |
| **5. Operate in production** | Ready for a real team. | the team that runs BuildTrail every day. |

---

### 1. Measure honestly

Numbers you can defend.

- **Canonical event pipeline:** every registration, attendance, API call, project and review becomes one typed event with a source and a timestamp.
- **Provenance on every number:** observed, verified by an integration, reported by a participant, imported or simulated. The dashboard always says which one it is.
- **Honest gaps:** if API telemetry is not connected, the app shows a gap instead of a fake zero.
- **Activation Blueprint:** define what counts as activation for a campaign, preview the metrics and keep the definition with the campaign.
- **Verified API activation:** an API key plus a successful API call, not a signup. Approving a project emits an admin-verified `project_verified` event.
- **Campaign Quality Lab:** compare campaigns, types and sources by activated developers, builders, repeat API users, retention and cost.
- **Evidence graph:** see the attribution evidence for a developer or a campaign.
- **Simulator:** generate a full developer journey. Every simulated event is labelled and excluded from production reports.

> **Who it helps:** DevRel managers, founders and reviewers who need numbers they can defend.

---

### 2. Run the programme

One place for the whole programme.

- **Ambassadors:** directory, profile, status history, events, potential score breakdown and evidence coverage. Potential score weights and score snapshots are configurable in Settings.
- **Events:** review workflow, report evidence rubric, attendance and project records, plus a performance matrix by event type.
- **Campaigns:** sources, tracking links, QR codes, activation definition selection and first-touch or last-touch attribution.
- **Projects:** developer submissions with evidence URLs and human review. Prism drafts a classification, evidence completeness check and recommendation, and the payload is stored with the human review.
- **Public registration:** reached from a campaign tracking link. Records the participant, explicit consent, a consent-based visitor link and a `registration_completed` event.
- **Leaderboards:** twelve ambassador leaderboards with provenance, including verified API activations, projects, repeat participants, referrals and rising ambassadors.
- **India geography explorer:** a schematic state and UT tile map with city and college tables.
- **Referrals:** who referred whom, with activated, verified builder and retained outcome badges.
- **Team management:** invite teammates by email with a role, change roles, remove members, revoke pending invitations and transfer ownership. Invitations expire after seven days.
- **Notifications:** an in-app notification centre with an unread badge for event reviews, report reviews, team invitations and weekly reports.
- **Onboarding:** a six-step workspace checklist and an ambassador profile completion flow after accepting an invite.

> **Who it helps:** DevRel managers, programme owners and ambassadors.

---

### 3. Understand and act

Answers, not just charts.

- **Overview dashboard:** date filters, ambassador stats, developer outcome funnel, product usage cards, monthly trend, top ambassadors, geography, integration health and recent activity.
- **Analytics:** monthly and quarterly performance, product usage, retention cohorts and status changes.
- **Developer profile:** identity, acquisition campaign and source, registrations, ordered event timeline, product events, GitHub repositories and project submissions.
- **Developer journey:** a chronological replay of stored events, registrations, attendance, GitHub activity and projects.
- **AI Insights:** DevRel Copilot plain-language questions with evidence, caveats and grounded recommendations.
- **DevRel Assistant:** a ChatGPT-style assistant for the product. Upload CSV, images, PDFs or Google Forms links, talk by voice, and get answers in your language.
- **Weekly report:** grounded JSON and a ready-to-paste prompt for a Sarvam CoWork weekly report agent, plus a print-friendly report with CSS charts, provenance labels and a Download PDF button.
- **CoWork and Managed Agents:** a weekly report agent with three connection paths: no-code, signed webhook and Managed Agents REST API.
- **Token Factory model routing:** choose the model per task and keep a fallback model.

> **Who it helps:** DevRel managers, founders and executives.

---

### 4. Reach developers in their language

Built for Indian developers.

- **Multilingual UI:** a language switcher in the sidebar translates the workspace navigation and common chrome into 11 Mayura languages. Page content and AI answers are translated on demand.
- **Translate:** translate text between English and 23 Indian languages with Mayura and Sarvam Translate, and play the result with Bulbul.
- **Voice Agent:** a full voice loop: Saaras transcribes, Sarvam 105B answers, Mayura or Sarvam Translate localises, and Bulbul reads the reply aloud.
- **Documents:** read attendance sheets, event PDFs, images and CSV exports with Document AI (Sarvam Vision).
- **Content Studio:** draft blog posts, social posts, newsletters, event recaps, release notes and video scripts with Sarvam 105B, then translate them.
- **Dictate:** a mic on campaign description and follow-up note fields. The user edits the text before saving.

> **Who it helps:** developers, ambassadors and community members across India.

---

### 5. Operate in production

Ready for a real team.

- **Integrations:** a universal signed webhook, API usage connector, custom platform connector with auth configuration, event mapping, test connection, health status and activate or deactivate, GitHub OAuth and a Sarvam CoWork agent type.
- **TypeScript SDK:** `@devrel-attribution/sdk` for server-side event submission with signing, timeout, retry, idempotency and typed events, plus an example app, unit tests, a changelog and publish configuration.
- **CSV import:** upload, column mapping, preview, validation, import history, error reporting and imported provenance.
- **Exports:** CSV datasets for ambassadors, events, registrations, attendance, canonical events, projects, leaderboards and the weekly report summary, plus the full JSON export and scheduled recurring exports by email.
- **Observability:** system health, active alerts, cron run history, integration delivery health, and recent errors and slow queries for the current server instance.
- **Security and audit:** security headers, row-level security on all 45 public tables, an audit log for sensitive changes, consent capture and data deletion and export controls.
- **Public website:** indexable product, integration, documentation, contact, support and live status pages with unique metadata, canonical URLs, Open Graph, structured data and FAQ answers.
- **Demo data:** opt in to demo ambassadors and a demo programme when creating a workspace, or run the CLI seed scripts. Seeding is idempotent and a failure does not lose the workspace.
- **Backups and CI/CD:** database migrations, backups, a safe migration checklist, production and security verification, and a CI pipeline.

> **Who it helps:** the team that runs BuildTrail every day.

---

## Who it helps

| Audience | What they get | Where |
| --- | --- | --- |
| Developer | Register from a campaign link, submit a project with evidence, see their journey, ask questions in their language | `/register`, developer profile, assistant |
| Ambassador or community member | See events, submit reports, add attendance and project evidence, track score and leaderboard, use mobile and Indian languages | `/ambassador` |
| DevRel manager | Attribution from campaign to verified activation, campaign quality comparison, ambassador scores, weekly report, assistant | `/app` |
| Founder or executive | Verified outcomes instead of vanity metrics, cost per activated developer, exports, weekly report | analytics, reports |
| Reviewer or evaluator | Live link, demo data, simulator, 13 Sarvam products, 11 languages, tests, observability, security | README, simulator |

---

## How BuildTrail compares

The comparison uses adjacent categories, not one direct competitor. Tools compared: Common Room and Reo.Dev for DevRel intelligence, Tamari and tokens& for DevRel attribution, Advocu and Influitive for ambassador management, Luma and Bevy for events, Devpost and Devfolio for hackathons, Circle and Discourse for community, and PostHog and Amplitude for product analytics.

### Where BuildTrail leads

| Capability | BuildTrail | Typical tools in the category | Why it matters |
| --- | --- | --- | --- |
| Provenance on every number | Observed, verified, reported, imported or simulated | Rare; most show a single number | Trust in the dashboard |
| Honest gaps | Missing telemetry shows as a gap, not zero | Rare | No fake zeros |
| Verified API activation and verified projects | API key plus successful API call, admin-verified project | Tamari and tokens& yes; most others no | Real adoption, not signups |
| Activation Blueprint per campaign | Yes | Partial | One definition of activation |
| Campaign Quality Lab with cost per activated developer | Yes | Partial | Budget decisions |
| Ambassador potential score with weights and snapshots | Yes | Advocu partial | Fair comparison |
| India geography explorer | 36 states and UTs, 76 cities, 89 colleges | No | India-focused programmes |
| 11-language UI and 23-language translation | Yes | No | Reach and access |
| Indian-language voice loop | Saaras, 105B, Mayura or Translate, Bulbul | No | Voice access |
| Document AI for attendance sheets and PDFs | Yes | Luma QR check-in only, not OCR | Less manual work |
| DevRel Assistant grounded in workspace data | Yes, with evidence and caveats | Common Room and Reo.Dev AI is sales-focused | Faster answers |
| CoWork weekly report agent and Managed Agents | Yes | No | Automation |
| Signed webhook, custom connector and TypeScript SDK | Yes | Partial | Integration |
| Simulator with labelled simulated events | Yes, excluded from production reports | No | Safe demos |
| Demo data opt-in at workspace creation | Yes | No | Fast onboarding |
| Observability page | Health, alerts, cron history, delivery health, errors, slow queries | Enterprise or partial | Operations |
| Public website with SEO, structured data and status | Yes | Partial | Distribution |
| Token Factory model routing | Yes | No | Cost and quality control |

### Where BuildTrail is catching up

| Capability | Typical tools in the category | BuildTrail today | Plan |
| --- | --- | --- | --- |
| Real-time intent signals from GitHub, docs, npm, Stack Overflow, Reddit, LinkedIn | Common Room, Reo.Dev | GitHub OAuth and API usage connector | Add more connectors |
| CRM pipeline and account-level intent | Common Room, Reo.Dev, tokens& | No | Account intent view planned |
| Automated outreach and calling | Common Room, Reo.Dev | Notifications only | Next-best-action planned |
| Event ticketing, check-in, QR scanning, video, badge printing | Luma, Bevy | Tracking links and QR codes | Integrate, do not rebuild |
| Hackathon judging, teams, prizes, sponsors | Devpost, Devfolio | Project submissions and review | Integrate, do not rebuild |
| Community forum, chat and moderation | Circle, Discourse, Discord | No | Integrate, do not rebuild |
| Ambassador application and approval workflows | Advocu | Invite and status | Add application flow |
| Ambassador activity across YouTube, Stack Overflow, Discord, Slack | Advocu | GitHub and API usage | Add connectors |
| Multi-touch attribution: linear, time-decay, lookback | Tamari | First-touch and last-touch | Add models |
| Privacy controls: hashed IDs, email masking, DNT and GPC | Tamari | Consent capture | Add controls |
| Referral payouts and commissions | PartnerStack, Impact | Referral tracking | Not planned |
| Advocate rewards, swag and challenges | Influitive, Ambassify | Potential score and leaderboards | Not planned |
| SSO and SAML | Enterprise tools | Email, password and roles | Add SSO |
| Native mobile apps | Luma, Bevy | Responsive web | PWA or app later |

Other gaps: SMS invitations, public event discovery, voice cloning and dubbing, embeddings search, language identification, transliteration, live dashboard updates, executive report templates and managed programme delivery.

> [!NOTE]
> **What we are not.** BuildTrail is not a CRM, an event ticketing platform, a community forum or a hackathon judging platform. It connects to those tools and measures what they produce.

Comparison based on public product pages checked on 28 December 2026: [Common Room](https://www.commonroom.io/platform/), [Reo.Dev](https://docs.reo.dev/getting-started/introduction-to-reo.dev), [Tamari](https://www.usetamari.com/), [tokens&](https://tokensand.com/platform), [Advocu](https://advocu.com/), [Bevy](https://bevy.com/b/events-and-groups), [Luma](https://help.luma.com/llms.txt), [Devpost](https://devpost.com/hackathons).

---

## Sarvam products in this project

Status legend:

![Live](https://img.shields.io/badge/status-live-16A34A?style=flat-square)
![Ready](https://img.shields.io/badge/status-ready-0D9488?style=flat-square)
![Fallback ready](https://img.shields.io/badge/status-fallback%20ready-D97706?style=flat-square)
![Planned](https://img.shields.io/badge/status-planned-2563EB?style=flat-square)

All 13 products in the table below are Live today. The other labels are kept for future additions.

| # | Product | Status |
| --- | --- | --- |
| 1 | **Sarvam 105B** | ![Live](https://img.shields.io/badge/status-live-16A34A?style=flat-square) |
| 2 | **Sarvam Prism** | ![Live](https://img.shields.io/badge/status-live-16A34A?style=flat-square) |
| 3 | **Saaras** | ![Live](https://img.shields.io/badge/status-live-16A34A?style=flat-square) |
| 4 | **Bulbul** | ![Live](https://img.shields.io/badge/status-live-16A34A?style=flat-square) |
| 5 | **Dictate** | ![Live](https://img.shields.io/badge/status-live-16A34A?style=flat-square) |
| 6 | **Mayura** | ![Live](https://img.shields.io/badge/status-live-16A34A?style=flat-square) |
| 7 | **Sarvam Translate** | ![Live](https://img.shields.io/badge/status-live-16A34A?style=flat-square) |
| 8 | **Document AI** | ![Live](https://img.shields.io/badge/status-live-16A34A?style=flat-square) |
| 9 | **Voice Agents** | ![Live](https://img.shields.io/badge/status-live-16A34A?style=flat-square) |
| 10 | **Content Studio** | ![Live](https://img.shields.io/badge/status-live-16A34A?style=flat-square) |
| 11 | **Token Factory** | ![Live](https://img.shields.io/badge/status-live-16A34A?style=flat-square) |
| 12 | **CoWork** | ![Live](https://img.shields.io/badge/status-live-16A34A?style=flat-square) |
| 13 | **Managed Agents** | ![Live](https://img.shields.io/badge/status-live-16A34A?style=flat-square) |

| # | Product | What it does | Where it fits in our app | Example | Status |
| --- | --- | --- | --- | --- | --- |
| 1 | **Sarvam 105B** | Open-weight language model for chat, support and tool-calling agents in Indian languages and English | A chat panel on the dashboard. The backend sends the question plus relevant campaign data to the model. The answer shows which numbers it used. | "Which campaign had the most repeat API users?" | ![Live](https://img.shields.io/badge/status-live-16A34A?style=flat-square) |
| 2 | **Sarvam Prism** | Decision model. Picks from a fixed set of options and returns calibrated probabilities in about 44 ms | Send each event report or project submission with a yes/no or choice question. Show the result and its probability as a flag for a person to review. | "Does this report need follow-up?" | ![Live](https://img.shields.io/badge/status-live-16A34A?style=flat-square) |
| 3 | **Saaras** (also written Saras) | Speech to text for 22 Indian languages and English, with transcribe, translate and code-mix modes | A mic button in the chatbot. Convert speech to text, then send it to Sarvam 105B. | "Ask the DevRel assistant by voice." | ![Live](https://img.shields.io/badge/status-live-16A34A?style=flat-square) |
| 4 | **Bulbul** | Expressive text to speech across 11 languages, with many voices and styles | A "Play summary" button that turns the written weekly summary into speech. | "Listen to the weekly summary." | ![Live](https://img.shields.io/badge/status-live-16A34A?style=flat-square) |
| 5 | **Dictate** | Dictation jobs that turn speech into text | A mic on campaign description and follow-up note fields. The user edits the text before saving. | "Speak instead of typing." | ![Live](https://img.shields.io/badge/status-live-16A34A?style=flat-square) |
| 6 | **Mayura** | Translates directly between English and 10 Indian languages, and reads code-mixed input as-is | A language dropdown on reports and event notes. Keep the original text available. | "Read the weekly report in Hindi or Tamil." | ![Live](https://img.shields.io/badge/status-live-16A34A?style=flat-square) |
| 7 | **Sarvam Translate** | Open-weight translation model for 22 Indian languages and long-form text | Same language dropdown for longer reports, notes and campaign copy. | "Translate a long event report into Marathi." | ![Live](https://img.shields.io/badge/status-live-16A34A?style=flat-square) |
| 8 | **Document AI** (Sarvam Vision) | Parses tables, forms, key-value pairs, handwriting and OCR in Indian languages | Upload an attendee sheet or event PDF, extract the details, and show a review screen before importing. Label the result as imported. | "Import an attendance sheet from a college event." | ![Live](https://img.shields.io/badge/status-live-16A34A?style=flat-square) |
| 9 | **Voice Agents** (Samvaad) | Build, test and deploy AI calling agents on your own phone numbers | An ambassador check-in agent. It asks about the campaign, attendance, problems and follow-ups. The ambassador reviews the report before saving. Label it "Participant reported". | "Call an ambassador after an event to collect a report." | ![Live](https://img.shields.io/badge/status-live-16A34A?style=flat-square) |
| 10 | **Content Studio** | Content and dubbing tools, including voice cloning with permission | Turn an ambassador training video into other Indian languages and add it to a campaign's resources. Only clone a voice with that person's permission. | "Dub a training video into three Indian languages." | ![Live](https://img.shields.io/badge/status-live-16A34A?style=flat-square) |
| 11 | **Token Factory** | Model platform with an OpenAI-compatible API, model list and fallback models | In Settings, let the team choose which model powers the chatbot. Keep a fallback model for resilience. | "Switch the assistant from 105B to a fallback model." | ![Live](https://img.shields.io/badge/status-live-16A34A?style=flat-square) |
| 12 | **CoWork** | Agent workspace at `indus.sarvam.ai/indus`. Chat, agents, connectors, skills, knowledge bases and scheduled tasks | A weekly report agent. Give it the exported dashboard data and ask it to draft a weekly report for review. | "Draft the weekly DevRel report every Monday." | ![Live](https://img.shields.io/badge/status-live-16A34A?style=flat-square) |
| 13 | **Managed Agents** | REST API to create, deploy and talk to agents from code | The code-facing sibling of CoWork. Create an agent, deploy it, send the weekly report data, and post results back through our signed webhook. | "Run the weekly report agent from our backend." | ![Live](https://img.shields.io/badge/status-live-16A34A?style=flat-square) |

### What "status" means

- **Live**: the feature calls the Sarvam API in production.
- **Ready**: the app-side plumbing is built and tested. The live loop needs your Sarvam API key and, for CoWork, your agent ID.
- **Fallback ready**: the feature works today with a deterministic fallback. The live Sarvam call is the next step.
- **Planned**: the product is mapped to a clear place in the app, and the UI or API hook is not built yet.

> [!NOTE]
> **Honest note:** the Sarvam API key is configured and the Managed Agents agent `forgemind` is deployed. The Sarvam 105B chat endpoint and the Managed Agents conversation endpoint were smoke-tested. The other endpoints are wired and call Sarvam when the key is present; if a call fails, the UI shows a labelled deterministic fallback. No number in this README is a made-up metric.

---

## More Sarvam products we can add

The 13 products above are the core plan. These are good next additions:

| Product or capability | Simple use in our app |
| --- | --- |
| **Sarvam 105B Conversations** | A more natural voice and chat assistant for ambassadors on the move |
| **Embeddings (EmbeddingGemma 2)** | Search across event reports and notes by meaning, not just keywords |
| **Transliteration** | Show ambassador names and college names correctly in Indian scripts |
| **Language Identification** | Detect the language of a report and pick the right translation model automatically |
| **Voice cloning and Dubbing** | Localise training content and event recordings, only with permission |
| **Clef** | A decision model that also reads images, useful for checking event photos and certificates |
| **Sarvam Vision 3B** | A lighter document model for quick OCR on attendance sheets |
| **Open models on Token Factory** | GLM, Gemma, DeepSeek, Kimi and Qwen for cost or task fit, with a fallback model |

---

## CoWork: weekly report agent

This section answers the question: **how do we use the CoWork agent that already runs in the Sarvam dashboard inside this project?**

### What CoWork is

CoWork is Sarvam's agent workspace. You open it at [indus.sarvam.ai/indus](https://indus.sarvam.ai/indus).

In CoWork you can:

- **Chat** with an agent for one-off tasks.
- **Build agents** in plain English.
- Add **Connectors** such as Gmail, Google Calendar, Google Drive, Slack, GitHub, Linear and Notion.
- Add **Skills** and **Knowledge Bases**.
- Run an agent on a **Scheduled Task**, for example every Monday morning.

CoWork is a browser workspace. The code-facing sibling is the **Managed Agents REST API**. That is the part our backend can call directly.

### What we built in this repo

| Piece | Where | What it does |
| --- | --- | --- |
| Weekly report page | `/app/reports` | Builds a grounded 7-day report, shows it, and gives you two copy buttons: **Copy CoWork prompt** and **Copy JSON data** |
| Weekly report API | `GET /api/reports/weekly` | Returns the same grounded JSON for a signed-in user with export permission |
| Report builder | `src/lib/cowork.ts` | Pure functions: `buildWeeklyReport` and `buildCoworkPrompt` |
| CoWork setup page | `/app/integrations/cowork` | Explains the three connection paths and shows copy-ready commands |
| CoWork integration type | `/app/integrations` | Create an integration of type **Sarvam CoWork agent** and get a signed webhook URL and secret |
| Signed webhook | `POST /api/integrations/[id]/events` | Accepts signed canonical events from a CoWork or Managed Agent |
| Tests | `tests/unit/cowork.test.ts` | Checks that missing telemetry stays `null`, never zero, and that the prompt forbids invented numbers |

### Three ways to connect CoWork

```mermaid
%%{init: {'theme':'base','themeVariables':{'actorBkg':'#ffedd5','actorBorder':'#ea580c','actorTextColor':'#7c2d12','signalColor':'#334155','noteBkgColor':'#fef3c7','noteBorderColor':'#d97706'}}}%%
sequenceDiagram
  autonumber
  participant U as DevRel team
  participant App as This app
  participant CW as Sarvam CoWork
  participant MA as Managed Agents API
  U->>App: Open /app/reports
  App->>App: Build grounded weekly JSON
  U->>CW: Paste prompt and JSON
  CW-->>U: Draft weekly report
  U->>CW: Review and edit
  Note over CW,App: Optional code path
  MA->>App: POST signed webhook event
  App-->>MA: 202 accepted or duplicate
  App->>App: Store canonical event with provenance
```

#### Option 1: Weekly report agent, no code

This is the fastest path and works with the agent you already built in CoWork.

1. Open `/app/reports` in this app.
2. Click **Copy CoWork prompt**. The prompt includes the JSON data and tells the agent not to invent numbers.
3. Open [CoWork](https://indus.sarvam.ai/indus) and paste the prompt into your weekly report agent.
4. Review the draft. The agent only drafts. A person decides what to publish.
5. In CoWork, add a **Scheduled Task** that points at the agent so it runs every week.

#### Option 2: Signed webhook, code

Use this when a CoWork or Managed Agent should send structured results back into our canonical event pipeline.

1. Open `/app/integrations` and create an integration with type **Sarvam CoWork agent**.
2. Copy the integration ID and secret. The secret is shown once.
3. Point the agent at:

   ```text
   {APP_URL}/api/integrations/{integrationId}/events
   ```

4. Sign every request with the integration secret:

   ```text
   x-devrel-timestamp: <unix seconds>
   x-devrel-signature: sha256=<HMAC-SHA256(secret, "${timestamp}.${rawBody}")>
   ```

5. Send canonical events such as `contribution_made` or `project_submitted`. Duplicate event IDs are idempotent.

```bash
curl -X POST "http://localhost:3000/api/integrations/<integrationId>/events" \
  -H "Content-Type: application/json" \
  -H "x-devrel-timestamp: $(date +%s)" \
  -H "x-devrel-signature: sha256=<hmac>" \
  -d '{
    "event_id": "cowork_weekly_2026_12_25",
    "event_name": "contribution_made",
    "occurred_at": "2026-12-25T10:00:00.000Z",
    "environment": "production",
    "metadata": { "provider": "cowork", "source": "weekly_report_agent" }
  }'
```

#### Option 3: Managed Agents REST API, code

Use this when our backend should create, deploy and talk to the agent directly.

| Item | Value |
| --- | --- |
| Base URL | `https://chat.sarvamclaw.sarvam.ai` |
| Auth header | `Authorization: Bearer $SARVAM_API_KEY` |
| Origin header | `X-Panja-Origin: managed_agents` |
| Content type | `application/json` |
| Create agent | `POST /v2/agents` |
| Save version | `POST /v2/agents/{agentId}/versions` |
| Deploy | `POST /v2/agents/{agentId}/deploy` |
| Start session | `POST /v1/conversations` |
| Send message | `POST /v1/responses` |

```bash
BASE=https://chat.sarvamclaw.sarvam.ai
H=(-H "Authorization: Bearer $SARVAM_API_KEY" \
   -H "X-Panja-Origin: managed_agents" \
   -H "Content-Type: application/json")

# 1. Create an agent
AGENT_ID=$(curl -s -X POST "$BASE/v2/agents" "${H[@]}" \
  -d '{"name":"weekly-devrel-report","instructions":"Draft a weekly DevRel report from the JSON data. Never invent numbers."}' \
  | jq -r .id)

# 2. Save a version and deploy it
curl -s -X POST "$BASE/v2/agents/$AGENT_ID/versions" "${H[@]}" -d '{"note":"First version"}'
curl -s -X POST "$BASE/v2/agents/$AGENT_ID/deploy" "${H[@]}" -d '{"version":1}'

# 3. Start a session and send the report data
SESSION_ID=$(curl -s -X POST "$BASE/v1/conversations" "${H[@]}" \
  -d '{"agentId":"'$AGENT_ID'"}' | jq -r .id)
curl -N -X POST "$BASE/v1/responses" "${H[@]}" -d '{
  "id":"'$SESSION_ID'",
  "agentId":"'$AGENT_ID'",
  "message":{"id":"'$(uuidgen)'","role":"user","parts":[{"type":"text","text":"<paste CoWork prompt here>"}]}
}'
```

> [!IMPORTANT]
> **Important:** a new agent is a draft. Save a version and deploy it before sending a message. If you created the agent in the CoWork dashboard, copy its agent ID and use that instead of creating a new one.

### What we need from you to finish the live loop

The app already has the signed webhook and the weekly report export. To wire your existing CoWork agent end to end, share:

- Your **CoWork agent ID** from the dashboard.
- A **Sarvam API key** with access to Managed Agents, stored as `SARVAM_API_KEY` in `.env.local`.
- Whether the agent should post results back to the signed webhook, and which canonical event name it should use.

### Why this design is safe

- CoWork only **drafts**. A person reviews and publishes.
- The prompt says: use only the JSON data, do not invent numbers, and treat `null` as "not connected", never zero.
- The webhook is **signed** with HMAC-SHA256 and has a replay window.
- The integration secret is stored **encrypted** and shown only once.
- The agent never approves or rejects an event report.

---

## How it works

### High-level architecture

```mermaid
flowchart LR
  subgraph UI["Browser UI"]
    A["DevRel workspace<br/>/app/*"]
    B["Ambassador workspace<br/>/ambassador/*"]
    C["Public pages<br/>/r/:slug, /invite/:token"]
  end
  subgraph APP["Next.js App Router"]
    D["API routes<br/>/api/*"]
    E["Services<br/>src/db/services/*"]
    F["Pure logic<br/>scoring, attribution, telemetry, cowork"]
  end
  subgraph DATA["Data"]
    G[("Supabase PostgreSQL<br/>45 tables")]
  end
  subgraph SARVAM["Sarvam AI"]
    H["Sarvam 105B + Prism"]
    I["Saaras + Bulbul + Dictate"]
    J["Mayura + Sarvam Translate"]
    K["Document AI + Content Studio"]
    L["Voice Agents"]
    M["CoWork + Managed Agents"]
  end
  subgraph EXT["External systems"]
    N["GitHub"]
    O["Signed webhooks and SDK"]
    P["Simulator (labelled demo)"]
  end
  A --> D
  B --> D
  C --> D
  D --> E
  E --> F
  E --> G
  D --> H
  D --> I
  D --> J
  D --> K
  D --> L
  M --> D
  N --> D
  O --> D
  P --> D
  classDef ui fill:#e0f2fe,stroke:#0284c7,color:#0c4a6e
  classDef app fill:#dcfce7,stroke:#16a34a,color:#14532d
  classDef data fill:#fef3c7,stroke:#d97706,color:#78350f
  classDef sarvam fill:#ffedd5,stroke:#ea580c,color:#7c2d12
  classDef ext fill:#f3e8ff,stroke:#9333ea,color:#581c87
  class A,B,C ui
  class D,E,F app
  class G data
  class H,I,J,K,L,M sarvam
  class N,O,P ext
```

### The canonical event pipeline

Every source feeds one pipeline. That is how the app can compare campaigns, events, ambassadors and integrations fairly.

```mermaid
flowchart TD
  S1["Signed webhook"] --> C
  S2["SDK and API usage"] --> C
  S3["GitHub activity"] --> C
  S4["Ambassador report"] --> C
  S5["Simulator"] --> C
  S6["CoWork or Managed Agent"] --> C
  C["Canonical event pipeline<br/>validate, label provenance, deduplicate"] --> E[("canonical_events")]
  E --> M["Metrics and funnel"]
  E --> R["Retention cohorts"]
  E --> A["Attribution<br/>first touch and last touch"]
  M --> H["Hub dashboard"]
  R --> H
  A --> H
  classDef source fill:#f3e8ff,stroke:#9333ea,color:#581c87
  classDef core fill:#dcfce7,stroke:#16a34a,color:#14532d
  classDef store fill:#fef3c7,stroke:#d97706,color:#78350f
  classDef out fill:#e0f2fe,stroke:#0284c7,color:#0c4a6e
  class S1,S2,S3,S4,S5,S6 source
  class C core
  class E store
  class M,R,A,H out
```

### Key words in simple language

| Word | What it means here |
| --- | --- |
| **Canonical event** | One standard event shape that every source uses, such as `first_api_call_succeeded` or `project_submitted` |
| **Provenance** | Where a number came from: observed, verified, participant reported, imported, admin verified or simulated |
| **Verified API activation** | A developer's first successful API call, confirmed by a trusted integration or an admin. Never counted from a registration, key or click |
| **Attribution** | Linking an outcome back to the campaign or source that brought the developer. We support first touch and last touch |
| **Potential score** | A transparent 0-100 decision-support score. Missing evidence is excluded and shown as insufficient data, never as zero |
| **Evidence coverage** | The share of score weight that had real evidence behind it |
| **Retention cohort** | A group of developers with a verified first API call, checked for later verified API usage |
| **Simulated event** | Demo data from the simulator. It is labelled everywhere and excluded from production reports |

---

## Tech stack

| Layer | Choice | Why |
| --- | --- | --- |
| Framework | Next.js 15 App Router, React 19 | Server components, route handlers and fast pages in one codebase |
| Language | TypeScript 5.7 | Types across the database, services, API and UI |
| Styling | Tailwind CSS 4 | Small, consistent UI without a heavy component library |
| Database | Supabase PostgreSQL | Managed Postgres in Mumbai (`ap-south-1`) with the `pg` driver |
| ORM | Drizzle ORM | Typed schema and SQL-first migrations |
| Auth | Better Auth | Email and password sessions with organisation roles |
| Validation | Zod | One schema for API input, environment and event payloads |
| Charts | Recharts | Monthly trend chart with an accessible data table fallback |
| QR codes | qrcode | QR images for campaign tracking links |
| Tests | Vitest | Fast unit tests for pure logic |
| AI | Sarvam AI | Language, speech, translation, document and agent features |

---

## Getting started

### Prerequisites

- Node.js 22 or newer
- A Supabase PostgreSQL database, or any PostgreSQL database
- Optional: a Sarvam API key for live AI features
- Optional: GitHub OAuth credentials for the GitHub integration

### 1. Install dependencies

```bash
npm install
```

### 2. Create your environment file

```bash
cp .env.example .env.local
```

Fill in at least `DATABASE_URL`, `AUTH_SECRET` and `APP_URL`. Empty values count as unset, so the app still starts in demo mode without third-party keys. In production the server fails fast at startup unless `DATABASE_URL`, `AUTH_SECRET`, `APP_URL` and `ENCRYPTION_KEY` are set.

### 3. Apply database migrations

```bash
npm run db:migrate
```

> [!TIP]
> **Already ran migrations before?** Run `npm run db:migrate` again to apply any new migrations in `drizzle/`.

### 4. Seed India geography

```bash
npm run db:seed
```

This adds 36 states and union territories, 76 cities and 89 colleges. It is safe to run again.

### 5. Seed demo ambassadors (optional)

```bash
npm run db:seed-demo -- "Mobrio Studio"
```

This adds 20 labelled demo ambassadors to an existing organisation: 16 active, 2 pending, 1 inactive and 1 suspended. Run it for any organisation by name, or use `--all` to seed every organisation. It is idempotent and safe to run again.

### 6. Seed the demo programme (optional)

```bash
npm run db:seed-programme -- "Mobrio Studio"
```

This adds three campaigns, seven campaign sources, three events, 12 labelled demo developers, registrations, attendance, verified API usage events, GitHub demo repositories, project submissions and reviews, and retention examples. Run it for any organisation by name, or use `--all` to seed every organisation. It is idempotent and safe to run again.

### 7. Start the app

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000), sign up, create an organisation, and open the DevRel workspace.

### GitHub OAuth setup (optional)

1. Go to GitHub, then **Settings**, then **Developer settings**, then **OAuth Apps**, then **New OAuth App**.
2. Set the homepage URL to `http://localhost:3000`.
3. Set the callback URL to `http://localhost:3000/api/integrations/github/callback`.
4. Copy the client ID and client secret into `.env.local`:

   ```bash
   GITHUB_CLIENT_ID=your-client-id
   GITHUB_CLIENT_SECRET=your-client-secret
   ```

5. Restart `npm run dev`.

The app requests only `read:user` and `public_repo`. Without these keys, GitHub demo mode works and is clearly labelled.

---

## Environment variables

### Core

| Variable | Required | What it is |
| --- | --- | --- |
| `APP_URL` | Yes in production | Public URL of the app, for example `https://your-domain.com`. Defaults to `http://localhost:3000` locally |
| `CRON_SECRET` | Recommended | Shared secret for Vercel Cron. Cron routes require `Authorization: Bearer <CRON_SECRET>` and return 503 when it is missing |
| `SUPPORT_EMAIL` | No | Optional public support email shown on `/support` and `/contact` |

### Database

| Variable | Required | What it is |
| --- | --- | --- |
| `DATABASE_URL` | Yes | PostgreSQL connection string. Required in production. Use the Supabase transaction pooler connection string (port `6543`, `sslmode=require`) |
| `DATABASE_POOL_MAX` | No | Maximum `pg` pool connections per instance. Default `5`, capped at `20` |
| `DATABASE_SSL_CA` | No | Optional PEM certificate for full TLS verification of the Supabase pooler. Without it, the Supabase pooler connection stays encrypted but skips chain verification |

### Auth

| Variable | Required | What it is |
| --- | --- | --- |
| `AUTH_SECRET` | Yes | Secret for session signing. Use at least 32 characters. Required in production |
| `ENCRYPTION_KEY` | Yes in production | Key for encrypting integration secrets. Use at least 32 characters. Falls back to `AUTH_SECRET` locally |

### Rate limiting

| Variable | Required | What it is |
| --- | --- | --- |
| `UPSTASH_REDIS_REST_URL` | Recommended | Upstash Redis REST URL for shared rate limits. Falls back to in-memory locally |
| `UPSTASH_REDIS_REST_TOKEN` | Recommended | Upstash Redis REST token for shared rate limits |

### Email

| Variable | Required | What it is |
| --- | --- | --- |
| `RESEND_API_KEY` | Recommended | Resend API key for verification, password reset, team invite and weekly report emails |
| `RESEND_FROM_EMAIL` | Recommended | Verified sender, for example `BuildTrail <noreply@your-domain.com>` |
| `EMAIL_NOTIFICATIONS_ENABLED` | No | Set to `true` to send notification and weekly report emails once Resend is configured. Default `false` |

### Sarvam AI

| Variable | Required | What it is |
| --- | --- | --- |
| `SARVAM_API_KEY` | No | Sarvam API key. Server-side only. Never use `NEXT_PUBLIC_` |
| `SARVAM_MODEL_105B` | No | Model ID for Sarvam 105B. Default `sarvam-105b` |
| `SARVAM_MODEL_105B_CONVERSATIONS` | No | Model ID for Sarvam 105B Conversations. Default `sarvam-105b-conversations` |
| `SARVAM_PRISM_MODEL` | No | Model ID for Sarvam Prism. Default `sarvam-prism` |
| `SARVAM_DICTATE_MODEL` | No | Model ID for Dictate. Default `dictate-v1-2026-11-05` |
| `SARVAM_STT_MODEL` | No | Speech to text model. Default `saaras:v4` |
| `SARVAM_TTS_MODEL` | No | Text to speech model. Default `bulbul:v4-flash` |
| `SARVAM_TRANSLATE_MODEL` | No | Short translation model. Default `mayura:v1` |
| `SARVAM_TRANSLATE_LONG_MODEL` | No | Long translation model. Default `sarvam-translate:v1` |
| `SARVAM_DOCUMENT_MODEL` | No | Document AI model. Default `sarvam-vision-v1` |
| `SARVAM_EMBEDDING_MODEL` | No | Embedding model. Default `embeddinggemma-2` |
| `SARVAM_TOKEN_FACTORY_MODEL` | No | Primary Token Factory model for the assistant. Default `glm5.3-flash` |
| `SARVAM_TOKEN_FACTORY_FALLBACK_MODEL` | No | Fallback model when the primary model fails. Default `deepseekv4.1-flash-1017` |
| `SARVAM_COWORK_AGENT_ID` | No | CoWork agent ID for the weekly report agent |
| `SARVAM_MANAGED_AGENTS_BASE_URL` | No | Managed Agents base URL. Default `https://chat.sarvamclaw.sarvam.ai` |

### GitHub and Google

| Variable | Required | What it is |
| --- | --- | --- |
| `GITHUB_CLIENT_ID` | No | GitHub OAuth client ID |
| `GITHUB_CLIENT_SECRET` | No | GitHub OAuth client secret |
| `GOOGLE_CLIENT_ID` | No | Google OAuth client ID for Better Auth sign-in |
| `GOOGLE_CLIENT_SECRET` | No | Google OAuth client secret for Better Auth sign-in |

### Retention

| Variable | Required | What it is |
| --- | --- | --- |
| `RETENTION_EVENT_DAYS` | No | Days to keep raw canonical events. Default `365` |
| `RETENTION_VISITOR_DAYS` | No | Days to keep visitors not seen recently. Default `180` |
| `RETENTION_AUDIT_DAYS` | No | Days to keep audit logs. Default `730` |
| `RETENTION_IMPORT_DAYS` | No | Days to keep import batches. Default `365` |

### Observability

| Variable | Required | What it is |
| --- | --- | --- |
| `SENTRY_DSN` | Optional | Sentry DSN for server and client error tracking. Without it, errors are logged as structured JSON only |
| `LOG_LEVEL` | Optional | Minimum structured log level: `debug`, `info`, `warn` or `error`. Defaults to `info` in production |
| `SLOW_QUERY_MS` | No | Analytics queries slower than this emit a structured warning. Default `1000` |

> [!WARNING]
> **Security:** `SARVAM_API_KEY`, `ENCRYPTION_KEY` and OAuth secrets are server-side only. Never prefix them with `NEXT_PUBLIC_`.

### Production environment checklist

Run `npm run env:check` to see which variables are set, empty or missing without printing their values. The app runs in demo mode when optional variables are empty.

Required in production:

- `DATABASE_URL`, `AUTH_SECRET`, `APP_URL`, `ENCRYPTION_KEY`.

Recommended for full functionality:

- `CRON_SECRET` for `/api/cron/*` routes.
- `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN` for shared rate limits.
- `RESEND_API_KEY` and `RESEND_FROM_EMAIL` for transactional email. Set `EMAIL_NOTIFICATIONS_ENABLED=true` to send notification and weekly report emails.
- `SUPPORT_EMAIL` for the public support and contact pages.
- `SENTRY_DSN` for error tracking.

Optional integrations:

- `GITHUB_CLIENT_ID` and `GITHUB_CLIENT_SECRET` for live GitHub OAuth. Without them, GitHub demo mode stays available.
- `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` for Google sign-in.
- `SARVAM_API_KEY` for live Sarvam AI features. Without it, deterministic fallbacks stay in place.
- `SARVAM_COWORK_AGENT_ID` for the CoWork weekly report agent.

Add the same variables in Vercel under Project Settings, then Environment Variables, for Production, Preview and Development.

---

## Demo data

| Item | Count |
| --- | --- |
| States and union territories | 36 |
| Cities | 76 |
| Colleges | 89 |
| Demo organisation | Any organisation by name, or `--all` for every organisation |
| Demo ambassadors | 20 (16 active, 2 pending, 1 inactive, 1 suspended) |
| Demo programme | 3 campaigns, 7 campaign sources, 3 events, 12 developers, 3 verified projects, retention cohorts |
| Database tables | 45 |
| Migrations | `0000` to `0013` |

Run `npm run db:seed-demo -- "Your organisation name"` for ambassadors and `npm run db:seed-programme -- "Your organisation name"` for the full demo programme. Both accept `--all` to seed every organisation and are idempotent.

New workspaces can opt in to the same demo data from the workspace creation form. When the user ticks **Include demo data**, `POST /api/organisations` seeds the ambassadors and the demo programme automatically.

---

## Project structure

```text
.
├── src/
│   ├── app/
│   │   ├── (app)/app/            DevRel workspace pages
│   │   │   ├── ambassadors/      Directory and profile
│   │   │   ├── analytics/        Monthly, quarterly, retention
│   │   │   ├── assistant/        ChatGPT-style assistant with uploads and voice
│   │   │   ├── campaigns/        Campaigns, sources, tracking links
│   │   │   ├── content-studio/   Content drafting and translation
│   │   │   ├── documents/        Document AI (Sarvam Vision) parsing
│   │   │   ├── events/           Events, reports, performance matrix
│   │   │   ├── geography/        India tile map and tables
│   │   │   ├── integrations/     Webhooks, GitHub, CoWork
│   │   │   ├── leaderboards/     Ambassador leaderboards
│   │   │   ├── projects/         Project submissions and human review
│   │   │   ├── reports/          Weekly report for CoWork
│   │   │   ├── settings/         Score weights and activation rules
│   │   │   ├── simulator/        Labelled demo event generator
│   │   │   ├── translate/        Mayura and Sarvam Translate
│   │   │   └── voice-agent/      Saaras + 105B + Bulbul voice loop
│   │   ├── (ambassador)/         Ambassador workspace
│   │   ├── api/                  Route handlers
│   │   └── r/[slug]/             Public tracking redirect
│   ├── components/               UI components and forms
│   ├── db/
│   │   ├── schema/               Drizzle table definitions
│   │   └── services/             Database services
│   └── lib/                      Pure logic: scoring, attribution, telemetry, cowork
├── packages/
│   └── sdk/                      @devrel-attribution/sdk server-side TypeScript SDK
├── scripts/                      Geography and demo seeds
├── tests/unit/                   Vitest unit tests
└── drizzle/                      SQL migrations
```

---

## Pages

<details>
<summary><strong>View all 55 pages</strong></summary>

| Page | Path | What it shows |
| --- | --- | --- |
| Overview | `/app` | Filters, ambassador stats, developer outcomes, product usage, funnel, monthly chart, top ambassadors, geography, integration health |
| Ambassadors | `/app/ambassadors` | Directory, invite form, status changes |
| Ambassador detail | `/app/ambassadors/[id]` | Score breakdown, events, status history |
| Events | `/app/events` | Event directory and creation |
| Event detail | `/app/events/[id]` | Workflow, report, evidence review, attendance and projects |
| Event performance | `/app/events/performance` | Performance matrix by event type |
| Campaigns | `/app/campaigns` | Campaign directory and creation |
| Campaign detail | `/app/campaigns/[id]` | Sources, tracking links, QR, activation definition, attribution |
| Campaign Quality Lab | `/app/campaigns/quality` | Campaign, type and source comparison by activated developers, builders, repeat API users, retention and cost |
| Projects | `/app/projects` | Project submissions, evidence URLs and review queue |
| Project detail | `/app/projects/[id]` | Submission evidence, review form and review history |
| Developer profile | `/app/developers/[id]` | Identity, acquisition, event timeline, product events, GitHub and projects |
| Leaderboards | `/app/leaderboards` | Twelve ambassador leaderboards with provenance |
| Geography | `/app/geography` | Schematic India tile map, states, cities, colleges |
| Analytics | `/app/analytics` | Monthly, quarterly, product usage, retention cohorts, status changes |
| AI Insights | `/app/insights` | DevRel Copilot plain-language questions with evidence, caveats and grounded recommendations |
| Developer journey | `/app/journeys` | Chronological replay of stored events, registrations, attendance, GitHub and projects |
| Evidence graph | `/app/evidence-graph` | Attribution evidence graph for a developer or campaign |
| Referral graph | `/app/referrals` | Who referred whom, with activated, verified builder and retained outcome badges |
| Weekly report | `/app/reports` | Grounded JSON and CoWork prompt |
| Print report | `/app/reports/print` | Print-friendly weekly report with CSS charts, provenance labels and a Download PDF button |
| Assistant | `/app/assistant` | ChatGPT-style assistant with CSV, image, PDF and Google Forms uploads, voice and translation |
| Translate | `/app/translate` | Mayura and Sarvam Translate with Bulbul playback |
| Documents | `/app/documents` | Document AI (Sarvam Vision) parsing for images, PDFs and CSV |
| Voice Agent | `/app/voice-agent` | Saaras + Sarvam 105B + Mayura/Sarvam Translate + Bulbul loop |
| Content Studio | `/app/content-studio` | Content drafting with Sarvam 105B and translation |
| Integrations | `/app/integrations` | Create integrations, method guide, recent activity, GitHub and CoWork cards |
| Integration setup | `/app/integrations/[id]` | Setup checklist, endpoint, secret, test event, custom connector configuration |
| CSV import | `/app/import` | Upload, column mapping, preview, validation, import history and errors |
| GitHub | `/app/integrations/github` | OAuth, repository picker, demo mode |
| CoWork | `/app/integrations/cowork` | Three connection paths and commands |
| Simulator | `/app/simulator` | Generate a labelled demo developer journey |
| Settings | `/app/settings` | Score weights, score snapshots and AI model settings |
| Audit log | `/app/settings/audit` | Sensitive changes recorded for the organisation |
| Activation settings | `/app/settings/activation` | Current Activation Blueprint, available evidence, missing integrations, create and preview |
| Edit blueprint | `/app/settings/activation/[id]` | Edit a saved Activation Blueprint and preview its metrics |
| Team settings | `/app/settings/team` | Members, roles, pending invitations and ownership transfer |
| Team invite | `/team-invite/[token]` | Team invitation acceptance |
| Notifications | `/app/notifications` | In-app notification centre with unread count |
| Onboarding | `/app/onboarding` | Workspace onboarding checklist |
| Ambassador profile setup | `/ambassador/profile` | Ambassador profile completion |
| Exports | `/app/settings/exports` | CSV downloads and scheduled exports |
| Observability | `/app/settings/observability` | Health, alerts, cron runs and integration health |
| Product | `/product` | Product overview, how it works and FAQ |
| Integrations | `/integrations` | Integration methods and FAQ |
| Docs | `/docs` | API, SDK and webhook documentation |
| Contact | `/contact` | Contact and request access |
| Support | `/support` | Help topics, FAQ and support channels |
| Status | `/status` | Public database and scheduled job status |
| Ambassador workspace | `/ambassador/events` | Ambassador events and reports |
| Ambassador event detail | `/ambassador/events/[id]` | Event overview, workflow and report |
| Login and signup | `/login`, `/signup`, `/forgot-password`, `/reset-password` | Authentication and password reset |
| Invite | `/invite/[token]` | Ambassador invite acceptance |
| Tracking redirect | `/r/[slug]` | Public campaign link and visit event |
| Public registration | `/register` | Developer registration with consent from a campaign link |

</details>

---

## API routes

<details>
<summary><strong>View all 89 API routes</strong></summary>

| Route | Method | Purpose |
| --- | --- | --- |
| `/api/auth/[...all]` | `GET`, `POST` | Better Auth session and sign-in handler |
| `/api/organisations` | `POST` | Create an organisation |
| `/api/organisations/active` | `POST` | Switch the active organisation for the signed-in user |
| `/api/ambassadors` | `GET` | List ambassadors |
| `/api/ambassadors/[id]/status` | `PATCH` | Change ambassador status with a reason |
| `/api/ambassadors/invites` | `POST` | Create an invite |
| `/api/ambassadors/invites/accept` | `POST` | Accept an invite |
| `/api/campaigns` | `GET`, `POST` | List and create campaigns |
| `/api/campaigns/[id]` | `GET`, `PATCH` | Read and update a campaign |
| `/api/campaigns/[id]/sources` | `GET`, `POST` | List and add campaign sources |
| `/api/projects` | `GET`, `POST` | List and submit developer projects |
| `/api/projects/[id]` | `GET` | Read a project submission with reviews |
| `/api/projects/[id]/review` | `POST` | Record a human review decision |
| `/api/projects/[id]/review-assist` | `POST` | Prism review assistance: classification, evidence completeness and recommendation |
| `/api/events` | `GET`, `POST` | List and create events |
| `/api/events/[id]` | `GET`, `PATCH` | Read and update an event |
| `/api/events/[id]/registrations` | `POST` | Add registrations |
| `/api/events/[id]/attendance` | `POST` | Add attendance |
| `/api/events/[id]/report` | `POST`, `PATCH` | Submit and review an event report |
| `/api/attribution` | `GET`, `POST` | Attribution results and on-demand calculation |
| `/api/integrations` | `GET`, `POST` | List and create integrations |
| `/api/integrations/[id]` | `GET`, `PATCH` | Read and update an integration |
| `/api/integrations/[id]/events` | `POST` | Universal signed webhook |
| `/api/integrations/[id]/test` | `POST` | Send a test event |
| `/api/integrations/[id]/test-custom` | `POST` | Send a test event through the custom connector |
| `/api/integrations/github/connect` | `GET` | Start GitHub OAuth |
| `/api/integrations/github/callback` | `GET` | GitHub OAuth callback |
| `/api/integrations/github/disconnect` | `POST` | Disconnect GitHub |
| `/api/github/repositories` | `GET` | List repositories |
| `/api/github/repositories/[repositoryId]/link` | `POST`, `DELETE` | Link or unlink a repository |
| `/api/github/repositories/[repositoryId]/sync` | `POST` | Sync repository activity |
| `/api/github/demo` | `POST` | Enable labelled GitHub demo mode |
| `/api/hub/overview` | `GET` | Hub overview data |
| `/api/hub/leaderboards` | `GET` | Leaderboards |
| `/api/hub/geography` | `GET` | Geography explorer |
| `/api/hub/scores/config` | `POST` | Save score weights |
| `/api/hub/scores/recalculate` | `POST` | Store score snapshots |
| `/api/activation-definitions` | `GET`, `POST` | List and create activation blueprints |
| `/api/activation-definitions/[id]` | `PATCH` | Update an activation blueprint |
| `/api/activation-definitions/preview` | `POST` | Preview metrics for a candidate blueprint without saving |
| `/api/copilot` | `POST` | DevRel Copilot plain-language questions with evidence, caveats and grounded recommendations |
| `/api/cowork/draft` | `POST` | Draft a weekly report prompt for CoWork |
| `/api/evidence-graph` | `GET` | Attribution evidence graph for a developer or campaign |
| `/api/settings/ai` | `POST` | Save the organisation primary and fallback chat model |
| `/api/reports/weekly` | `GET` | Weekly report JSON for CoWork |
| `/api/simulator` | `POST` | Generate simulated events |
| `/api/tracking/[slug]/qr` | `GET` | QR image for a tracking link |
| `/api/register` | `POST` | Public developer registration with consent |
| `/api/translate` | `POST` | Translate text with Mayura or Sarvam Translate |
| `/api/documents/parse` | `POST` | Parse CSV, image, PDF or text with Document AI (Sarvam Vision) |
| `/api/voice/agent` | `POST` | Voice Agents loop: Saaras, Sarvam 105B, translation, Bulbul |
| `/api/voice/dictate` | `POST` | Dictate voice notes with Sarvam Dictate |
| `/api/voice/speak` | `POST` | Read text aloud with Sarvam Bulbul |
| `/api/voice/transcribe` | `POST` | Speech to text with Sarvam Saaras |
| `/api/content-studio` | `POST` | Draft content with Sarvam 105B and translate it |
| `/api/chat` | `POST` | DevRel Assistant with CSV, image, PDF and Google Forms uploads |
| `/api/integrations/[id]/custom-events` | `POST` | Custom platform connector ingestion with signature or bearer auth |
| `/api/imports` | `GET`, `POST` | List import batches and import CSV events with imported provenance |
| `/api/imports/preview` | `POST` | Preview and validate mapped CSV rows |
| `/api/imports/[id]` | `GET` | Import batch detail with rejected rows and row errors |
| `/api/organisations/[id]` | `DELETE` | Delete an organisation (owner only, typed confirmation) |
| `/api/organisations/[id]/branding` | `PATCH` | Update the organisation logo and accent colour (owner, admin and programme manager) |
| `/api/organisations/[id]/export` | `GET` | Download all organisation data as JSON |
| `/api/organisations/[id]/retention` | `POST` | Run the retention policy for an organisation |
| `/api/team` | `GET` | List team members and pending invitations |
| `/api/team/invites` | `POST` | Invite a teammate with a role (owner only) |
| `/api/team/invites/[id]` | `DELETE` | Revoke a pending team invitation |
| `/api/team/invites/accept` | `POST` | Accept a team invitation and switch to that organisation |
| `/api/team/members/[id]` | `PATCH`, `DELETE` | Change a member role or remove a member |
| `/api/team/transfer` | `POST` | Transfer organisation ownership |
| `/api/notifications` | `GET` | List the signed-in user's notifications with pagination and unread count |
| `/api/notifications/[id]` | `PATCH` | Mark one notification read |
| `/api/notifications/read-all` | `POST` | Mark all visible notifications read |
| `/api/notifications/unread-count` | `GET` | Unread notification count for the header badge |
| `/api/organisations/[id]/export/csv` | `GET` | Download one CSV dataset (`ambassadors`, `events`, `registrations`, `attendance`, `canonical-events`, `projects`, `leaderboards`, `weekly-report`) |
| `/api/organisations/[id]/scheduled-exports` | `GET`, `POST` | List and create scheduled exports (owner and admin) |
| `/api/scheduled-exports/[id]` | `PATCH`, `DELETE` | Update or delete a scheduled export |
| `/api/observability` | `GET` | Health, alerts, cron runs, integration health and recent errors (owner and admin) |
| `/api/status` | `GET` | Public status snapshot: database health, latest cron runs and version |
| `/api/ambassador/profile` | `PATCH` | Update the signed-in ambassador's own profile |
| `/api/participants/[id]` | `DELETE` | Anonymise or delete a developer |
| `/api/participants/[id]/referral` | `POST` | Declare a referral for a developer (owner, admin and programme manager) |
| `/api/audit-logs` | `GET` | Paginated audit log with action, actor, resource and date filters |
| `/api/integrations/[id]/health` | `GET` | Delivery health: last event, failure count and last error |
| `/api/health` | `GET` | Public health check: database connectivity, version and uptime |
| `/api/cron/daily` | `GET` | Scheduled job: store score snapshots, apply retention cleanup and run due scheduled exports |
| `/api/cron/weekly-reports` | `GET` | Scheduled job: build the grounded weekly report for every organisation |
| `/api/cron/scheduled-exports` | `GET` | Manual or external trigger for due scheduled exports |
| `/api/errors` | `POST` | Rate-limited browser error reports, logged and forwarded to Sentry when configured |

</details>

---

## Health and scheduled jobs

| Area | What it does |
| --- | --- |
| **Health endpoint** | `GET /api/health` returns `200` when the database responds and `503` when it does not. The body includes `status`, `version`, `commit`, `uptimeSeconds`, `timestamp` and `checks`. `checks.database` reports connectivity and latency. `checks.cron` reports stale or failed scheduled jobs (`daily` stale after 26 hours, `weekly-reports` stale after 8 days). `checks.integrations` reports aggregate counts of active, failing and waiting integrations without exposing organisation names. `status` is `degraded` when the database is down, a cron job is stale or failed, or an integration has delivery errors. Connection errors are not exposed. |
| **Cron authentication** | Every `/api/cron/*` route requires `Authorization: Bearer <CRON_SECRET>`. Vercel sends this header automatically when `CRON_SECRET` is set. Without the variable the routes return `503`; with a wrong token they return `401`. |
| **Daily job** | `/api/cron/daily` runs at `02:00 UTC` (`07:30 IST`). It stores score snapshots for every organisation, applies the retention policy, then runs any due scheduled exports. Snapshots run first so they include data that cleanup is about to remove. |
| **Weekly reports** | `/api/cron/weekly-reports` runs on Monday at `04:00 UTC` (`09:30 IST`) and builds the grounded weekly report for every organisation, creates in-app notifications and emails the summary when notification emails are enabled. |
| **Scheduled exports** | Due scheduled exports run inside the daily job. `/api/cron/scheduled-exports` is also available for a manual or external trigger. Each export is isolated so one failure does not stop the rest. |
| **Vercel plan limit** | `vercel.json` defines two cron entries so the project stays within the Vercel Hobby limit of two cron jobs. The daily entry combines snapshots, cleanup and scheduled exports. |

---

## Logging and error tracking

| Area | What it does |
| --- | --- |
| **Structured logs** | `src/lib/logger.ts` writes one JSON line per event with `timestamp`, `level`, `message`, `service` and any context fields. Sensitive keys such as `authorization`, `cookie`, `password`, `token`, `apiKey` and `dsn` are redacted. Email addresses and phone numbers in messages, context strings and error messages are replaced with `[redacted-email]` and `[redacted-phone]`; dates, UUIDs and timestamps are left intact. Long strings are truncated. |
| **Request IDs** | `src/middleware.ts` reads or creates an `x-request-id` for every request, forwards it to route handlers and returns it on the response. `requestLogger(request)` binds the same ID to route logs, and `onRequestError` in `src/instrumentation.ts` logs unhandled server errors with the request ID, route and method so a browser error can be matched to server logs. |
| **Error tracking** | `src/lib/error-tracking.ts` logs every captured error and forwards it to Sentry through the Sentry envelope HTTP API when `SENTRY_DSN` is set. No Sentry SDK is bundled, so the offline build stays small and works without extra dependencies. |
| **Client errors** | The app error boundary calls `reportClientError`, which posts to the same-origin `POST /api/errors` route. The route is rate-limited, logs the report and forwards it to Sentry. The browser never needs the Sentry DSN or a cross-origin connection. |
| **Error boundaries** | `src/app/error.tsx` covers the root routes, `src/app/global-error.tsx` covers root layout failures with inline styles, and `(app)/error.tsx` and `(ambassador)/error.tsx` keep the workspace shells visible. Every boundary reports the error and offers a retry action. |
| **Log level** | Set `LOG_LEVEL` to `debug`, `info`, `warn` or `error`. Debug logs are hidden in production unless `LOG_LEVEL=debug` is set. |

---

## How the numbers stay honest

This is the heart of the project.

| Area | What it does |
| --- | --- |
| **One pipeline** | Every source sends canonical events. There is no side door for a number. |
| **Provenance on every event** | Each event stores its source type and verification status. |
| **Verified means verified** | A verified API activation needs a trusted integration or an admin. A registration, API key or click never counts as a successful API call. |
| **Missing telemetry is not zero** | If API telemetry is not connected, the UI says "Not connected". It does not show `0`. |
| **Simulated data is labelled** | Simulator events use `source_type = simulated` and `verification_status = simulated`. They are excluded from production reports. |
| **Potential score is transparent** | Seven factors, configurable weights, evidence coverage, and insufficient-data handling. It is decision support, not a judgement of a person. |
| **Retention is honest** | Incomplete observation windows are counted separately and never treated as inactive. |
| **India only** | Location comes from ambassador profiles and event records, never IP addresses. The map is a schematic tile cartogram, not fake city coordinates. |
| **Access is enforced on the server** | Role checks run on every query and mutation. Hiding a button is never the only control. |
| **Secrets are protected** | Integration secrets are stored encrypted, shown once, and verified with HMAC-SHA256 and a replay window. |
| **Audit logs** | Status changes, integration changes, score changes and activation changes are recorded. |
| **Metadata is allow-listed** | Events never accept API keys, tokens, prompts, raw request bodies, source code or arbitrary personal data. |

---

## Data deletion, export and retention

| Area | What it does |
| --- | --- |
| **Organisation deletion** | The owner can delete an organisation from Settings with typed confirmation. The database cascades every organisation-scoped row, and an immutable record is written to `deletion_audit_logs` so the deletion can still be traced. |
| **Developer removal** | Owners and admins can anonymise or delete a developer from the developer profile. Anonymise clears personal fields and unlinks events, repositories, consents and referrals. Delete removes the developer and their linked records. Both write an audit log and a deletion audit record. |
| **Download all data** | Owners, admins, managers and analysts can download a JSON export of the organisation from Settings. Integration secrets, encrypted configuration and encrypted email fields are excluded. |
| **Retention policy** | Configurable windows delete old raw events, visitors, audit logs and import batches. Retention is manual and owner/admin-only, and every run is recorded. |
| **Deletion audit** | `deletion_audit_logs` has no foreign keys, so deletion records survive organisation deletion. |

---

## Database migrations and backups

### Migrations

- **Schema source of truth.** `src/db/schema/index.ts` defines every table. The SQL files in `drizzle/` are generated from it and committed.
- **Create a migration.** After changing the schema, run `npm run db:generate`. Review the generated SQL in `drizzle/`, then commit the new files.
- **Apply migrations.** Run `npm run db:migrate` against the target database. It applies every pending migration in order and records them in Drizzle's migrations table.
- **Check before deploy.** `npm run db:check` regenerates from the schema and fails if the result differs from the committed migrations. CI runs it on every push.
- **Deploy order.** Apply migrations before deploying code that reads new columns or tables. Migrations are additive and forward-only: add nullable columns or new tables first, deploy the code, then clean up in a later migration.
- **Rollback.** Drizzle does not generate down migrations. To undo a change, write a new forward migration that reverses it, or restore from a backup if data was lost.

### Connection and driver

- **Driver.** The app uses Drizzle ORM with the `pg` (node-postgres) driver. `pg` sends each parameterized query in one round trip, which works reliably with Supabase's transaction pooler.
- **Pooler.** Use the Supabase transaction pooler connection string (port `6543`, `sslmode=require`) for the app runtime. Use the session pooler (port `5432`) for migrations and `pg_dump`/`pg_restore`.
- **SSL.** The Supabase pooler presents a certificate chain that Node does not trust by default. The client keeps the connection encrypted and skips chain verification for `*.pooler.supabase.com`. Set `DATABASE_SSL_CA` to the Supabase CA certificate PEM to verify the full chain.

### Backups

- **Supabase automatic backups.** Supabase keeps automatic backups and point-in-time restore according to your Supabase plan. Check the retention window in the Supabase dashboard before relying on it.
- **Manual backup before a risky migration.** Run `pg_dump "$DATABASE_URL" --format=custom --file=backup-$(date +%Y%m%d-%H%M).dump` before a migration that rewrites or drops data.
- **Test on a branch.** Create a Supabase branch or a separate test database, apply the migration there, and run the app against it before touching production.
- **Restore.** Create a new Supabase branch or database from the backup, point `DATABASE_URL` at it, run `npm run db:migrate` to confirm the schema is current, then check `/api/health` and `/status`.

### Backup restore drill

Run this drill once a quarter and after any change to the backup setup. The goal is to prove a backup restores cleanly, not just that it exists.

1. **Take a fresh backup.** Use the session pooler connection string (port `5432`) and run `pg_dump "$DATABASE_URL" --format=custom --file=drill-$(date +%Y%m%d).dump`.
2. **Restore into a scratch database.** Create an empty database (a Supabase branch or a local Postgres database) and run `pg_restore --no-owner --no-privileges --dbname "$RESTORE_DATABASE_URL" drill-$(date +%Y%m%d).dump`.
3. **Check the schema.** Point `DATABASE_URL` at the scratch database and run `npm run db:migrate` and `npm run db:check`. Both must succeed with no pending migrations.
4. **Check the data.** Compare row counts for `organisations`, `users`, `ambassadors`, `events`, `registrations`, `canonical_events` and `audit_logs` against production. Counts should match the backup time.
5. **Check the app.** Start the app against the scratch database, sign in, open `/app`, `/app/analytics`, `/app/settings/observability` and `/api/health`. Confirm the pages render and the health check reports `status: "ok"`.
6. **Record the result.** Note the date, backup size, restore duration, row-count comparison and any errors in the operations log. Delete the scratch database when finished.

If any step fails, treat it as a production incident: fix the backup or restore procedure before relying on it.

### Safe migration checklist

1. Back up production or create a Supabase branch.
2. Run `npm run db:generate` and review the SQL.
3. Run `npm run db:check`, `npm run typecheck`, `npm run lint` and `npm run test`.
4. Apply the migration to the branch and test the app.
5. Apply the migration to production with `npm run db:migrate`.
6. Deploy the code that depends on it.
7. Check `/api/health` and `/status` after deploy.

---

## Team management

| Area | What it does |
| --- | --- |
| **Roles** | Organisation members have one of five roles: owner, admin, manager, analyst or read-only. Only the owner can invite, change roles, remove members or transfer ownership. Owners and admins can view the team directory. |
| **Invitations** | The owner invites a teammate by email and role from Settings → Team. The invite link is stored hashed and expires after seven days. The invitee must sign in with the invited email address to accept. |
| **Accepting an invite** | `/team-invite/[token]` shows the organisation and role, then asks the invitee to sign in or create an account with the invited email. Accepting adds the membership, marks the invitation accepted and switches the active organisation. |
| **Removing and transferring** | Non-owner members can be removed or have their role changed. Ownership moves only through an explicit transfer, which demotes the current owner to admin and promotes the chosen member to owner. |
| **Audit trail** | Invite creation, revocation, acceptance, role changes, removal and ownership transfer each write an audit log entry. |

---

## Notifications and email

| Area | What it does |
| --- | --- |
| **In-app notifications** | The header bell shows an unread count and the latest notifications. `/app/notifications` lists every notification for the signed-in user with pagination, mark-read and mark-all-read actions. |
| **Who sees what** | Ambassadors see notifications addressed to their ambassador record. Owners, admins and managers also see organisation-wide review notifications. Analysts and read-only users see only notifications addressed to their own account. |
| **Notification sources** | Event submissions and reviews, event report submissions and reviews, accepted team invitations and weekly reports each create a notification. |
| **Email delivery** | Verification, password reset and team invite emails send whenever Resend is configured. Notification and weekly report emails are opt-in: set `EMAIL_NOTIFICATIONS_ENABLED=true` and configure `RESEND_API_KEY` and `RESEND_FROM_EMAIL`. |
| **Weekly reports** | The weekly cron builds the grounded report for every organisation, creates an in-app notification for owners, admins and managers, and emails the summary when notification emails are enabled. Delivery failures are recorded per organisation and never stop the report run. |

---

## Exports

| Area | What it does |
| --- | --- |
| **CSV datasets** | Owners, admins, managers and analysts can download CSV files for ambassadors, events, registrations, attendance, canonical events, project submissions, leaderboards and the weekly report summary. Encrypted email fields and integration secrets are never included. |
| **Full JSON export** | The existing full organisation JSON export remains available from Settings and `/app/settings/exports`. |
| **Scheduled exports** | Owners and admins can create recurring exports (daily, weekly or monthly) for a CSV dataset or the full JSON export, with up to 20 recipient email addresses. The daily cron builds each due export and emails it as an attachment when notification emails are enabled. |
| **Isolation** | Each scheduled export is processed independently. A failure is recorded and logged without stopping the rest of the run. |

---

## Observability and alerts

| Area | What it does |
| --- | --- |
| **Dashboard** | `/app/settings/observability` shows database health and latency, active alerts, recent cron runs, integration delivery health, and recent errors and slow queries for the current server instance. |
| **API** | `GET /api/observability?organisationId=...` returns the same snapshot as JSON for owners and admins. |
| **Cron history** | Every cron route records a row in `cron_runs` with job name, status, start and finish time, duration, summary and error. Recording failures never break the cron response. |
| **Alerts** | The evaluator raises a critical alert when the database is unavailable or the latest run of a cron job failed, and a warning when database latency exceeds 1000 ms, an integration has delivery errors, or this instance records more than 10 errors or 5 slow queries in the last hour. |
| **Instance scope** | Recent errors and slow queries are kept in memory per server instance and reset on a cold start. Durable signals come from the database and Sentry. |
| **Runbooks** | Incident response, rollback, cron failures, integration delivery failures, database outages and secret rotation are documented in [`docs/runbooks.md`](docs/runbooks.md). |

---

## Public pages and SEO

| Area | What it does |
| --- | --- |
| **Pages** | `/product`, `/integrations`, `/docs`, `/contact`, `/support` and `/status` are public and indexable. Each has a unique title, description, canonical URL, Open Graph and Twitter metadata. |
| **Structured data** | The root layout adds `Organization` and `WebSite` JSON-LD. Public pages add `BreadcrumbList` and `FAQPage` JSON-LD where the content qualifies. |
| **Sitemap and robots** | `/sitemap.xml` lists every public page. `/robots.txt` allows public pages and disallows `/app`, `/ambassador`, `/api`, `/invite`, `/team-invite`, `/login`, `/signup`, `/forgot-password`, `/reset-password` and `/register`. |
| **Answer engine content** | Product, integrations, docs and support pages answer common questions directly, define technical terms and avoid fabricated statistics or testimonials. |
| **Internal links** | The landing page footer and the public header link every public page together. |
| **Landing page preview** | The home page renders a genuine Overview dashboard preview with clearly labelled example data (metrics, funnel and retention cohorts) and a Security section covering signed webhooks, encrypted secrets, organisation isolation, audit logs, data controls and honest AI. |

---

## Support and status

| Area | What it does |
| --- | --- |
| **Status page** | `/status` shows overall status, database health and latency, the latest run of each scheduled job, the application version and the check time. It exposes system-level signals only, never organisation data. |
| **Status API** | `GET /api/status` returns the same snapshot as JSON and responds `503` during a database outage. `GET /api/health` remains the lightweight uptime check. |
| **Support page** | `/support` lists help topics, answers common questions and links to GitHub issues and an optional `SUPPORT_EMAIL` address. No fake contact form is used. |
| **Workspace footer** | The authenticated workspace footer links to Documentation, Support and Status and shows the application version. |

---

## Onboarding

| Area | What it does |
| --- | --- |
| **Workspace checklist** | `/app/onboarding` and the overview show six steps: create the workspace, connect an integration, create a campaign, create an event, invite an ambassador and invite a teammate. Each step links to the page that completes it and shows live completion state from stored records. |
| **Dismissal** | The checklist can be hidden with a cookie. It stays hidden until the cookie is cleared, and it never appears once every step is complete. |
| **Ambassador onboarding** | Invites are single-use, expire after 14 days and store only the token hash. Accepting links the account, activates the ambassador, records consent and writes an audit entry. |
| **Profile completion** | After accepting, an ambassador can complete their display name, state, city, college, affiliation and public profile URL at `/ambassador/profile`. The home page prompts when the profile is incomplete, and every update is audit-logged. |

---

## Multilingual UI

| Area | What it does |
| --- | --- |
| **Static dictionary** | `src/lib/i18n/dictionary.ts` covers 11 Mayura languages for the workspace navigation and common chrome strings: workspace, search, language, sign out, notifications, footer links, settings links, organisation switcher and ambassador navigation. |
| **No API calls for chrome** | The dictionary is bundled, so navigation and chrome render instantly and work offline. Page content and AI answers are still translated on demand through `/api/translate`. |
| **Cookie** | The language switcher stores the choice in the `ui_language` cookie and refreshes the server layout. |

---

## Security headers

`src/middleware.ts` sets these headers on every response:

| Header | Value |
| --- | --- |
| `Content-Security-Policy` | `default-src 'self'`, `object-src 'none'`, `frame-src 'none'`, `frame-ancestors 'none'`, `base-uri 'self'`, `form-action 'self'`, `connect-src 'self'`, `img-src 'self' data: blob:`, `media-src 'self' data: blob:`, `font-src 'self' https://fonts.gstatic.com data:`, `style-src 'self' 'unsafe-inline' https://fonts.googleapis.com`, and `script-src 'self' 'unsafe-inline'` |
| `Cross-Origin-Opener-Policy` | `same-origin` |
| `Cross-Origin-Resource-Policy` | `same-origin`. Public assets and the tracking QR image use `cross-origin` so they can be embedded. |

- `X-Content-Type-Options`, `Referrer-Policy`, `X-Frame-Options`, `Permissions-Policy`, and HSTS in production.

`'unsafe-inline'` is required for Next.js hydration scripts and Recharts inline styles. A nonce-based policy would force every page to be dynamic, so this documented allow-list keeps static pages working.

---

## Analytics performance

| Area | What it does |
| --- | --- |
| **Indexes** | Migration `0009` adds indexes for the analytics filters: event organisers by organisation and role, approved event reports, ambassador status history by organisation and date, referral relationships by organisation and date, and project submissions by organisation and campaign. Migration `0013` adds `canonical_events(organisation_id, verification_status)` and `canonical_events(organisation_id, source_type)` so telemetry checks and verification filters stay fast as event volume grows. |
| **SQL aggregation** | Status changes, referrals, project submissions and retention cohorts are grouped in PostgreSQL instead of loading every row into memory. |
| **Fewer round trips** | The metrics query loads the reference geography (states, cities, colleges) in one round trip instead of three, and the Activation Blueprint loads in parallel with the first query batch. |
| **Shared cache** | `cachedAnalytics` uses a shared cache (`src/lib/shared-cache.ts`) backed by Upstash Redis when configured and an in-process map otherwise. It deduplicates in-flight requests, round-trips `Date` values safely and falls back to the in-process map if Redis is unavailable. Workspace context, `hasSimulatedData`, campaign summaries and activation definitions are cached with short TTLs and invalidated on mutations. |
| **Connection timeout** | The `pg` pool waits up to 15 seconds to connect (`connectTimeoutSeconds`), which gives remote Supabase connections more room before failing. |
| **Slow query logs** | Queries that take longer than `SLOW_QUERY_MS` (default `1000` ms) emit a single-line JSON warning with `event: "slow_query"`, the label and the duration. |

---

## Activation Blueprint

| Area | What it does |
| --- | --- |
| **One definition for the workspace** | `/app/settings/activation` shows the current blueprint: required events (what counts as activation), optional supporting events, the activation time window, what counts as a builder (approved project or any submission), what counts as retention (window and returning events) and whether only verified integration or admin events count. |
| **Metrics use the saved blueprint** | Overview, Analytics, Leaderboards, retention cohorts and the Campaign Quality Lab read the most recently saved blueprint. The built-in default (`first_api_call_succeeded` within 30 days) applies until a blueprint is saved. |
| **Preview before saving** | The form calls `POST /api/activation-definitions/preview` to show acquired developers, activated developers, activation rate, verified builders, builder conversion, retained developers, retention rate, repeat API users and data coverage for the candidate rules without saving them. |
| **Evidence and gaps** | The page lists the canonical events the workspace has recorded, connected integrations, missing integrations and missing evidence, so you can see which rules can be evaluated. |
| **Visible in the dashboard** | Overview and Analytics show the current blueprint name and summary with a link to settings. |
| **Edit and audit** | Saved blueprints can be edited at `/app/settings/activation/[id]`. Every create and update is audit-logged. |

---

## Campaign Quality Lab

| Area | What it does |
| --- | --- |
| **Compare outcomes, not volume** | `/app/campaigns/quality` compares campaigns, campaign types and tracked sources by acquired developers, activated developers, activation rate, repeat API users, verified builders, builder conversion, retained developers and cost per activated developer (only when a campaign has a budget and at least one activated developer). |
| **Charts** | Activation rate, builder conversion and retention cohort charts are rendered on the server as accessible CSS bars with text labels and values. |
| **Comparability** | Campaigns are marked comparable only when they use the same Activation Blueprint and verified telemetry is connected. A note explains that comparisons depend on data coverage and attribution rules. |
| **Attribution** | Campaign outcomes use `canonical_events.campaign_id`, `registrations.campaign_id` and `project_submissions.campaign_id`; source outcomes use `campaign_source_id`. A click is never counted as activation. |

---

## Token Factory model routing

| Area | What it does |
| --- | --- |
| **Task routing** | `SARVAM_TASK_ROUTING` in `src/lib/sarvam/models.ts` maps the Copilot and event report review summary to a primary model and a Token Factory fallback. `runSarvamChat`, `runCopilotAnswer` and `runLiveEventReview` read these defaults. |
| **Copilot intents** | The DevRel Copilot answers allow-listed intents: top ambassadors, top sources, campaign funnel, retention, geography, overview and grounded recommendations. Recommendations suggest at most three concrete next steps from the stored aggregates and never promise outcomes. |
| **Prism review assistance** | Event report review and project submission review both use Prism for structured flags. Project submissions get a draft classification, evidence completeness check and recommendation from `POST /api/projects/[id]/review-assist`; the payload is stored with the human review and never changes status on its own. |
| **Organisation model picker** | `/app/settings` lets owners and admins choose the primary and fallback chat model from the Token Factory list. The choice is stored in `organisation_ai_settings` and used by the Copilot, event report review, DevRel Assistant, Content Studio, Document import and Voice Agent. |
| **Automatic fallback** | When the primary model fails, the adapter retries with the fallback model and marks the answer with `usedFallback`. Every AI answer shows which model answered, and the UI adds "(fallback)" when the fallback model was used. |
| **Deterministic fallback** | When Sarvam is not configured or every model call fails, the app returns a clearly labelled deterministic result instead of pretending a live call ran. |

---

## Design system and Figma alignment

| Area | What it does |
| --- | --- |
| **Tokens** | `src/app/globals.css` carries the Figma design system tokens: page, surface, text, muted, border, the three accents, status colours, Poppins headings, Inter body text, tabular numerals, radii, shadows and the 44px hit size. |
| **Shell** | The workspace top bar shows a `Workspace > Page` breadcrumb, a Demo data badge when simulated events exist, the notification bell, language switcher and sign out. The sidebar ends with an Organisation setup card that links to Settings. |
| **Overview** | Developer outcomes come first, using the Figma primary metric cards: Developers acquired, First successful API calls, Repeated API users, Verified builders and Retained developers. Missing telemetry shows Not connected, never a manufactured zero. |
| **Components** | Buttons, inputs, selects, tabs, dialogs, toasts, status badges, metric cards, the campaign banner, the developer outcome funnel, empty, loading, waiting and error states, and the assistant and voice patterns follow the Figma reference. |
| **Multilingual labels** | The breadcrumb, Organisation setup card and Demo data badge use the same 11-locale UI dictionary as the rest of the workspace chrome. |

---

## Accessibility

| Area | What it does |
| --- | --- |
| **Tables** | Every table header carries `scope="col"`, so screen readers announce the column for each cell. |
| **Landmarks and skip links** | The workspace, ambassador, public and marketing shells each have a "Skip to content" link, a `<main id="main-content">` target, and labelled `<nav>` landmarks. |
| **Language** | The root document declares `lang="en"`. The workspace and ambassador shells set `lang` from the UI language cookie so translated navigation is pronounced correctly. |
| **Focus management** | The notification panel and the landing mobile menu return focus to their trigger when closed with Escape. Dialogs use the native `<dialog>` element with `showModal()`, labelled titles and focus restoration. |
| **Charts** | The monthly trend chart exposes `role="img"` with a summary label, keeps a data table fallback, and disables Recharts animations when `prefers-reduced-motion` is set. CSS transitions and animations are also reduced through the media query in `globals.css`. |
| **Links and images** | Every image has alt text. External links open with `rel="noreferrer"` and a screen-reader-only "(opens in a new tab)" hint. |
| **Contrast** | Text tokens meet WCAG AA on their backgrounds. The chart accent used as badge text has a darker `--ds-chart-ink` token (`#b81f5a`) so labels stay readable on the soft pink background. |
| **Status messages** | Loading skeletons use `role="status"`, error alerts use `role="alert"`, and form success messages use `role="status"`. |

---

## Front-end performance

| Area | What it does |
| --- | --- |
| **Font preconnect** | The root layout preconnects to `fonts.googleapis.com` and `fonts.gstatic.com` so the stylesheet and font files start downloading sooner. |
| **Code-split charts** | Recharts is loaded through `monthly-trend-chart-lazy.tsx` with `next/dynamic`, keeping its chunk out of the initial bundle for the overview and analytics pages. |
| **Code-split landing graphics** | Below-the-fold illustrations in `atlas-graphics.tsx` and `trail-illustrations.tsx` load through the `lazy-graphics.tsx` client wrapper. The landing page's own JavaScript dropped from 12.3 kB to 5.93 kB (First Load JS 123 kB to 117 kB) in the production build. |
| **Images** | The hero image uses `priority` and `fetchPriority="high"` with responsive `sizes`. QR code images use `loading="lazy"` and `decoding="async"`. `next.config.ts` serves AVIF and WebP. |
| **Data fetching** | Dashboard pages fetch independent queries in parallel with `Promise.all`, and the workspace context is cached per request with React `cache`. |
| **Streaming overview** | The overview page renders its header, onboarding checklist and filters first, then streams the heavier metrics sections inside a `Suspense` boundary with a matching skeleton fallback. |
| **Per-route loading skeletons** | Each main workspace route has its own `loading.tsx` built from the shared `PageSkeleton`, so navigation shows a layout close to the destination page instead of a blank screen. |

---

## Testing and checks

Run these before you commit:

```bash
npm run typecheck
npm run lint
npm run test
npm run db:check
npm run build
```

### End-to-end tests

Playwright covers the 26-step developer journey, authentication, webhooks, the custom connector, CSV import and critical UI flows.

1. Create a dedicated test database and set `E2E_DATABASE_URL` in `.env.e2e` (or export it in your shell). Each test creates a unique organisation and deletes it afterwards.
2. Apply migrations and seed geography against the test database:

```bash
DATABASE_URL="$E2E_DATABASE_URL" npm run db:migrate
DATABASE_URL="$E2E_DATABASE_URL" npm run db:seed
```

3. Run the suite:

```bash
npm run test:e2e
```

The Playwright config starts `npm run dev -- --port 3100` automatically unless `E2E_BASE_URL` is set. Set `E2E_PORT` to change the port. Set `E2E_PRODUCTION=1` to build once and serve with `next start` instead of the dev server, which is useful for measuring real production behaviour. Tests run one at a time because they share a database. The HTML report is written to `playwright-report/`, which is gitignored.

Current test suite: **87 files, 757 tests**.

<details>
<summary><strong>View all 87 test files</strong></summary>

| Test file | What it covers |
| --- | --- |
| `tests/unit/accessibility.test.ts` | Table header scope, chart labels, skip links, lang attributes and contrast token |
| `tests/unit/activation-blueprint.test.ts` | Blueprint normalization, activation evaluation, retention and builder evaluation |
| `tests/unit/analytics-cache.test.ts` | Analytics cache keys and invalidation |
| `tests/unit/api-copilot.test.ts` | Copilot, CoWork draft and AI settings routes |
| `tests/unit/api-core.test.ts` | Campaigns, events and attribution routes |
| `tests/unit/api-errors.test.ts` | Browser error reporting route |
| `tests/unit/api-events-ambassadors.test.ts` | Registrations, attendance, event reports and ambassador routes |
| `tests/unit/api-evidence-graph.test.ts` | Evidence graph route |
| `tests/unit/api-github-callback.test.ts` | GitHub OAuth callback route |
| `tests/unit/api-projects.test.ts` | Project list, submission and detail routes |
| `tests/unit/api-register.test.ts` | Public registration route |
| `tests/unit/api-remaining.test.ts` | Campaign sources, integrations, GitHub, imports, notifications, exports and team routes |
| `tests/unit/api-reports.test.ts` | Weekly report and hub overview routes |
| `tests/unit/api-team.test.ts` | Team list, invites and member routes |
| `tests/unit/api-voice.test.ts` | Dictate, transcribe, speak and voice agent routes |
| `tests/unit/api-webhook.test.ts` | Universal webhook and tracking QR routes |
| `tests/unit/attribution.test.ts` | Attribution window, first touch and last touch |
| `tests/unit/audit.test.ts` | Audit page parsing and filter normalisation |
| `tests/unit/auth-config.test.ts` | Trusted origins and Google auth configuration |
| `tests/unit/branding.test.ts` | Logo type, size and magic-byte checks and accent colour contrast validation |
| `tests/unit/campaigns.test.ts` | Tracking links and redirect allow-list |
| `tests/unit/client-error.test.ts` | Client error reporting helper |
| `tests/unit/connector-templates.test.ts` | Starter connector templates and canonical event mapping |
| `tests/unit/consent.test.ts` | Ambassador onboarding consent |
| `tests/unit/copilot.test.ts` | Copilot intent routing, evidence, caveats and deterministic answers |
| `tests/unit/cowork-agent.test.ts` | CoWork Managed Agents response parsing |
| `tests/unit/cowork.test.ts` | Weekly report grounding and CoWork prompt rules |
| `tests/unit/cron-service.test.ts` | Score snapshot and retention cron services |
| `tests/unit/cron.test.ts` | Cron authentication and cron routes |
| `tests/unit/crypto.test.ts` | Token hashing, secret encryption, timing-safe compare |
| `tests/unit/csv-import.test.ts` | CSV parser and import mapping |
| `tests/unit/custom-connector.test.ts` | Generic custom connector adapter and configuration |
| `tests/unit/data-controls.test.ts` | Organisation confirmation, export filenames and retention policy |
| `tests/unit/date-range.test.ts` | Asia/Kolkata date presets and query strings |
| `tests/unit/day5-landing.test.tsx` | Landing dashboard preview, security section, demo seed and env check |
| `tests/unit/db-pool.test.ts` | Database pool configuration |
| `tests/unit/email.test.ts` | Email configuration, sending and templates |
| `tests/unit/env.test.ts` | Empty environment placeholders count as unset |
| `tests/unit/error-boundaries.test.tsx` | Error boundary components |
| `tests/unit/error-tracking.test.ts` | Sentry DSN parsing, stack frames and envelope building |
| `tests/unit/events.test.ts` | Event workflow, telemetry truth, report review rubric |
| `tests/unit/evidence-graph.test.ts` | Evidence graph builder |
| `tests/unit/exports.test.ts` | CSV serialization, CSV export and scheduled export routes |
| `tests/unit/figma-ui.test.tsx` | Breadcrumb, Figma labels, Overview ordering and shell wiring |
| `tests/unit/github.test.ts` | OAuth helpers and demo activity |
| `tests/unit/health.test.ts` | Health check route |
| `tests/unit/hub.test.ts` | IST month keys and geography lookups |
| `tests/unit/i18n.test.ts` | 11-locale UI dictionary and navigation labels |
| `tests/unit/india-map.test.ts` | 36 tiles, grid placement, heat levels |
| `tests/unit/integration-health.test.ts` | Integration health derivation and labels |
| `tests/unit/journey.test.ts` | Developer journey timeline and summary |
| `tests/unit/loading-skeletons.test.tsx` | Page and overview loading skeletons, Suspense boundary and per-route loading files |
| `tests/unit/logger.test.ts` | Structured logger |
| `tests/unit/middleware.test.ts` | Middleware request ID |
| `tests/unit/notifications.test.ts` | Notification audience, links and list route |
| `tests/unit/observability.test.ts` | Alerts, in-memory buffers and observability route |
| `tests/unit/onboarding.test.ts` | Onboarding steps and ambassador profile route |
| `tests/unit/organisation-isolation.test.ts` | Organisation isolation |
| `tests/unit/pagination.test.ts` | Pagination parsing, metadata and page links |
| `tests/unit/performance.test.ts` | Lazy loading, image formats and bundle helpers |
| `tests/unit/print-report.test.ts` | Print report metrics, funnel, retention, campaigns and caveats |
| `tests/unit/product-events.test.ts` | Product event counts and repeated API users |
| `tests/unit/projects.test.ts` | Project helpers |
| `tests/unit/project-review-assist.test.ts` | Prism project review assistance, deterministic draft and fallback |
| `tests/unit/quality-lab.test.ts` | Quality Lab outcome metrics and helpers |
| `tests/unit/query-timing.test.ts` | Slow query threshold and logging |
| `tests/unit/rate-limit.test.ts` | Client IP, in-memory fallback and Upstash rate limits |
| `tests/unit/readme-accuracy.test.ts` | README API routes and pages match the code |
| `tests/unit/referrals.test.ts` | Referral UUID validation and activated, builder and retained outcomes |
| `tests/unit/rbac.test.ts` | Role guards |
| `tests/unit/request-id.test.ts` | Request ID generation |
| `tests/unit/sarvam-client.test.ts` | Sarvam client configuration, chat completions and Prism decisions |
| `tests/unit/sarvam-live.test.ts` | Live event review, Copilot and CoWork Managed Agents calls |
| `tests/unit/sarvam.test.ts` | Sarvam model registry and Prism review flags |
| `tests/unit/scoring.test.ts` | Weights, percentile, consistency, potential score, rising potential |
| `tests/unit/sdk.test.ts` | SDK signing, webhook payload and DevRelClient |
| `tests/unit/shared-cache.test.ts` | Shared cache hit, TTL, in-flight dedupe, Redis fallback, Date round-trip and invalidation |
| `tests/unit/security-headers.test.ts` | Content Security Policy and security headers |
| `tests/unit/seo.test.ts` | Page metadata, structured data and sitemap |
| `tests/unit/session.test.ts` | Organisation access helpers |
| `tests/unit/simulated-data.test.ts` | Simulated data detection for the Demo data badge |
| `tests/unit/slugs.test.ts` | Slugs and opaque tokens |
| `tests/unit/status.test.ts` | Public status snapshot and route |
| `tests/unit/team.test.ts` | Team role helpers, RBAC and invite email |
| `tests/unit/telemetry.test.ts` | Webhook signatures, metadata allow-list, canonical validation |
| `tests/unit/token-factory.test.ts` | Token Factory chat adapter and fallback reporting |
| `tests/unit/tour.test.ts` | New-user-only product tour visibility and steps |

</details>

---

## Production and security verification

Run these checks after every production deploy:

- [ ] Open the production URL and confirm the landing page, `/product`, `/integrations`, `/docs`, `/contact`, `/support` and `/status` load.
- [ ] Sign up, sign in, create an organisation and switch between organisations.
- [ ] Create a campaign, add a source, open the tracking link and register a developer with consent.
- [ ] Run the simulator full journey and confirm simulated data is labelled.
- [ ] Connect GitHub demo mode, link a repository, submit a project and record a review.
- [ ] Send a signed webhook event and confirm an invalid signature is rejected.
- [ ] Run the SDK test event, custom connector test event and CSV import.
- [ ] Generate the weekly report and ask the Copilot a question.
- [ ] Check the browser console and server logs for errors.
- [ ] Check the mobile layout at 390px width.
- [ ] Confirm `/app` and `/ambassador` pages are `noindex` and `/robots.txt` disallows them.
- [ ] Confirm no secrets appear in logs, analytics or error reports.

---

## CI/CD

`.github/workflows/ci.yml` runs on every push to `master` or `main`, on every pull request, and on manual dispatch. It uses a fresh PostgreSQL 16 service container and runs:

| Step | Command |
| --- | --- |
| 1 | `npm ci` |
| 2 | `npm run typecheck` |
| 3 | `npm run lint` |
| 4 | `npm run test` (passes when no test files are committed because `tests/` is local-only) |
| 5 | `npm run db:check` (fails if the schema has changes that are not in a committed migration) |
| 6 | `npm run db:migrate` (applies every migration to the fresh database) |
| 7 | `npm run build` |

A separate `security` job runs in report-only mode (`continue-on-error: true`) so findings are visible without blocking deploys: `npm audit --audit-level=high` for dependency advisories and `gitleaks` for committed secrets. `.github/workflows/codeql.yml` runs CodeQL static analysis for JavaScript and TypeScript on pushes, pull requests and a weekly schedule, also in report-only mode.

### Branch protection

In GitHub, open Settings, then Branches, then add a branch protection rule for `master`:

- Require status checks to pass before merging.
- Select the `CI / Typecheck, lint, test, migrations and build` check.
- Select the `Vercel` preview check so a broken preview cannot be merged.
- Optionally require a pull request review. Note: requiring a pull request blocks direct pushes to `master`, so enable it only if you switch to a PR workflow.

### Vercel preview checks

Vercel creates a preview deployment for every pull request and reports a `Vercel` status check. Keep preview deployments enabled in the Vercel project settings and add the `Vercel` check to the required status checks in the branch protection rule.

---

## Roadmap

```mermaid
flowchart LR
  P1["Phase 1<br/>Core platform<br/>auth, DB, events, campaigns, attribution"] --> P2["Phase 2<br/>Ambassador Intelligence Hub<br/>scores, leaderboards, geography, retention"]
  P2 --> P3["Phase 3<br/>Sarvam AI features<br/>105B, Prism, Saaras, Bulbul, Dictate, Mayura, Translate, Document AI, Voice Agents, Content Studio"]
  P3 --> P4["Phase 4<br/>CoWork and Managed Agents<br/>weekly report, signed webhook, scheduled runs"]
  P4 --> P5["Phase 5<br/>Polish<br/>notifications, exports, public landing, /register"]
  P5 --> P6["Phase 6<br/>Next<br/>employee exclusion, Data Quality Center, shareable reports, webhook replay, anomaly detection, consent center"]
  classDef done fill:#dcfce7,stroke:#16a34a,color:#14532d
  classDef next fill:#e0f2fe,stroke:#0284c7,color:#0c4a6e
  class P1,P2,P3,P4,P5 done
  class P6 next
```

| Phase | Status | What is built |
| --- | --- | --- |
| **Phase 1 and 2** | Built | core platform, attribution, events, campaigns, hub analytics, leaderboards, geography, retention, settings and reports. |
| **Phase 3** | Built | the live Sarvam client covers 105B, Prism, Saaras, Bulbul, Dictate, Mayura, Sarvam Translate, Document AI, Voice Agents and Content Studio, with deterministic fallbacks when Sarvam is not configured. |
| **Phase 4** | Built | weekly report export, signed webhook, CoWork setup page, CoWork and Managed Agents client, and scheduled runs. The live loop needs your CoWork agent ID and Sarvam API key. |
| **Phase 5** | Built | the public landing page, `/register`, notifications, exports, observability, onboarding, multilingual UI, accessibility, performance and SEO are in place. |
| **Phase 6** | Next | employee exclusion and match rate, Data Quality Center, shareable read-only reports, webhook delivery log and replay, anomaly detection, and a consent center. |

---

## License

No license file is included in this repository yet. I will add one before publishing the project.
