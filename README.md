<div align="center">

<img src="https://raw.githubusercontent.com/burakdrk/searchsen/refs/heads/main/assets/icon.png" height="100px"></img>

![](https://img.shields.io/badge/React-61DAFB?style=flat-square&logo=react&logoColor=black)
![](https://img.shields.io/badge/Typescript-3178C6?style=flat-square&logo=typescript&logoColor=white)

</div>

# Searchsen

A browser extension created with Plasmo framework that allows you to search and analyze the chat of Twitch VODs.

## Usage

Open a Twitch VOD, then show or hide the search panel with either of these:

- the search button at the top of the VOD's chat
- the Searchsen icon in the browser toolbar (it is in the browser's extensions menu unless you pin it). It does not depend on Twitch's page layout, so it still works where the button in the chat is missing.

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

## Privacy

Searchsen has no server. Its developer does not collect, receive or store any data, and the extension has no analytics or tracking. Everything it does happens in your browser.

- **Chat logs:** when you open Searchsen on a VOD, your browser downloads the chat for that VOD and searches it in the tab's memory. Nothing is written to disk unless you click "Download logs", which saves a file to your own computer.
- **Where the chat comes from:** third-party log sites that run [justlog](https://github.com/gempir/justlog), found through `logs.zonian.dev`. If none of them has the channel, it comes from Twitch's own VOD chat replay; this fallback can be turned off in the settings.
- **What is sent, and to whom:**
  - Log sites get the channel name and the time range of the VOD.
  - FrankerFaceZ, BetterTTV and 7TV get the channel's ID, to load its emotes. Turning emotes off in the settings stops this.
  - Twitch gets the VOD's ID along with your Twitch login token, device ID and integrity token. These go to Twitch only.
- **What is kept in the browser:** two settings (show emotes, Twitch fallback) and the integrity token that Twitch's site issues, which is needed to load chat from Twitch.
- **Permissions:** access to `twitch.tv`, to add the search panel to VOD pages and load data from Twitch, and `webRequest`, to read that integrity token from the requests Twitch's own page makes.

### If your messages appear in chat logs

Searchsen holds no copies of anyone's messages, so there is nothing its developer can delete. The copies are held at the source:

- **Log sites:** each justlog site has an opt-out, explained behind the X icon on its web page. The sites are run by different people, so it is per site.
- **Twitch:** the VOD chat replay is held by Twitch.

## Donate

Ko-fi:
https://ko-fi.com/burakdrk

XMR (Monero): 8BGPHwwsQHFPyWCYrwXHsxWtCpVXLFfUnMgNCc9dQFnZ22utKoSRnUMEPtUamqCFH96sTbfRPnEdj18kbRbLymZSCRqSMgT
