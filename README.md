# YouTube Subscription Rows

See one video per row on the [YouTube Subscriptions feed](https://www.youtube.com/feed/subscriptions). A thumbnail sits on the left. On the right, the title gets up to two lines, with the avatar beside the channel name and view count below it. A short description follows when available.

The extension keeps YouTube’s video order, links, progress indicators and menus. It supports light and dark mode, handles new videos as you scroll, and leaves Home, Search and watch pages alone.

## Install

Choose one installation method. Disable any other extension or userscript that changes the Subscriptions layout first.

### Chrome

1. Download [YouTube-Rows.zip](https://github.com/AdrianMiller99/youtube-subscription-rows/releases/latest/download/YouTube-Rows.zip) and extract it to a folder you’ll keep.
2. Open `chrome://extensions` and turn on **Developer mode**.
3. Click **Load unpacked** and select the extracted `YouTube-Rows` folder containing `manifest.json`.
4. Reload [Subscriptions](https://www.youtube.com/feed/subscriptions).

To update, replace the files in that folder, click the extension’s reload button in Chrome and refresh YouTube. To undo the change, disable the extension and refresh the page.

### Userscript

If you use a userscript manager, open [the userscript](YouTube-Rows/subscription-rows.user.js), copy the full source into a new script, save it and refresh YouTube. Use the same steps to update it.

## Settings

Edit the constants near the top of `subscription-rows.user.js`. Reload the extension or save the userscript, then refresh YouTube.

| Setting | Default | Effect |
| --- | --- | --- |
| `descriptionLines` | `2` | Maximum description lines. Set to `0` to disable descriptions and their requests. |
| `hideShorts` | `true` | Hide Shorts in Subscriptions. |
| `hideMostRelevant` | `true` | Hide the “Most relevant” shelf when recognized in English or German. |

## Privacy and permissions

The script loads on `https://www.youtube.com/*` so it can detect when you open Subscriptions without a full page reload. It runs in the page’s JavaScript context and activates the layout on `/feed/subscriptions`. It requests no extra Chrome API permissions.

When a video approaches the viewport, the script uses a description already on the card if available. Otherwise it asks YouTube’s internal player endpoint for the description. This can tell YouTube which videos are on screen or nearby even if you never click them. The request includes the video ID, YouTube web client name and version, language and region. It omits cookies and the referrer.

The script caches results in memory and writes nothing to persistent storage. It only contacts YouTube and includes no analytics or third-party libraries. YouTube’s own site activity is separate from these requests.

## Development

Load the repository’s [YouTube-Rows](YouTube-Rows) folder directly in Chrome. There is no build step for local use.

Run the offline tests with Node.js 20 or later and build a distribution ZIP with Python 3.9 or later. Neither command requires installing packages.

```sh
node --test
python3 scripts/package.py
```

The build checks the manifest and userscript versions and writes `dist/YouTube-Rows.zip`. It includes only the manifest, userscript, setup instructions and license.

YouTube can change its page structure or internal endpoint. When testing a layout change, check long titles, dark and light themes, scrolling and navigation back to Home. If a video has no public description, the rest of the row should still work.

## License

[MIT](LICENSE). This independent project is not affiliated with YouTube or Google.
