# Handoff: finish merging PRs #37-#40 (for agy)

Gerald gave consent to merge these cleanly (2026-11-29). Claude (Opus) started; you finish. Do them **one at a time, in order**, and merge only when CI is green.

## State at handoff
- #36 (iterate-75, widgets): **merged** into main (ee0be84).
- #37 (iterate-76, sources): **merged** into main (a15b5e7) with all four checks green. Skip step 1 below and start at #38.
- #38 (iterate-77, base **iterate-76**), #39 (iterate-78, base iterate-77), #40 (iterate-79, base iterate-78): stacked, not yet updated. The repo does not auto-delete branches, so retarget each to main yourself.
- A local branch `integration-dryrun` is a throwaway test merge; delete it at the end (`git branch -D integration-dryrun`). Never push it.

## Why merges conflict, and the only two fixes allowed
1. **Asset-hash lines** (`?v=` in every page's `<head>`): both sides change them. Merge with `-X ours` (keeps the branch side), then run `python3 scripts/site_sync.py`, which regenerates every hash from the real files. Never hand-edit hashes.
2. **CHANGELOG.agents.md**: entries must read Step 74, 75, 76, 77, 78, 79 in that order, each once (Step 75 comes from main). If one is missing after the merge, copy it from `git show origin/main:CHANGELOG.agents.md` and insert it before the next step's entry.

If any **other** file conflicts, or a check fails, **stop and report to Gerald**. Do not use `--force`, do not resolve lesson text by guessing, and do not merge a PR whose CI is not green.

## Steps
```bash
cd /home/gerald/Documents/vscode/g34rmeister.github.io

# 1. #37
gh pr checks 37 --watch          # all four green: browser, explain, hygiene, sync
gh pr merge 37 --merge
git fetch origin

# 2. #38, then #39, then #40: repeat this block with (PR, BRANCH) =
#    (38, iterate-77), (39, iterate-78), (40, iterate-79)
PR=38; BR=iterate-77
gh pr edit $PR --base main
git checkout $BR && git pull --ff-only origin $BR
git merge --no-commit --no-ff -X ours origin/main
git diff --name-only --diff-filter=U        # must print nothing
grep -n "^- Step 7[4-9]" CHANGELOG.agents.md   # check order 74,75,76,...; fix as above if needed
python3 scripts/sources.py sync && python3 scripts/build_index.py && python3 scripts/site_sync.py
python3 scripts/site_sync.py --check && python3 scripts/check_site.py && python3 scripts/sources.py check && python3 scripts/build_index.py --check \
  && python3 scripts/test_citations.py && python3 scripts/test_course_data.py && python3 scripts/test_hygiene.py
git add -A && git commit -m "Merge main into $BR (regenerated asset hashes; changelog order)"
git push origin $BR
gh pr checks $PR --watch
gh pr merge $PR --merge
git fetch origin

# 3. Finish
git checkout main && git pull --ff-only
gh run list --branch main --limit 3          # Pages deploy and both check workflows green
git branch -D integration-dryrun
```

Optional browser tests (need Playwright; see CHANGELOG 2026-11-11 for setup): `node scripts/test_playwright.js`, `node scripts/test_widgets.js "$PWD" <outdir>`, `node scripts/test_widget_text.js "$PWD" 320`.

## After merging
- Tell Gerald: all five merged, main's commit id, and the Pages deploy status.
- Open decision (Gerald): cap the desktop width of the 380-unit widgets; the comparison page is https://claude.ai/artifact/LL8mhXhHvnQRHHt3318YYU. Not part of this merge.
