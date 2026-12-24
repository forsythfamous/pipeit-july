# PipeIt July CI/CD Project

![CI/CD](https://github.com/forsythfamous/pipeit-july/actions/workflows/ci.yml/badge.svg)

## Project overview

A small Express app with three routes: a greeting, a health check and a version check. The app is simple on purpose. The pipeline is the main work: it proves that only tested code reaches the live site, and that the live site runs the exact commit that was tested.

## Tools used

Node.js 22, Express, Git, GitHub Actions, Render.

## Run locally

```bash
npm ci
npm start
```

Open http://localhost:3000, http://localhost:3000/health and http://localhost:3000/version. On a laptop, `/version` shows `local`.

## Run tests

```bash
npm test
```

Three tests cover the `add()` function, `/health` and `/version`.

## CI/CD pipeline

```
Push to main:  test -> package -> deploy -> verify live commit
Pull request:  test -> package    (deploy is skipped)
```

The workflow in [`.github/workflows/ci.yml`](.github/workflows/ci.yml) runs on a push to `main`, on a pull request into `main`, and by hand with **Run workflow**.

| Job | What it does |
|---|---|
| `test` | Installs the exact locked dependencies with `npm ci` and runs the tests |
| `package` | Builds a ZIP named after the commit and stores it for 14 days |
| `deploy` | Asks Render to deploy this commit, waits until `/version` returns the same SHA, then checks `/health` and the home page |

`needs:` sets the order. `package` waits for `test`, and `deploy` waits for both, so a failed test stops everything after it.

Deploy is skipped on pull requests because that code has not been merged yet. The `if:` line on the job allows it only on `main`, and never for a pull request event.

Render builds the app from the Git commit and does not use the ZIP. The ZIP is a record of what passed CI. The `/version` check closes that gap by proving Render runs the same commit.

### Proof

| Case | Result |
|---|---|
| [Normal release to `main`](https://github.com/forsythfamous/pipeit-july/actions/runs/51657920938) | All three jobs passed, and `/version` matched `dd3466c` |
| [Pull request 1](https://github.com/forsythfamous/pipeit-july/pull/1) | Test and package ran, deploy was skipped, and the merge deployed it |
| [Pull request 2](https://github.com/forsythfamous/pipeit-july/pull/2) | The wrong test failed, and package and deploy did not run |

### Extra features

- **Job summary:** each deployment writes the live URL and commit to the run page.
- **Dependabot:** checks npm packages and GitHub Actions for updates every week. Its pull requests go through the same tests.

## Live application

https://pipeit-july-y3sq.onrender.com

- `/health` returns `{"status":"ok"}`.
- `/version` returns the 40-character commit SHA that is running.

The service uses Render's Free plan, so it sleeps when nobody visits. The first request after that can take about a minute.

## Security

- The deploy hook is stored as the GitHub secret `RENDER_DEPLOY_HOOK_URL`. Anyone with that URL can redeploy the service, so it is not in the code, and GitHub masks it in logs.
- The service URL is public, so it is a plain variable, `RENDER_SERVICE_URL`.
- The workflow has read-only access to the repository contents.
- Render's own Auto-Deploy is off. Otherwise Render would deploy every push, even when tests fail.
- Render's GitHub access covers only this repository.

## Troubleshooting log

### A failing test blocked the release

- **What broke:** in pull request 2, the `add()` test expected 99 instead of 5. This was a planned failure. [Failed run](https://github.com/forsythfamous/pipeit-july/actions/runs/51657941214)
- **How it was found:** the `Install and test` job turned red, and the other two jobs were skipped.
- **Fix:** the expected value went back to 5. The next run passed, and the merge deployed normally.

![Failed run: the test job is red, and package and deploy are skipped](docs/failed-test-run.png)

### The expected address showed a different app

- **What happened:** `pipeit-july.onrender.com` answered with status 200, but the greeting and the commit SHA were not from this repository.
- **How it was found:** `/version` returned a SHA that did not match the deployed commit.
- **Cause:** that name was already taken by another Render user, so Render gave this service the address `pipeit-july-y3sq.onrender.com`.
- **Fix:** the real address was copied from the Render dashboard into `RENDER_SERVICE_URL`.
- **Lesson:** a 200 response only proves that something is running. The SHA proves it is the right app and version.

## Reflection

**Why does each job do its own checkout instead of sharing files with the previous job?**

Each job runs on a new, empty machine that is deleted when the job ends. Files from one job do not exist in the next. A checkout gives every job the same commit from a clean start, so nothing left over from an earlier job can affect the result. When a job really needs a file from another job, the file has to be passed as an artefact.

**What would come next in this pipeline, and why?**

Branch protection on `main`, requiring the test job to pass before a merge. The pipeline already stops a broken commit from being deployed, but a direct push can still put that broken commit on `main`.

## Acknowledgement

The starter app and workflow come from the SKILL.SCH CI/CD Pipeline Builder assignment. This project was built with AI assistance, with the instructor's approval.
