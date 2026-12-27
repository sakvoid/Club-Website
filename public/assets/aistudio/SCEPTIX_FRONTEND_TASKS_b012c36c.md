# SCEPTIX — Frontend implementation handbook

**Shared team contract · Eight independently owned tasks · Antigravity-ready**

Repository: https://github.com/sceptix-club/sceptix_club_website_new  
Issues: https://github.com/sceptix-club/sceptix_club_website_new/issues  
Existing website: https://www.sceptix.in  
Master specification: https://github.com/sceptix-club/sceptix_club_website_new/issues/5

## 1. Purpose and authority

Each frontend developer owns exactly one assigned issue and supplies their own design reference. This handbook defines common ground, boundaries, dependencies and acceptance criteria; it is not a fixed visual mockup. The team collectively chooses between minimal engineering and experimental editorial design, or a coherent combination. The existing website is a content and identity reference, not a requirement to reproduce its layout.

The live issue, master specification and existing repository are authoritative for technical requirements. This handbook reflects the issue scopes discussed by the team, not a fresh source-code audit. Proposed routes, filenames, button labels and defaults below must be reconciled with the repository before implementation. If requirements conflict, report the conflict rather than silently overriding them.

## 2. Website ownership and navigation

```mermaid
flowchart TD
  subgraph HOME[Homepage /]
    H[8 - Navigation] --> A[14 - Hero]
    A --> B[14 - About Sceptix]
    B --> C[13 - Technical Domains]
    C --> D[18 - Featured Projects]
    D --> E[18 - Featured Events]
    E --> F[18 - Committee Members]
    F --> G[14 - Explore More]
    G --> I[8 - Footer]
  end
  D -->|View all projects| P[15 - Projects page]
  E -->|View all events| Q[16 - Events page]
  F -->|View all members| R[17 - Members page]
  P --> S[15 - Project detail page]
  T[19 - SEO, accessibility, responsiveness, performance] -.-> HOME
  T -.-> P
  T -.-> Q
  T -.-> R
  T -.-> S
```

| Homepage owner | Section | Destination |
|---|---|---|
| #8 | Header and footer | Shared across all pages |
| #14 | Hero, About, Explore More | Approved navigation links |
| #13 | Technical domains | As specified in issue |
| #18 | Featured Projects | #15 via View all projects |
| #18 | Featured Events | #16 via View all events |
| #18 | Committee Members | #17 via View all members |
| #19 | Cross-site quality | Every page |

The three #18 buttons must navigate to their respective dedicated pages, not merely scroll within the homepage. Use actual route links. Committee Members is a homepage section owned by #18; the full Members directory belongs to #17.

## 3. Common ground — approve before parallel implementation

### Visual identity

- Choose a shared reference direction: minimal engineering (structured grids, restraint, clean type) or experimental editorial (expressive typography, asymmetry, creative motion), or an agreed hybrid.
- Previously discussed baseline: black #000000, white #FFFFFF, muted #9CA3AF, surface #1F2937, accent #4ADE80; Space Grotesk, Inter and JetBrains Mono. Confirm against issue #5 and team decisions before treating these as final.
- Agree on semantic colour tokens, type scale, spacing, container widths, breakpoints, borders, radii, icon family, focus styles and motion rules. Store them centrally; do not create competing global themes.
- Proposed defaults for discussion: 1280px content width, 16px mobile and 32px desktop gutters, 80–120px desktop section spacing, 8px card radius, 150–250ms hover transitions. These are not mandatory until approved.
- Inspiration sources: https://vercel.com/geist, https://linear.app, https://godly.website, https://skiper-ui.com, https://tailark.com, https://gsap.com/showcase/. References are inspiration, not automatic dependencies or permission to copy assets.
- Each owner may choose their own section composition, imagery, local animation and feature-specific interactions within the approved design system. Respect reduced motion, keyboard navigation and mobile usability.

### Technical and integration contract

