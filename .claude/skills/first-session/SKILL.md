---
name: first-session
description: Design the first minute, first session and tutorial so a new player gets to the fun fast. Use when building or fixing onboarding, tutorials, title screens, first-launch flow, how-to-play screens, loading, or when new players quit early or do not understand the game.
license: MIT
---

# First session

Goal: a stranger does the fun thing, understands why it was fun, and wants another go, before they have to read anything.

## Work in this order

1. Write the promise in one sentence: "You are ___, you ___, and it feels ___." The first minute has to deliver that sentence.
2. List every step between launch and the first meaningful input: splash, login, consent, settings, title, mode select, story. Delete, default or postpone each one. Keep only what the law or the platform requires.
3. Pick the signature moment, the ten seconds you would put in a trailer. Bring a small, safe version of it into the first minute.
4. List every rule the player must know for that moment. Cut to three or fewer. Everything else waits until it is needed.
5. For each rule, build a situation where doing it is the obvious move. Add words only if watched players still miss it.
6. Watch five new people play without helping. Fix the first thing that stops them. Repeat with new people.

## Time budget

These are defaults to test, not research findings.

| By | The player has |
|---|---|
| 10 s after launch | Made an input that visibly changed the world |
| 30 s | Succeeded at something and been told so by the game, not by text |
| 60 s | Felt the signature moment |
| End of first round | Seen one thing they want and cannot have yet |

Measured targets from web portals, useful as a sanity check: CrazyGames asks for [load under 10 s, a build under 20 MB, and 80% of page visits reaching a minute of play](https://docs.crazygames.com/resources/basic-launch-metrics/). One solo developer treats [under 50% surviving minute one](https://poki.com/blog/developer-spotlight-blumgi-games-part-1) as a sign that the core or the onboarding is broken.

## Rules

- **Play first, menus second.** First-timers skip the title screen and level select. Returning players get them. ([Poki](https://developers.poki.com/guide/easy-access), [Apple](https://developer.apple.com/app-store/onboarding-for-games/))
- **Loading is onboarding.** Load the first minute's assets, start, and stream the rest behind play. ([CrazyGames](https://docs.crazygames.com/resources/getting-to-the-first-frame/))
- **Teach by doing.** One successful performance beats a paragraph. Aim for about eight words on screen at once, and do not stop play to show them. ([George Fan write-up](https://gamedeveloper.com/design/gdc-2012-10-tutorial-tips-from-i-plants-vs-zombies-i-creator-george-fan))
- **Hint only the player who needs it.** Trigger a hint on the mistake or on hesitation. Good players should never see it.
- **Need before tool.** Let the player hit the locked door, then hand over the key. A mechanic taught before it has a purpose is forgotten. ([Celia Hodent](https://celiahodent.com/gamers-brain-ux-onboarding/))
- **Repeat it, changed.** Bring each new skill back soon, in a slightly different situation.
- **No real failure while learning.** Make the first lesson impossible to lose, or make losing cost a second.
- **Look like what you do.** Shape, motion and sound should give away function. Borrow meanings people already have: coins are good, spikes are bad.
- **Skippable, replayable, never forced twice.** ([Apple HIG](https://developer.apple.com/design/human-interface-guidelines/onboarding))
- **Ask late.** Notifications, ratings, accounts and purchases come after the player has had fun.

## Multiplayer and party games

- A new player should never wait in an empty lobby. Fill seats with bots or start a warm-up toy.
- Someone will explain your game out loud to a friend. Make the rule sayable in one breath, and test whether players can say it back.
- A joining player sees whose turn it is and what they can do now, before any history.

## If this happens, suspect this

| Players | Suspect | Try |
|---|---|---|
| Leave before playing | Load time, menus | Cut steps, stream assets |
| Leave in minute one | Goal unclear, or the core is not fun | Test the bare toy with no goals. See `finding-the-fun` |
| Miss an important message | Their attention is on the action | Move it to a lull, or use sound |
| Keep trying the wrong thing | It looks usable | Change or remove the object |
| Tap everywhere | Nothing looks interactive | Animate the one thing that matters |
| Forget a control later | Taught once, not used again | Reuse it sooner, remind in place |
| Can play but cannot say the goal | You taught controls, not purpose | Show the win state early |

## Done when

- [ ] Fresh players act within 10 s with no help.
- [ ] They can say the goal in their own words after one round.
- [ ] The game still works with every tutorial string deleted, even if less smoothly.
- [ ] Returning players see none of it.
- [ ] You log the step at which each new player stopped.

Related: `game-menus` for the title screen itself, `skill-progression` for what comes after, `playtesting` for how to watch.
