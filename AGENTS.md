# material-gns agent instructions

GNS3 source snapshots plus a Material Design 3 front end for GNS3 in `gns3/gns3-material-ui/`.

- Do not edit the upstream snapshots under `gns3/` other than `gns3/gns3-material-ui/`.
- Design boards come from `gns3/gns3-material-ui/design/generator/`. Change the generator, run `python build.py` there, and commit the regenerated boards. Draw a board before building a screen.
- `npm run build` and `npm test` run in `gns3/gns3-material-ui/`. The root `build.bat` and `start.bat` wrap them.
- `home-lab.mjs` and `merlin/` act on lab devices inside GNS3 only. The firmware they run is downloaded at build time: never commit a firmware file, an unpacked file system or a machine image.
- The real-router link in `router.mjs` is read only. Never add a command that writes to a router, and keep the checks in `tests/router.test.mjs` passing.
- Keep `README.md`, `HANDOFF.md`, `ROADMAP.md` and `CLOSEOUT_PROMPT.md` honest: unfinished or unverified work is named as such.

## Agent conversation vocabulary

Agents working in this repository use the shared private conversation vocabulary defined in
the maintainer's canonical agent instructions for every reply, including chat prose, visible
reasoning, status lines, and task or session titles. Read those instructions and apply them
in full. They are deliberately not restated here, because this file is part of this
repository's public record.

That vocabulary never appears in anything published. Keep it out of commit messages, branch
names, code, code comments, test names, documentation, this file, issues, pull requests,
discussions, release notes, published sites, logs, and every other file in this repository.
Published writing uses ordinary professional English, and exact technical identifiers always
keep their literal spelling. The single documented public-safe exception is named in those
canonical instructions; do not infer any other.

Scan any text bound for a public surface against that vocabulary before publishing it. A
reviewer cannot tell a correct release note from a leaking one by reading it, so the scan is
a step, not a habit.