- Expected stack from prior discussion: Astro, TypeScript, Tailwind CSS v4, GSAP and Sanity. Inspect package manifests and existing conventions first; do not migrate frameworks or add libraries without approval.
- #8 owns global tokens, layout, navigation, footer and shared UI primitives. #13 owns typed content access and fixtures. Feature owners consume these rather than recreating them.
- Proposed routes: `/`, `/projects`, `/projects/[slug]`, `/events`, `/members`. Verify actual route conventions and base path before using them.
- Suggested folders: `src/components/{ui,layout,home,projects,events,members}`, `src/layouts`, `src/pages`, `src/lib`, `src/styles`. Adapt to existing structure.
- #15, #16 and #17 own reusable ProjectCard, EventCard and MemberCard components respectively. #18 consumes these through agreed props or compact variants. Agree on interfaces early; if unavailable, use a local temporary adapter and document replacement, not a second permanent card system.
- #13 coordinates with CMS owners on types, IDs, slugs, images, dates, member roles, featured flags and optional fields. Use typed fixtures until real data is available. No direct per-page Sanity queries, fabricated production content, secrets or privileged credentials in browser code.
- One designated integrator assembles the homepage. Owners build isolated sections; do not independently rewrite `index.astro`. Agree on section exports and route ownership.
- #8 and #13 should merge a minimal usable foundation and data contract early. Others may develop against agreed interfaces while this happens. #19 reviews throughout and performs final cross-site checks.

### Git and completion rules

Use a separate branch such as `feat/17-members` from the team-approved integration branch. Inspect status before editing; preserve other contributors' changes. Never force-push, reset unrelated work, or merge without approval. Keep PRs scoped to the issue, include desktop/mobile screenshots, tests, known limitations and integration notes. Run repository-defined build, typecheck, lint and tests where available; report exact commands and results, including failures. Test empty/missing content, narrow screens, keyboard focus and reduced motion as applicable. Do not claim completion when dependencies or checks remain unresolved.

## 4. Independent task briefs

Each task below is a separate assignment. Read the common contract above and only implement the assigned task. Suggested file/component names are illustrative.

### TASK #8 — Foundation, Header & Footer

Issue: https://github.com/sceptix-club/sceptix_club_website_new/issues/8  
Suggested branch: `feat/8-foundation`

**Objective:** Build the shared visual and structural foundation; not the homepage content.

**Visual outcome:** A minimal developer-site shell with consistent navigation, footer, typography and responsive layout.

**Deliverables:** Global tokens and styles; BaseLayout; Header and Footer; mobile menu; shared Button/Link, Container and SectionHeading primitives; optional development-only design playground.

**Dependencies:** Team-approved visual direction; existing Astro setup.

**Acceptance criteria:** All pages can use the same layout and tokens; navigation works on mobile and desktop; keyboard-accessible menu and focus states; no competing global styles.

**Out of scope:** Do not implement hero, domains, featured content or dedicated pages. Coordinate route links with owners.

**Antigravity assignment:** Implement TASK #8 only, using my attached design reference and the common contract in this handbook. Follow the live issue and existing repository conventions. Report dependencies, changes and verification results.

### TASK #13 — Data Seam & Technical Domains

Issue: https://github.com/sceptix-club/sceptix_club_website_new/issues/13  
Suggested branch: `feat/13-data-domains`

**Objective:** Provide a typed content boundary and the homepage domain section.

**Visual outcome:** A clean interactive domain grid, with a mostly invisible but essential data layer behind it.

**Deliverables:** Typed project/event/member/domain contracts; shared content access functions; fixtures; domain cards and section; documented loading/error/empty behavior where applicable.

**Dependencies:** CMS schema owners and #8 tokens; agree on field names with #15–18.

**Acceptance criteria:** Other owners can import stable typed fixtures/accessors; domain cards render responsively; missing optional fields handled; no duplicate page-level CMS queries.

**Out of scope:** Do not own CMS backend schema changes or other feature pages without approval.

**Antigravity assignment:** Implement TASK #13 only, using my attached design reference and the common contract in this handbook. Follow the live issue and existing repository conventions. Report dependencies, changes and verification results.

### TASK #14 — Hero, About & Explore More

Issue: https://github.com/sceptix-club/sceptix_club_website_new/issues/14  
Suggested branch: `feat/14-home-narrative`

**Objective:** Own the homepage narrative and first impression.

