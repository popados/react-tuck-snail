import { SLOW_AND_STEADY } from '@/games/slow-and-steady/game'
import { THE_LONG_WAY_ROUND } from '@/games/the-long-way-round/game'

// Every game on the Games page, in the order they are shown. Each game lives in
// its own folder (its map, rooms and copy) and runs on the shared engine in
// src/games/engine.
export const GAMES = [SLOW_AND_STEADY, THE_LONG_WAY_ROUND]
export const gameBySlug = (slug) => GAMES.find((g) => g.slug === slug)
