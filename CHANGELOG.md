# Changelog

## 0.2.4

- Fix task completion (and every other cue) being far too quiet. uisfx applies
  its own per-cue `defaultVolume` (0.065-0.26) *on top of* this plugin's master
  volume. At the default 55% the `task.success` cue peaked at about -29 dBFS,
  which is effectively inaudible on laptop speakers. The client now plays cues
  at unity voice gain (`{ volume: 1 }`), so the plugin's volume slider is the
  only gain control; 100% now reaches the full normalized cue level instead of
  roughly -24 dBFS. Preview buttons use the same gain as live playback.
- Add `test/volume.test.mjs`, a fake-AudioContext regression test asserting
  task completion is played without the per-cue `defaultVolume` multiplier.

## 0.2.3

- Declare compatibility with dsh 0.3: the `@deepseek-ai/dsh-settings` peer range
  moves from `^0.2.0-rc.2` to `^0.3.0-rc.2`. The Host half's API
  (`settings.configure`, `settings.update`, `webServer.register`,
  `webStartup.trustedHosts`) is unchanged in 0.3.0-rc.2.
- Inject `uiSession.sessionStatus` and list
  `@deepseek-ai/dsh-client-ui-session-status` in `dsh.client.inject`. Since dsh
  0.2.2-rc.2 the status table is a separate service below `ctx.uiSession`;
  reading it without the injection throws and aborts the client plugin, which
  would also take down click sounds and the settings section.

## 0.2.2

- Restore the host half on dsh 0.2.1-alpha.1 and later. The plugin injected
  `webRuntime`, which the Web profile stopped providing in that release, so the row
  waited on a service that never mounts and stayed `pending`: `apply()` never ran,
  `/uisfx/api/settings` was never registered (it answered 404), and
  `settings.configure({ auto: false })` never ran, leaving the auto-generated
  settings page beside the plugin's own.
- Inject `webStartup` and read `ctx.webStartup.trustedHosts`, per the shipped
  upgrade guide (`upgrade-guide/v0.2.1-alpha.1/web-listener-trust-config`). The
  replacement carries the same array of `--trusted-host` authorities, and the
  request check still short-circuits loopback before consulting it.
- Sound playback was unaffected throughout: the client half loads on its own and
  falls back to defaults when the API fails. What was lost is persistence for
  `taskSounds`, `clickSounds`, `attentionSounds` and the cue mapping, which travel
  only through that API. `pack`, `volume` and `enabled` survived because the player
  mirrors them to localStorage.

## 0.2.1

- Fix task-lifecycle sounds never firing on dsh 0.2. `ctx.sessions.list` no longer
  carries a `current` field (its snapshot is now
  `{ ids, byId, phase, projectionsBySession }`), so the watcher read `undefined`,
  attached to no session and emitted no `task.start` / `task.success` /
  `task.failure` / `task.pending`. Click sounds were unaffected because they ride a
  document-level `pointerdown` listener.
- Read the current session from `uiSession.current` and the per-session
  `running` / `pendingInteraction` facts from `uiSession.sessionStatus`, which is
  where dsh 0.2 moved them. `task.pending` now tracks a pending user interaction
  (approval, question) rather than the removed snapshot `pending` array.
- Drop the broken retry path: `watchedId` was assigned before the binding check, so
  a single miss permanently disabled the watcher for that session.
- `uiSession` is now a declared client inject (`exports.inject` and
  `dsh.client.inject`).
- Add `test/session-watch.test.mjs` (`pnpm test`), a browser-free harness that
  drives the real client bundle through a running to idle turn and asserts which
  scenarios are played.
- Publish as the dsh 0.2 **fork** of `XanthanL/dsh-plugin-uisfx`:
  `repository` points at the fork, the READMEs document the `github:` install
  spec, and the `prepare` script is dropped so a git install never trips pnpm's
  build blocking (the built `lib/` is committed). `prepack` still builds on
  `pnpm pack` and on publish.
- Ship a single English README: drop `README.zh-CN.md` and the stale `README_EN.md`
  entry in `files`, and document the revival of the dormant upstream plugin.
- Docs: the persisted settings namespace is `uisfx` (the profile entry id),
  not `dsh-plugin-uisfx`; the architecture note described the pre-0.2
  `ctx.sessions.binding` watcher. Refresh the README screenshot with a current
  capture of the Sound Effects settings page.

## 0.2.0

- Port the Host half to the dsh 0.2 settings model. The old
  `ctx.settings.register(ns, schema)` scope API was removed in dsh 0.2.0-rc.2, so
  the preferences are now the plugin entry's own `Config` schema (all fields
  `.volatile()`), with the automatic config page disabled in favour of this
  plugin's own Sound Effects section.
- Writes go through `ctx.settings.update(entryId, patch)`; the settings
  namespace is the profile entry id (`uisfx`), resolved at runtime.
- Update the `@deepseek-ai/dsh-settings` peer range to `^0.2.0-rc.2` so dsh
  0.2.0-rc.2 no longer skips the bundle as incompatible.
- Client: declare `@deepseek-ai/dsh-api-session-controller` instead of the
  removed `@deepseek-ai/dsh-client-runtime` in `dsh.client.inject`.
- No changes to the uisfx Web Audio runtime or the sound behaviour.

## 0.1.1

- Update README for the npm release: npm badges, fixed-version install command, and published status.
- No runtime code changes.

## 0.1.0

- Published to npm as `dsh-plugin-uisfx@0.1.0`.
- Initial release.
- Embedded uisfx 0.4.0 Web Audio synthesis runtime.
- Task lifecycle sounds for the current dsh session.
- Global pointerdown classification for button sounds.
- Settings page with sound pack, volume, per-scenario cue mapping and preview buttons.
- Host-persisted preferences in `settings.yaml` under the `dsh-plugin-uisfx` namespace.
- `ctx.uisfx` service for third-party dsh plugins.