**Visual outcome:** Expressive hero, logo animation, editorial About section and creative navigation links.

**Deliverables:** Hero, About and ExploreMore section components; preserve required logo animation; accessible calls to action; responsive visual composition and motion.

**Dependencies:** #8 layout/tokens; agreed homepage section slots and route map.

**Acceptance criteria:** Three sections render independently; links work; content remains readable without animation; reduced motion respected; mobile layout and performance checked.

**Out of scope:** Do not implement header/footer, domain cards, featured projects/events or committee members.

**Antigravity assignment:** Implement TASK #14 only, using my attached design reference and the common contract in this handbook. Follow the live issue and existing repository conventions. Report dependencies, changes and verification results.

### TASK #15 — Projects Listing & Details

Issue: https://github.com/sceptix-club/sceptix_club_website_new/issues/15  
Suggested branch: `feat/15-projects`

**Objective:** Own the full projects experience and reusable project presentation.

**Visual outcome:** A project showcase grid leading to individual editorial project case studies.

**Deliverables:** Projects listing route; project detail route; reusable ProjectCard with agreed compact variant; images, descriptions, stack and available repository/demo links; empty and unknown-slug handling.

**Dependencies:** #8 layout; #13 project data; #18 agrees card props and destination route.

**Acceptance criteria:** Listing and detail navigation work; invalid slug handled appropriately; #18 can import card; links and optional fields handled; responsive layout.

**Out of scope:** Do not build homepage featured section; #18 owns its button and placement.

**Antigravity assignment:** Implement TASK #15 only, using my attached design reference and the common contract in this handbook. Follow the live issue and existing repository conventions. Report dependencies, changes and verification results.

### TASK #16 — Events & Filters

Issue: https://github.com/sceptix-club/sceptix_club_website_new/issues/16  
Suggested branch: `feat/16-events`

**Objective:** Own the full events listing and filtering experience.

**Visual outcome:** An editorial event archive with upcoming/past event cards and useful filters.

**Deliverables:** Events route; reusable EventCard; upcoming/past presentation and issue-required filters; dates, posters, descriptions and available registration links; empty/filter states.

**Dependencies:** #8 layout; #13 event data and date semantics; #18 agrees card props and route.

**Acceptance criteria:** Filters work and can be cleared; dates and status use agreed timezone/rules; no-result state is clear; #18 can reuse card; links work.

**Out of scope:** Do not implement homepage featured events or backend registration workflows unless explicitly required.

**Antigravity assignment:** Implement TASK #16 only, using my attached design reference and the common contract in this handbook. Follow the live issue and existing repository conventions. Report dependencies, changes and verification results.

### TASK #17 — Members Directory

Issue: https://github.com/sceptix-club/sceptix_club_website_new/issues/17  
Suggested branch: `feat/17-members`

**Objective:** Own the dedicated full members page, not the homepage Committee Members section.

**Visual outcome:** A polished directory with portraits, names, roles and domain/group information.

**Deliverables:** Members route; reusable MemberCard; grouping and any search/filter explicitly required by issue; optional social links; image fallback; responsive grid or approved editorial layout.

**Dependencies:** #8 layout; #13 member data; #18 agrees compact card props and route.

**Acceptance criteria:** Full directory renders from typed data; missing photo/role/social link handled; accessible links and image descriptions; #18 can reuse MemberCard; View all members from #18 resolves to this route.

**Out of scope:** Do not build the homepage Committee Members section, modify global theme, or add unapproved member data.

**Antigravity assignment:** Implement TASK #17 only, using my attached design reference and the common contract in this handbook. Follow the live issue and existing repository conventions. Report dependencies, changes and verification results.

### TASK #18 — Featured Projects, Events & Committee Members

Issue: https://github.com/sceptix-club/sceptix_club_website_new/issues/18  
Suggested branch: `feat/18-featured-home`

**Objective:** Own all three homepage preview sections and their navigation buttons.

**Visual outcome:** Three cohesive homepage previews that lead visitors into the dedicated content pages.

**Deliverables:** FeaturedProjects, FeaturedEvents and CommitteeMembers sections; consume shared card components and typed featured/committee data; three buttons linking to #15, #16 and #17 respectively; empty-state policy agreed with team.

