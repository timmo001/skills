# Publishing research findings

How `research` ends: write the findings in a fixed shape, scrub them, make the link preview image, upload it, build the page pointing at it, upload the page, hand back the link. Do the steps in order and publish nothing before the scrub is clean. Without Bun, `groundwork-pages` (0.90.0 or later) or the `files` tools, write and scrub the findings, give them in chat, and say that no link was made.

`groundwork-pages` runs through `bunx @timmo001/groundwork-pages@0.90.0` (written `groundwork-pages` below), and `preview` also needs Chromium (`CHROMIUM_PATH`, or `bunx playwright-core install chromium`). Neither needs a display.

## 1. Write `findings.md`

Work in a scratch folder. Start it from the template, then replace every line:

```sh
groundwork-pages new findings <folder>
```

Every point carries a source link and a tag, so a reader can see how much weight it bears. The finished file has this shape:

```markdown
# Findings: <topic>

One or two sentences on what was researched and when. A legend of the tags used follows as a list.

## Summary

- The outcome in plain words, then the points that matter most (each tagged, each cited).

## <Any number of parts>

- **Point in bold** (`documented`): what the source says ([page title](https://exact-url#section)).

| Part | What it asks | Tag |
| --- | --- | --- |
| A row | Its detail | `template` |

## Gaps

1. **What is not known**
   - *Gap*: what is missing and why.
   - *Smallest next check*: what would settle it.

## Sources

### Name of a source group (`documented`)

- [Page title](https://url): what it was used for.
```

- The summary comes first and is the only part that must stand alone. Link every claim to the source that owns it, to the exact section or line where possible.
- Tags, from the source's weight: `documented` (docs, policy, spec), `template` (a repository or form template), `implemented` (what the code does), `measured` (a count or benchmark), `maintainer practice` (seen repeatedly in maintainers' own comments, not written down), `one-off` (a single case), `opinion` and `secondary` (a write-up that only points at the source). A point with more than one source type lists each tag.
- Gaps name what the research did not settle, each with the smallest next check. Sources are grouped by type, and the page folds them.
- A table can end in a `Tag` column; it renders as chips. `mermaid` fences render as diagrams. Keep it to what the findings need.

## 2. Scrub

Run this on `findings.md` before building: the page is built from it and nothing else, so a clean file gives a clean page.

Public information is fine. Nothing personal or identifiable goes out, and the page is not a record of the conversation that led to it: it states findings drawn from public, real-world evidence and cites each one. Never write "the user said X, so do Y". Never present the requester's private opinions, preferences, stances or plans as public positions: a chat remark that they want fewer pull requests is not the position they hold in public. When a conclusion rests on something they said privately, leave it out, or ask them before it goes public (below).

For anything you find in `findings.md`, in this order:

1. It is on the list below: scrub it. Remove it, or reword it so it reads like the placeholder.
2. It is a fact from a public source that the page cites: keep it.
3. Otherwise, and you can't tell whether it should go out (a name, an internal project, a plan, an opinion, a number from a private source): ask the requester before publishing. Quote the exact line that would go out and say what makes you unsure. Ask in the Inbox; an Upkeep worker asks its coordinator. Do not upload while the question is unanswered. Leaving the line out instead is always allowed.

| Kind | What it looks like | What to do |
| --- | --- | --- |
| Private repositories, workspaces, skills | `<private-repo>`, `<workspace>/skills/<name>` | Name only what a public link reaches |
| Self-hosted addresses, hosts, ports | `<private-host>.ts.net`, `192.168.x.x`, `<host>:<port>` | Drop them, or say "a self-hosted instance" |
| Tokens and keys | `ghp_...`, `Bearer ...` | Remove them |
| Local paths | `~/repos/<name>`, `/home/<user>/...`, `file:///...` | Remove them, and cite the public URL |
| People named in non-public places | `<first-name>` in a private chat, a Discord handle | Attribute by role ("a frontend maintainer"). GitHub handles on public pull requests and issues are fine |
| The requester, addressed or quoted | "you asked for...", "your direction", "the user's workspace" | State the finding, not the request |
| The requester's private opinions, stances or plans | "you want fewer PRs" | Leave out, or ask |
| Gaps that exist only because of their access | "the token lacked `read:project`" | Say the check was not done |

