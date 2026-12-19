# Portfolio website

Built with [Astro](https://astro.build). Live at https://sylvesterng.github.io/portfolio-website/

## See it on your computer

```powershell
npm install
npm run dev
```

Open the address it prints. The page updates as you edit. Press `Ctrl+C` to stop.

## Add a project

1. Copy a file in `src/content/projects` and rename it, using lowercase words and dashes, such as `smart-timetable.md`. For a featured project, the name becomes its web address.
2. Edit the details at the top:

| Field | Needed? | What to put |
|---|---|---|
| `title` | Yes | The project's name |
| `summary` | Yes | One line on what it does |
| `type` | Yes | `Web`, `AI and data` or `Desktop` |
| `tools` | Yes | A list, such as `[Python, Flask]` |
| `order` | Yes | A number. Higher shows first |
| `featured` | No | `true` gives it its own page |
| `team` | No | `solo`, `team` or `unknown`. `unknown` shows nothing |
| `role` | No | Your part in a team project |
| `demo` | No | A link to a video or live demo |
| `code` | No | A link to the code |

3. For a featured project, write the page text underneath. Useful headings: The problem, What I did, The result, What I'd do differently.

Put quotes around any text containing a colon, such as `title: "SmartPark: an IoT system"`. Delete optional lines you don't use instead of leaving them blank.

A typo in a field stops the build and names the field, so a broken page never goes live.

**Featured projects:** the three with the highest `order` appear as cards on the home page, and the first gets the large card. Others move to "More projects" and keep their page. To lead with your FYP, set `featured: true` and give it the highest `order`.

## Change other text

- Intro, headline result and contact details: `src/site.ts`
- "Open to work" line: `availability` in `src/site.ts`
- Education, tools and languages: `src/components/About.astro`
- Softwell story: `src/content/work/softwell.md`, with the short version in `src/pages/index.astro`
- Resume: replace `public/resume.pdf`, keeping the same file name
- Link-preview picture: run `npm run capture` after changing the opening section

## Test and publish

```powershell
npm run test:unit
npm run test:e2e
```

The tests expect today's projects, so update `tests/e2e/projects.spec.ts` and `tests/e2e/pages.spec.ts` when you add or move one. Add each new featured project to the `pages` list in `tests/e2e/quality.spec.ts` too, so it gets the accessibility and layout checks.

Pushing to `main` publishes the site automatically. It doesn't run the tests, so run them first.