**Dependencies:** #8 layout; #13 data; #15 ProjectCard, #16 EventCard, #17 MemberCard; integrator assembles homepage.

**Acceptance criteria:** All three sections render; committee selection follows agreed data rather than showing arbitrary members; buttons reach correct dedicated pages; cards match dedicated page identity; no duplicate permanent card implementations.

**Out of scope:** Do not implement the dedicated pages or take over their routes. Do not label Committee Members as the full directory.

**Antigravity assignment:** Implement TASK #18 only, using my attached design reference and the common contract in this handbook. Follow the live issue and existing repository conventions. Report dependencies, changes and verification results.

### TASK #19 — SEO, Accessibility, Responsiveness & Performance

Issue: https://github.com/sceptix-club/sceptix_club_website_new/issues/19  
Suggested branch: `feat/19-quality`

**Objective:** Own cross-site quality assurance and agreed fixes.

**Visual outcome:** A fast, accessible, responsive website with correct search and social metadata.

**Deliverables:** Audit all routes; metadata and canonical/social tags per specification; keyboard/focus and contrast checks; responsive checks; image and script optimisation; Lighthouse or equivalent reports; documented fixes.

**Dependencies:** All feature owners; coordinate shared-layout changes with #8 and local fixes with respective owners.

**Acceptance criteria:** Report before/after measurements under comparable conditions; verify build and routes; test 320/375/768/1024/1440px as proposed; document remaining issues; avoid unsupported score guarantees.

**Out of scope:** Do not redesign other owners’ pages or introduce broad refactors without approval.

**Antigravity assignment:** Implement TASK #19 only, using my attached design reference and the common contract in this handbook. Follow the live issue and existing repository conventions. Report dependencies, changes and verification results.

## 5. Copy-paste prompt for Antigravity

Attach this handbook and your chosen design screenshot/reference to Antigravity, open the repository, and replace the issue number below. Each developer uses the same prompt with their own task number.

```text
I am assigned frontend issue #17 in the Sceptix website repository.
The attached design is my intended visual direction for my assigned feature.
Read SCEPTIX_FRONTEND_TASKS.md, especially the common contract and TASK #17.
Read the live GitHub issue, master specification #5, existing AGENTS.md (if any),
package manifest, route structure and relevant shared components.

Implement only my assigned issue. Adapt my design to the team-approved tokens,
layout, typography, motion and reusable components. Do not redesign the entire
website or implement other contributors' tasks.

First inspect git status and identify owned files, dependencies, proposed changes
and any conflict between my design and the shared contract. If a required team
decision or interface is missing, ask me or document a temporary typed adapter;
do not invent a new global design system or silently change shared contracts.

Then implement the feature, including responsive layouts, accessible interactions,
empty/missing-data states and required navigation. Use shared data access and
fixtures; do not add direct CMS queries or new dependencies without approval.
Preserve unrelated work. Run available build, typecheck, lint and tests, and check
the feature on desktop and mobile. Do not push or merge without my approval.

Return: summary, files changed, shared interfaces used, screenshots or instructions
for previewing, exact verification results, unresolved dependencies and PR notes.
```

For #17 specifically: implement the full Members directory and reusable MemberCard; leave the homepage Committee Members section and its View all members button to #18. Coordinate the route and card interface with #18.

## 6. Kickoff and integration checklist

- [ ] Every developer selects one issue and brings a design reference.
- [ ] Team approves visual direction, tokens, shared primitives and motion rules.
- [ ] Team confirms route names, data contracts and card props.
- [ ] #8 and #13 publish the minimum usable foundation and fixtures.
- [ ] Assign a homepage integrator and agree on section exports.
- [ ] Each owner develops on their own branch using the prompt above.
- [ ] #18 integrates the three previews and verifies all three navigation buttons.
- [ ] #19 and feature owners review all routes and fix scoped defects.
- [ ] Review screenshots, build/test evidence and open blockers before merging.

**Definition of done:** The assigned issue meets its live acceptance criteria, follows the shared visual and technical contract, integrates without breaking other tasks, and has honest verification evidence. The team retains final authority over design decisions.
