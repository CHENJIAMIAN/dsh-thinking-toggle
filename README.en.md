# dsh-thinking-toggle

English | [简体中文](README.md)

Adds one **thinking toggle button** to the [DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness) (DSH) composer: each click turns the model's thinking on or off, cycling between the two.

The reasoning effort buried a few clicks deep in the model menu becomes one click.

## What it does

The button sits at the left of the composer toolbar and shows one of two states:

- **Thinking** (filled dot) — the session is on a reasoning level such as `high`, `max`, or the model's default.
- **Off** (dim dot) — the session is on `off`.

Each click flips between `off` and the last reasoning level it was on:

- Off: set reasoning effort to `off`.
- On: return to the remembered level; with no memory, the model's default level; failing that, the highest level the model declares.

It reads the same per-session model directory the built-in model menu uses and submits through the same `session.selectModel` call, so:

- a switch here is immediately what the model menu shows, and vice versa;
- the choice is remembered as the default for later new sessions, exactly like a manual pick in the model menu.

## Install

**Option 1: Plugins page (recommended)**

Open **Plugins** in the DSH sidebar and enter the npm package name in **Add plugin**:

```text
dsh-thinking-toggle
```

Or install from **Discover**: add a market index that lists this plugin to **Index sources**, then search for “thinking toggle”.

**Option 2: Command line**

```bash
dsh plugin --profile desktop add dsh-thinking-toggle
```

Replace `--profile` with your own profile name (usually `web` for the Web GUI, `desktop` for the desktop client). Refresh the page or start a new session afterwards.

**Option 3: From source**

```bash
git clone https://github.com/CHENJIAMIAN/dsh-thinking-toggle.git
```

Then pick that directory in **Plugins → Add plugin**.

## Usage

Open any session and look at the composer toolbar. A non-reasoning model shows no button; a reasoning model shows “Thinking / Off”. Click it to switch. The tooltip states what the next click will do.

## When the button is hidden

This is intentional, not a fault:

- The current model **declares no reasoning levels** (not a reasoning model) — there is nothing to toggle.
- The model declares levels but has no `off` level, or no level besides `off` — the two states cannot be formed.
- The session is an **addressed subagent** — that kind of session may not change the model route.
- No model has been chosen yet (a new session before selection).

## How it works

A front-end-only bundle: no Host logic and no new session event types.

- Registers a React component as a button in the `conversation.input.left` slot.
- Reads the current session's model directory through the bundled `@deepseek-ai/dsh-client-ui-model-selection` service (`ctx.modelDirectories.directoryFor(sessionId)`).
- On click, calls that directory's `select({ provider, model, reasoningEffort })`, which is `session.selectModel`.

Styles use only DSH theme tokens (`--dsw-alias-*`) and follow light/dark themes.

## Limitations

- Appears only in the Web GUI composer toolbar; terminal and headless surfaces do not have it.
- Depends on the bundled `dsh-client-ui-model-selection`; in a profile without it the button does not register (it never throws and blanks the slot).
- The “on” target is the remembered level; there is no setting to pin a specific level. To pin one, pick it once in the model menu and the toggle remembers it.
- Makes no network requests, reads no files, collects no data.

## Compatibility

Requires DSH `>=0.2.2-rc.5 <0.5.0` (`engines.dsh` in `package.json`; covers 0.4.x, and the slot and model-directory APIs it uses were checked to still exist under 0.4.1-alpha.1).

## License

MIT