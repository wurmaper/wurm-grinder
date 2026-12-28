# Grinder

Simulates skill checks in the sandbox game **Wurm Online** and shows how often a roll gives
skillgain, how often it succeeds and what quality comes out.

**Use it online: https://wurmaper.github.io/wurm-grinder/** - or download it as a Windows
`.exe` that works offline.

The original Grinder was written by another Wurm player. This is a modified version of it.

## Features

- **Simulations:** channeling, mining (Mining or Pickaxe skill), farming, digging (Digging or Shovel skill), meditation, creation, woodcutting,
  chopping up logs, making kindling, carving reed pens, repairing, Body stamina, imping, smithing, taming, filleting, pruning and shearing.
- **Hints** for channeling, mining, digging, filleting, chopping up logs, kindling and reed pens: what to change to get
  more rolls in the skillgain range.
- **What to repair:** which items give the most Repairing skillgain at your skill.
- **Body stamina:** which mining, digging, woodcutting or milling work trains it fastest at your level.
- **QL loss from repairing:** depending on skill, damage, item QL, rarity and rune.
- **Tool runes** that raise the effective skill on skill checks.
- **Channeling details:** deity, altar and other bonuses, Benediction, recasting over an
  existing enchant, and wounds as spell targets.
- **Chart** of the simulated rolls, with a selectable range.

Results are simulations, so they vary slightly between runs. More iterations give steadier
numbers but take longer; for smithing, 10 000 is usually enough.

## How to use

Open the [online version](https://wurmaper.github.io/wurm-grinder/) in any browser. It is
always up to date.

To run it on your own computer (Windows):

1. Download the latest [Release](../../releases) and unzip the whole archive.
2. Double-click `Grinder.exe`. Your browser opens with the calculator. Nothing to install.
3. When you are done, close the browser tab. The program quits by itself about 10 minutes
   later.

Windows SmartScreen may warn about an unknown publisher the first time, because the `.exe`
is not code-signed: **More info → Run anyway**.

## Updating

For the downloaded version: the page shows a notice when a newer release exists. Double-click `Update.exe` to install
it: it downloads the release from GitHub, closes the running calculator and replaces the
files. Nothing else in the folder is deleted.

The only thing the program contacts on the internet is GitHub, to look for new releases.
All calculations happen on your computer.

## Running from source

Needs Python 3.7 or newer and a web browser, no other dependencies. Works on Windows, Linux
and macOS.

```
cd source_code
python grinder.py
```

The updater is Windows-only; from source, pull the repository instead.

## Building the .exe yourself

```
pip install pyinstaller
cd source_code
python build_exe.py
```

This writes the finished distribution to [release/](release). The version comes from
`APP_VERSION` in `source_code/grinder.py`.

## Licence

[GNU Affero General Public License v3](LICENSE).

React, React-Bootstrap, Reflux, D3 and Bootstrap are included in `source_code/app/` and stay
under their own licences.
