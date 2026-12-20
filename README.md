<div align="center">

<img src="https://raw.githubusercontent.com/burakdrk/searchsen/refs/heads/main/assets/icon.png" height="100px"></img>

![](https://img.shields.io/badge/React-61DAFB?style=flat-square&logo=react&logoColor=black)
![](https://img.shields.io/badge/Typescript-3178C6?style=flat-square&logo=typescript&logoColor=white)

</div>

# Searchsen

A browser extension created with Plasmo framework that allows you to search and analyze the chat of Twitch VODs.

## Building

Requirements: Node.js 22 and pnpm 10.12.4, the version pinned by `packageManager` in `package.json` (`corepack enable` installs it). CI builds on Ubuntu with these versions.

1. `pnpm install --frozen-lockfile` to install dependencies
2. `pnpm build:chrome-mv3` or `pnpm build:firefox-mv2` to generate a production build in `build/chrome-mv3-prod` or `build/firefox-mv2-prod`

`pnpm package:chrome-mv3` and `pnpm package:firefox-mv2` do the same and also write `build/<target>-prod.zip`.

## Releasing

CI lints, builds and type-checks every pull request, and attaches both zips to the workflow run so a build can be loaded unpacked.

Publishing follows the version in `package.json`:

1. Merge pull requests into `main` as usual. Nothing is published while the version stays the same.
2. To release, merge a pull request that bumps `version`. The Publish workflow submits that build to the Chrome Web Store (through Google's API) and then to Mozilla Add-ons (with Mozilla's `web-ext`). Once both have accepted it, it creates the `v<version>` tag and a GitHub release with both zips.

The store credentials are repository secrets: `CHROME_PUBLISHER_ID`, `CHROME_SERVICE_ACCOUNT_KEY` (the JSON key of a Google Cloud service account added to the publisher account), `FIREFOX_API_KEY` and `FIREFOX_API_SECRET`. What to do when a store submission fails is described at the top of [publish.yml](.github/workflows/publish.yml).

## Where to get

- You can build from source
- You can get it on [Chrome Webstore](https://chrome.google.com/webstore/detail/searchsen/jncopnckeaddkmiajjmpoglomkhcdfkn) or [Mozilla Add-ons](https://addons.mozilla.org/firefox/addon/searchsen/)
- You can get the unpacked version from releases and load it on your browser

## Donate

Ko-fi:
https://ko-fi.com/burakdrk

XMR (Monero): 8BGPHwwsQHFPyWCYrwXHsxWtCpVXLFfUnMgNCc9dQFnZ22utKoSRnUMEPtUamqCFH96sTbfRPnEdj18kbRbLymZSCRqSMgT