The greps below find the mechanical kinds. Run them on `findings.md`, and read every hit. Each is a flag to review, not proof of a leak, and a hit the list doesn't cover follows the rule above:

```sh
grep -nE '/home/|/Users/|/tmp/|~/|file://|\.cache/|\.config/' findings.md
grep -nEi 'localhost|127\.0\.0\.1|\.local\b|\.lan\b|\.internal\b|\.ts\.net|\.home\.arpa|\b(10\.[0-9]+\.[0-9]+\.[0-9]+|192\.168\.[0-9]+\.[0-9]+|172\.(1[6-9]|2[0-9]|3[01])\.[0-9]+\.[0-9]+|100\.(6[4-9]|[7-9][0-9]|1[01][0-9]|12[0-7])\.[0-9]+\.[0-9]+)\b|:[0-9]{4,5}\b' findings.md
grep -nEi 'ghp_|gho_|ghs_|github_pat_|glpat-|npm_|AIza|xapp-|sk-[a-z0-9]|xox[abpr]-|AKIA[0-9A-Z]|bearer |api[_-]?key|secret|token|password|BEGIN [A-Z ]*PRIVATE' findings.md
grep -nEi '[[:alnum:]._+-]+@[[:alnum:].-]+\.[a-z]{2,}' findings.md
grep -nEi 'discord|slack|telegram|whatsapp|matrix|signal|\bdm\b|direct message|private|internal|workspace|\b(my|your|you|the user)\b|asked for|wanted|prefer' findings.md
```

Then check that every repository the page names is public, by opening it without signing in. A private repository answers 404:

```sh
grep -oE 'github\.com/[A-Za-z0-9_.-]+/[A-Za-z0-9_.-]*[A-Za-z0-9_-]' findings.md | sort -u
curl -s -o /dev/null -w '%{http_code}\n' https://github.com/<owner>/<repo>
```

Do this for each result, and for any `owner/repo` named in text rather than a link. Anything but 200 comes out. If the research is mostly about private material, so little is left once scrubbed, do not publish: keep the page for the person who asked (an Inbox attachment, `groundwork-pages`) and say why.

Edit `findings.md` and run the greps again until nothing is left to explain.

## 3. Make the link preview

The page will be pasted as a link, so it needs a preview card (Open Graph and Twitter tags with a title, description and image). The page's address and its image address are only known once uploaded, so the order is: build once, draw the image, upload the image, rebuild the page pointing at it, upload the page.

```sh
groundwork-pages findings findings.md -o findings.html
groundwork-pages check findings.html
groundwork-pages preview findings.html -o findings-<topic>.png
```

`check` must pass. The first paragraph under the title becomes the page description and is not repeated in the body. A table cell that is a single link keeps it; a cell that mixes text and links loses the links, so put such links in a list instead. `preview` draws a 1200x630 card from the page.

Upload paths are relative to the session's folder, so copy the files there first if they are elsewhere. Upload the image into `public/` with the `files` skill, named `findings-<topic>.png`. It gets a random suffix, so the address it returns is the only one that works.

## 4. Build the final page and upload

Rebuild the page with the image's address. Leave `--url` off: the upload adds a random suffix, so the page's own address isn't known beforehand, and the preview works without it.

```sh
groundwork-pages findings findings.md -o findings-<topic>.html \
  --image https://files.timmo.dev/public/findings-<topic>-<suffix>.png \
  --image-alt "<what the card shows>"
groundwork-pages check findings-<topic>.html
```

Upload `findings-<topic>.html` into `public/` with the `files` skill. Then confirm the preview: fetch the published page and read its `og:title`, `og:description`, `og:image` and `twitter:card` tags, and open the image address.

```sh
curl -s <page-url> | tr '\n' ' ' | grep -oE '<meta[^>]*(og|twitter):[^>]*>'
curl -s -o /dev/null -w '%{http_code} %{content_type}\n' <image-url>
```

`twitter:card` should be `summary_large_image`. Fix and upload again if a tag is missing or the image doesn't load.

Hand back:

- the public link;
- a one-line summary that can be pasted with it into an issue, pull request, task, Slack or Discord.

```markdown
What the Home Assistant frontend PR template asks for, and which of it CI enforces: https://files.timmo.dev/public/findings-example-k3x9q2mf7a.html
```

Keep the source `findings.md` and the built page in the scratch folder until the work is done.
