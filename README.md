SCEPTIX · Club Website
Liberate the mind.

Explore the preview · View the source · Report a bug

My take on the website for SCEPTIX, the student-led Free and Open Source Software (FOSS) club at St Joseph Engineering College, Mangaluru.

I wanted students visiting from a phone to be able to answer the same three questions as someone sitting at a laptop. What can I build? Which events can I attend? Who can I work with?
Explore the site
Section	What to try
Home	Try the interactive “Liberate the mind.” intro, switch themes and explore the club’s technical domains.
Projects · The Repo	Switch between Gallery and Index, filter by domain and open a quick brief or case study.
Events	Find upcoming events or browse past workshops, competitions and hackathons by category.
Members	Switch between Wall and Roster to explore the council, members and alumni.
Design direction
The interface pairs oversized typography with a monochrome palette. FOSS green marks active elements, and the ASCII background responds to movement. The main design challenge is keeping those interactions enjoyable on a touchscreen while leaving the page easy to scroll.
Next up
- [ ] Aperture navigation — Centre the original SCEPTIX logo between the navigation links. Hide the header completely on downward scroll and bring it back in compact form as soon as the visitor scrolls up.
- [ ] Mobile menu — Keep the logo centred between Menu and Join. Open a full-screen directory with large touch targets and restore the reader’s position when it closes.
- [ ] Projects — Let visitors drag across a preview to reveal the finished interface beneath its source code.
- [ ] Events — Open a past event’s poster into a gallery of photographs from that edition.
- [ ] Members — Keep each portrait beside its name as the Wall rearranges into the Roster.
Getting started
Clone the repository.
git clone https://github.com/sakvoid/Club-website.git
cd Club-website
Check the package manifest and lockfile for the package manager and supported runtime. For an npm checkout with a package-lock.json and a dev script, run the following from the folder containing package.json.
npm ci
npm run dev
Open the local URL printed in the terminal. Use npm run to list the available scripts before running checks or building for production.
Testing an interaction
Try the same task on a phone and a laptop. For example, open Projects, filter the list, inspect a project and go back. Check that the filter and scroll position survive the round trip.
- Verify that touch gestures leave vertical scrolling available.
- Check both themes on a narrow screen and at desktop width.
- Navigate with the keyboard and confirm that focus stays visible.
- Enable reduced motion and check that all content remains reachable.
Feedback and contributions
Open an issue with the page, browser, device and steps to reproduce the problem. For visual changes, include a phone and desktop screenshot in your pull request.
Website by @udbhavnc7 · SCEPTIX community
