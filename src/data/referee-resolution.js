'use strict';
/**
 * JCW Lunacy referee resolution — SHOW-SCOPED, never global.
 *
 * Source (2K26 mod pack, T-MAX INSTALLATION INSTRUCTIONS.md):
 *   "The included CAK also contains a Referee texture replacement for
 *   Standard Referee 3 to change him to JCW Referee Jeff the Ref.
 *   Make sure for Create-a-Show to select Standard Referee 3 in the
 *   referee section when creating the JCW LUNACY show."
 * In 2K26 that is a GLOBAL bake-over: the texture inside the CAK replaces
 * Standard Referee 3 everywhere. Bannon must NOT copy that behaviour.
 *
 * Bannon rule (owner-approved 2026-11-22):
 *   - Base referee is Standard Referee 3 for EVERY show.
 *   - Only the JCW Lunacy show resolves to Jeff the Ref. Its canonical
 *     show id is 'jcw_main_event' (see JCW_SHOW_GUEST_STARS.json, the
 *     unified brick in this directory); 'jcw_lunacy' (the arena id) is
 *     accepted as an alias for the same show, because picker data keys
 *     shows by arena id. Both keys mean the same show — nothing else does.
 *   - The NETFED rebrand does NOT get Jeff (NETFED strips JCW branding;
 *     Jeff is JCW branding). Netfed keeps Standard Referee 3.
 *   - Referee follows the SHOW, not the wrestler: Tarzanian Devil
 *     guesting in netfed / exhibition does NOT carry Jeff with him.
 *   - The base standard_referee_3 asset is never modified.
 *
 * No referee stats, moves, or model are defined here — Jeff the Ref is a
 * referee skin/identity only. Nothing is invented about how he refs.
 */

const STANDARD_REFEREE_3 = Object.freeze({
  id: 'standard_referee_3',
  displayName: 'Standard Referee 3',
  scope: 'global-default',
});

const JEFF_THE_REF = Object.freeze({
  id: 'jeff_the_ref',
  displayName: 'Jeff the Ref',
  base: 'standard_referee_3',
  scope: 'show-scoped',
  showId: 'jcw_lunacy',
});

// The ONLY show that gets Jeff. Two keys, one show on purpose:
// 'jcw_main_event' is the canonical show id (unified brick
// JCW_SHOW_GUEST_STARS.json); 'jcw_lunacy' is the arena-id alias.
// Adding a show here is a deliberate decision, never a default.
const JEFF_SHOWS = Object.freeze(['jcw_main_event', 'jcw_lunacy']);

/**
 * Resolve the referee for a show.
 * @param {string|null|undefined} showId
 * @returns {{id:string, displayName:string, scope:string, base?:string, showId?:string}}
 *   jeff_the_ref when showId is 'jcw_main_event' or its alias 'jcw_lunacy',
 *   otherwise standard_referee_3.
 */
function resolveReferee(showId) {
  if (typeof showId === 'string' && JEFF_SHOWS.includes(showId)) {
    return JEFF_THE_REF;
  }
  return STANDARD_REFEREE_3;
}

/**
 * True only for the JCW Lunacy show. Use for any UI that offers the
 * Jeff skin (Create-A-Show referee picker, match setup).
 */
function isJeffShow(showId) {
  return typeof showId === 'string' && JEFF_SHOWS.includes(showId);
}

module.exports = { resolveReferee, isJeffShow, STANDARD_REFEREE_3, JEFF_THE_REF, JEFF_SHOWS };
