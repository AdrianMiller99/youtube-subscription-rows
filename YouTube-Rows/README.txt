YouTube Subscription Rows 1.1.0 • Chrome desktop

Setup
1. Put this YouTube-Rows folder somewhere you will keep it.
2. Open chrome://extensions and turn off the old “Youtube List View”.
   Leave it installed so you can switch back. Disable any other userscript
   that reformats Subscriptions.
3. Turn on Developer mode, click Load unpacked and choose the folder
   containing manifest.json.
4. Reload https://www.youtube.com/feed/subscriptions.

If you already use a userscript manager, you can instead paste the entire
subscription-rows.user.js file into a new script and save it. Pick only one
installation method.

What changes
The extension keeps YouTube's original cards, links, menus, avatars, channel
names, view counts and dates in feed order. It loads on www.youtube.com so
it can detect navigation from other YouTube pages. Only the Subscriptions
feed gets the list layout.

The title sits above the avatar, channel name and view count. Descriptions
use light gray in dark mode and dark gray in light mode. Full-size desktop
rows use a 304 × 171 thumbnail and 16 pixels of padding above and below.

The settings near the top of subscription-rows.user.js hide Shorts and the
English or German Most relevant shelf. Set hideShorts or hideMostRelevant
to false to show them. To return to one line of description, change
descriptionLines from 2 to 1. After edits, click the extension's reload
button in chrome://extensions and refresh YouTube.

Descriptions
If the card lacks a description, the script asks YouTube for one as the
video approaches the screen. It sends the video ID and basic YouTube
client information to YouTube without account cookies. No third-party
service is used. Results are cached in memory. Set descriptionLines to 0
to disable these requests. Some videos won't return a public description.
The list still works if YouTube changes or blocks that lookup.

Undo
Disable or remove YouTube Subscription Rows, re-enable the old extension
if desired, and refresh the page. This local version does not auto-update.
