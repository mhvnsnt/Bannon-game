'use strict';
/**
 * BANNON CAS part-swap — persistence.
 *
 * Owner rule: Story / Career / Universe PERSIST (durable save);
 * Exhibition does NOT stick — it is a session overlay only, discarded
 * on endSession. This file implements that split and nothing else:
 * no mode silently writes to the durable store, and no durable write
 * happens from an exhibition session.
 *
 * Durable store: one JSON file. Roster shape is plain JSON throughout
 * (see src/cas-swap.js), so save/load is a straight serialise round-trip.
 * A save stamps { savedAt, mode } so a later reader can tell which mode
 * wrote it. Exhibition sessions never call save().
 */

const fs = require('fs');
const path = require('path');
const engine = require('./cas-swap');

const PERSISTENT_MODES = ['story', 'career', 'universe'];
const ALL_MODES = [...PERSISTENT_MODES, 'exhibition'];

function clone(obj) {
  return JSON.parse(JSON.stringify(obj));
}

class DurableStore {
  constructor(filePath) {
    if (!filePath) throw new Error('DurableStore needs a file path.');
    this.filePath = filePath;
  }

  exists() {
    return fs.existsSync(this.filePath);
  }

  save(roster, mode) {
    if (!PERSISTENT_MODES.includes(mode)) {
      return { ok: false, code: 'NOT_PERSISTENT_MODE',
        reason: `Mode "${mode}" does not persist. Only ${PERSISTENT_MODES.join(', ')} write to the durable store.` };
    }
    const payload = { format: 'bannon-cas-swap/1', savedAt: new Date().toISOString(), mode, roster };
    fs.mkdirSync(path.dirname(this.filePath), { recursive: true });
    fs.writeFileSync(this.filePath, JSON.stringify(payload, null, 2) + '\n', 'utf8');
    return { ok: true, file: this.filePath, mode };
  }

  load() {
    if (!this.exists()) return { ok: false, code: 'NO_SAVE', reason: `No durable save at ${this.filePath}.` };
    const payload = JSON.parse(fs.readFileSync(this.filePath, 'utf8'));
    if (payload.format !== 'bannon-cas-swap/1' || !payload.roster) {
      return { ok: false, code: 'BAD_SAVE', reason: `Durable save at ${this.filePath} is not a bannon-cas-swap/1 save.` };
    }
    return { ok: true, mode: payload.mode, savedAt: payload.savedAt, roster: payload.roster };
  }
}

/**
 * A session binds a mode to a roster.
 *  - story / career / universe: edits apply to the live roster and are
 *    saved to the durable store on every successful apply (write-through).
 *  - exhibition: edits apply to a deep copy (overlay). endSession()
 *    discards the overlay; the durable store is never touched.
 */
function beginSession(store, mode, roster) {
  if (!ALL_MODES.includes(mode)) {
    return { ok: false, code: 'INVALID_MODE',
      reason: `Unknown mode "${mode}". Modes: ${ALL_MODES.join(', ')}.` };
  }
  const session = {
    mode,
    store,
    persistent: PERSISTENT_MODES.includes(mode),
    // Exhibition works on an overlay copy; persistent modes on the roster itself.
    roster: PERSISTENT_MODES.includes(mode) ? roster : clone(roster),
    ended: false,
  };
  return { ok: true, session };
}

function applyInSession(session, characterId, partId, opts, extraParts) {
  if (session.ended) {
    return { ok: false, code: 'SESSION_ENDED', reason: 'Session has ended; start a new session.' };
  }
  const result = engine.applyPart(session.roster, characterId, partId, opts, extraParts);
  if (!result.ok) return result;
  if (session.persistent) {
    const saved = session.store.save(session.roster, session.mode);
    if (!saved.ok) return saved;
    result.persisted = true;
    result.savedTo = saved.file;
  } else {
    result.persisted = false;
    result.overlayOnly = true;
  }
  return result;
}

function endSession(session) {
  if (session.ended) {
    return { ok: false, code: 'SESSION_ENDED', reason: 'Session already ended.' };
  }
  session.ended = true;
  if (session.persistent) {
    const saved = session.store.save(session.roster, session.mode);
    return { ok: saved.ok, discarded: false, persisted: saved.ok, mode: session.mode };
  }
  // Exhibition: overlay is dropped. Nothing is written.
  return { ok: true, discarded: true, persisted: false, mode: session.mode,
    note: 'Exhibition overlay discarded; durable save untouched.' };
}

module.exports = { DurableStore, PERSISTENT_MODES, ALL_MODES, beginSession, applyInSession, endSession };
