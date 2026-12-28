# Grinder

Simulates skill checks in the sandbox game **Wurm Online** and shows how often a roll gives
skillgain, how often it succeeds and what quality comes out.

**Use it online: https://wurmaper.github.io/wurm-grinder/** - nothing to install.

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

All calculations happen in your browser; nothing is sent anywhere.

There used to be a Windows `.exe` as well. It is discontinued: 1.4.0 was the last version, and only the
online version gets updates.

## Running it yourself

The page is in [source_code/app](source_code/app), with no build step. It uses a Web Worker, which browsers do not
run from a local file, so serve the folder with any web server, for example:

```
cd source_code/app
python -m http.server
```

## Licence

[GNU Affero General Public License v3](LICENSE).

React, React-Bootstrap, Reflux, D3 and Bootstrap are included in `source_code/app/` and stay
under their own licences.
