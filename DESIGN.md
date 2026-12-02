# APEX OS — Design plan

## Subject
A personal performance OS for one person, used one-handed on an iPhone: in the morning, between sets, at the end of the day. Its main job is answering "what do I do next, and am I on track today?" in under 5 seconds.

## Tokens
| Name | Hex | Role |
|---|---|---|
| Obsidian | `#050507` | Canvas (spec-mandated) |
| Signal | `#0A84FF` | Primary actions, focus, the blue ambient orb |
| Vital | `#30D158` | Done, recovered, on target, the green ambient orb |
| Ember | `#FF9F0A` | Streaks, PRs, XP |
| Flare | `#FF453A` | Over target, fatigued, destructive actions |
| Label | `#FFFFFF` / `rgba(235,235,245,.62)` / `rgba(235,235,245,.34)` | Primary / secondary / tertiary text (iOS label ramp) |

Glass surfaces follow the spec exactly (`.liquid-glass`, `.liquid-dock`, `.ambient-orb`). Inner pills use `rgba(255,255,255,.06)`, never a second blur.

## Type
- Text: SF Pro (system font on iPhone), iOS Dynamic Type scale: 34 large title / 22 title / 17 headline + body / 15 subhead / 13 footnote.
- Numbers: SF Pro Rounded (`ui-rounded`) with tabular figures, Nunito as the fallback off Apple devices. Big rounded numerals are the app's signature, the way an activity ring app reads.
- Sentence case everywhere. No all-caps labels, no labels above content unless they carry information.

## Layout
```
┌──────────── 430 max ────────────┐
│ Large title            [action] │  16px gutters
│ ┌─ glass card ────────────────┐ │
│ │ hero for the tab            │ │  one hero per tab
│ └─────────────────────────────┘ │
│ ┌─ glass card ─┐ ┌─ glass ────┐ │  2-up only for small stats
│ └──────────────┘ └────────────┘ │
│ ┌─ glass card ────────────────┐ │
│ │ list rows (44px+), inner    │ │
│ │ pills at .06 white          │ │
│ └─────────────────────────────┘ │
│   ╭──── floating glass dock ──╮ │  safe-area aware
│   │ ◉ Home  Train  Plan  You  │ │
│   ╰───────────────────────────╯ │
└─────────────────────────────────┘
```

## Principles
1. One memorable element per tab: Home = readiness ring with rounded numerals; Train = rotatable 3D figure and recovery body map; Plan = horizon progress stripes; You = year contribution grid.
2. Motion only when it explains something: the dock pill glides, sheets rise, a finished set springs, a PR gets one celebration. No fade-in on scroll.
3. Copy speaks to the user, in active voice. Empty states say what to do next.
4. Every number that matters is tappable to see how it was calculated.
5. Quality floor: 44px targets, 16px inputs, visible focus, reduced-motion respected, contrast checked on glass.
