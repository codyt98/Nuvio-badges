# Quiet: badges + AIOStreams formatter for Nuvio

61 transparent badges with a matching AIOStreams formatter. The formatter writes
invisible markers from AIOStreams' own data, so each badge matches exactly and the
text never repeats what the badges already show.

![preview](preview.png)

## 1. AIOStreams
Formatter → **Custom**:
- **Name**: paste [`formatter-name.txt`](formatter-name.txt) (about 3,100 characters, mostly invisible markers; copy all of it)
- **Description**: paste [`formatter-description.txt`](formatter-description.txt)

## 2. Nuvio
Settings → Streams → Fusion Style → **Fusion badge URLs**:
- Stream list: `https://raw.githubusercontent.com/codyt98/nuvio-badges/main/quiet/quiet.json`
- Player (choose it as the player badge source, with **Show in player** on):
  `https://raw.githubusercontent.com/codyt98/nuvio-badges/main/quiet/quiet-player.json`

The player pack matches plain text such as `2160p Atmos eng`, because Nuvio's player
writes its own text and doesn't read the formatter. Status, source and subtitle
badges only appear in the stream list.

The stream-list pack only lights up on AIOStreams streams that use this formatter.

To rebuild: `node quiet/build.mjs` (needs Playwright).
