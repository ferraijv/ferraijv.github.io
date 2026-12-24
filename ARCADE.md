# Arcade

The [arcade](https://ferraijv.github.io/games/) and [daily challenges](https://ferraijv.github.io/games/#daily) use static files under `docs/games/`. Serve `docs` as the web root for local checks. Keep the shared scripts, styles and run hooks when refreshing a game from a standalone build. The hub reads device-local records. Daily scores reset by local calendar date.

## Measurement

The existing Greedy Bubble GA4 property receives events only after arcade opt-in on the production site. Test runs on localhost and embedded previews stay out of GA. A prior Greedy Bubble opt-in does not grant permission across games.

Use event-scoped dimensions for `game_id`, `game_mode`, `entry_point`, `target_game`, `from_game` and `end_reason` when building reports. Use `duration_ms` and `score` as numeric metrics. Compare scores within each game.

- Count distinct players with `game_start` by game. Divide players with a `retry` by starters to measure same-page replay. Reloading resets the run counter.
- Use `run_end` for duration and outcome. Closing a tab can leave an unmatched start. Filter out abandoned runs for score comparisons.
- For next-day retention, cohort first observed starters per game and count those with `return_play` and `days_since_first` equal to 1. Exclude cohorts whose next day is incomplete. Clearing storage or switching devices breaks continuity.
- Compare `daily_start` and `daily_complete` for daily participation. Completion means a scored attempt, including a loss. These overlap with standard run events.
- `arcade_select` counts hub selections. For recommendations, follow `recommendation_view` and `cross_game_click` by game and target, then `cross_game_start` by source and destination. The destination uses the link's from parameter, so shared links and reloads can affect attribution.
- `score_copied` measures copies, not confirmed shares. Use the shared events alone for comparisons to avoid double-counting legacy Greedy Bubble events.
