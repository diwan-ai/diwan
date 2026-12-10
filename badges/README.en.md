# Diwan badges

[العربية](README.md)

Is your project listed on [Diwan](https://diwan-ai.github.io)? Show it in your README. The badge links back to your entry page, so people can find more Arabic and MENA AI tools.

![Listed on Diwan](listed.svg)

## How to add it

Copy this line into your README. Change `<id>` to your entry id (the name of your file in `entries/`, also the last part of your entry page URL).

```markdown
[![Listed on Diwan](https://raw.githubusercontent.com/diwan-ai/diwan/main/badges/listed.svg)](https://diwan-ai.github.io/entry/<id>/)
```

For HTML:

```html
<a href="https://diwan-ai.github.io/entry/<id>/"><img src="https://raw.githubusercontent.com/diwan-ai/diwan/main/badges/listed.svg" alt="Listed on Diwan" height="20"></a>
```

The badge is free to use (CC0). You do not need to ask us.

## Idea for later: an Agent-Ready score badge

Companies in the [Agent-Ready Index](https://github.com/diwan-ai/agent-ready-index) could show their score, for example "Agent-Ready: 75/100".

- A script would make one small SVG per company from the latest scan (`data/scans/<month>.json`), for example `badges/<org-id>.svg`.
- The badge would link to the company's evidence page, so every point can be checked.
- The badge would change by itself after each monthly scan.

This is not built yet. Tell us in [Discussions](https://github.com/diwan-ai/diwan/discussions) if you want it.
