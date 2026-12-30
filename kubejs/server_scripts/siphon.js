// Slop Factory - Junk Siphon
// The Siphon is the machine half of the pack's promise. Placed in the world, it
// periodically scans a small cube around itself and erases any junk block it
// finds, dropping Junk Dust in its place - the same thing the Cleaning Core
// does, just without the operator walking around.
//
// The registry of placed Siphons is kept on the shared KubeJS global so it
// survives a script reload. Stale entries are pruned on every sweep, and a
// Siphon that is broken is removed immediately. A Siphon placed before a world
// restart is picked up again by the resumable rehydrate scan (stepRehydrate),
// which scans the ground around each online player for the block.

// How often (in server ticks) a Siphon does a sweep. 100 ticks = 5 seconds.
const SIPHON_INTERVAL_TICKS = 100

// How far from the Siphon it reaches, in blocks, on every axis. Deliberately
// small: the Siphon is a tidy machine, not a world-cleaner - that is what the
// purge command and the Core are for.
const SIPHON_RADIUS = 6

// How many junk blocks a single Siphon erases per sweep.
const SIPHON_BLOCKS_PER_SWEEP = 4

// How far around each player the rehydrate scan looks for Siphons that are not
// yet in the registry. Only used after a restart; 32 blocks keeps it cheap.
const SIPHON_REHYDRATE_RADIUS = 32

// A sweep that erases junk stamps the shared global.SIPHON_SWEEP_TICK with the
// Siphon tick it happened on. The Creep reads that flag (see dustingDayActive
// in junk_creep.js) and backs off for a few cycles, so a ring of Siphons can
// finish clearing a field instead of racing fresh junk that keeps landing
// behind them. The flag is self-timed: only a recent tick counts as live, so it
// decays on its own without anyone clearing it by hand. The pause itself is
// timed on the creep side (DUSTING_DAY_CYCLES), which keeps the two scripts
// from having to agree on a formula; slopfactory_creep reports whether it is
// live.
global.SIPHON_SWEEP_TICK = global.SIPHON_SWEEP_TICK || -1000000

// The placed Siphons, keyed by "x,y,z" -> { x, y, z }. Only the overworld is
// siphoned: the nether has no natural junk surface, and the end floor is itself
// junk, so stacking a Siphon out there would fight over the same blocks.
global.SIPHON_POSITIONS = global.SIPHON_POSITIONS || {}

function siphonKey(x, y, z) {
    return x + ',' + y + ',' + z
}

function siphonJunkIds() {
    return global.JUNK_BLOCK_IDS || []
}

// True when the block at this position is a Siphon, read live from the level.
function isSiphonBlockAt(level, x, y, z) {
    try {
        return String(level.getBlock(x, y, z).getId()) === 'kubejs:junk_siphon'
    } catch (e) {
        return false
    }
}

function registerSiphon(x, y, z) {
    global.SIPHON_POSITIONS[siphonKey(x, y, z)] = { x: x, y: y, z: z }
}

// NOTE: the Siphon is registered from the block-break/place events below, but
// those two events are NOT the whole story: a Siphon can also enter the world
// through a structure, a /setblock command, or a chunk-load without a player
// placing it. The rehydrate scan (stepRehydrate) covers those cases, so the
// placement handler only needs to handle the common case fast.
//
// The event's `block` accessor is a BlockContainerJS whose `level` may be the
// server level - read the position off it defensively, because a missing field
// here must never stop the Siphon from being registered.
BlockEvents.placed('kubejs:junk_siphon', event => {
    try {
        const block = event.block
        if (block == null) {
            return
        }
        const pos = block.pos
        if (pos == null) {
            return
        }
        // Only the overworld is siphoned. Read the level defensively: if it is
        // not exposed, register anyway and let the sweep prune a non-overworld
        // entry on its next pass.
        try {
            if (block.level != null && block.level.isOverworld && !block.level.isOverworld()) {
                return
            }
        } catch (e0) {
        }
        registerSiphon(pos.x, pos.y, pos.z)
    } catch (e) {
    }
})

BlockEvents.broken('kubejs:junk_siphon', event => {
    try {
        const pos = event.block.pos
        delete global.SIPHON_POSITIONS[siphonKey(pos.x, pos.y, pos.z)]
    } catch (e) {
    }
})

// Re-register any Siphon the registry has lost - for example one placed before
// the world was reloaded. Walks the cube around each online player and adds any
// Siphon that is missing. Siphons only ever work in loaded chunks, so only the
// chunks a player has loaded can hold a working Siphon anyway.
//
// The volume is ~139k positions per player (65x33x65), so walking it in one go
// froze the server for a moment on the tick it ran. The scan is therefore a
// resumable cursor: each call to stepRehydrate() looks at at most
// SIPHON_REHYDRATE_PER_STEP positions, and the next call picks up exactly where
// the last one stopped. A full pass still happens over a couple of seconds, but
// no single tick ever pays for all of it.
const SIPHON_REHYDRATE_PER_STEP = 400

// Resumable scan state. null when no scan is in progress.
let rehydrateCursor = null

function beginRehydrate(server) {
    try {
        const list = server.players
        if (list == null) {
            return null
        }
        // EntityArrayList is a java.util.ArrayList: toArray() hands back a plain
        // Java array, which Rhino exposes to JS as a normal array. The
        // index fallback covers a KubeJS build that only exposes list access.
        let players = null
        try {
            players = list.toArray()
        } catch (e) {
            players = null
        }
        if (players == null) {
            players = []
            const size = list.size()
            for (let i = 0; i < size; i++) {
                players.push(list.get(i))
            }
        }
        if (players.length === 0) {
            return null
        }
        return { players: players, playerIndex: 0, dx: -SIPHON_REHYDRATE_RADIUS, dy: -16, dz: -SIPHON_REHYDRATE_RADIUS }
    } catch (e) {
        return null
    }
}

// Advance the resumable scan by at most SIPHON_REHYDRATE_PER_STEP positions.
// Returns true while the scan still has work left.
function stepRehydrate(server) {
    const level = server.overworld
    if (level == null) {
        rehydrateCursor = null
        return false
    }
    if (rehydrateCursor == null) {
        rehydrateCursor = beginRehydrate(server)
        if (rehydrateCursor == null) {
            return false
        }
    }

    const positions = global.SIPHON_POSITIONS
    if (positions == null) {
        rehydrateCursor = null
        return false
    }
    const cursor = rehydrateCursor
    let looked = 0

    while (looked < SIPHON_REHYDRATE_PER_STEP) {
        if (cursor.playerIndex >= cursor.players.length) {
            rehydrateCursor = null
            return false
        }
        const player = cursor.players[cursor.playerIndex]
        let px = 0
        let py = 0
        let pz = 0
        try {
            px = Math.floor(player.x)
            py = Math.floor(player.y)
            pz = Math.floor(player.z)
        } catch (e) {
            cursor.playerIndex++
            cursor.dx = -SIPHON_REHYDRATE_RADIUS
            cursor.dy = -16
            cursor.dz = -SIPHON_REHYDRATE_RADIUS
            continue
        }

        const x = px + cursor.dx
        const y = py + cursor.dy
        const z = pz + cursor.dz
        const key = siphonKey(x, y, z)
        if (!positions[key]) {
            try {
                if (isSiphonBlockAt(level, x, y, z)) {
                    registerSiphon(x, y, z)
                }
            } catch (e) {
            }
        }
        looked++

        // Advance the cursor: z fastest, then y, then x, then the next player.
        cursor.dz++
        if (cursor.dz > SIPHON_REHYDRATE_RADIUS) {
            cursor.dz = -SIPHON_REHYDRATE_RADIUS
            cursor.dy++
            if (cursor.dy > 16) {
                cursor.dy = -16
                cursor.dx++
                if (cursor.dx > SIPHON_REHYDRATE_RADIUS) {
                    cursor.dx = -SIPHON_REHYDRATE_RADIUS
                    cursor.playerIndex++
                }
            }
        }
    }

    return true
}

// One sweep of a single Siphon: find up to SIPHON_BLOCKS_PER_SWEEP junk blocks
// within SIPHON_RADIUS and erase them, each leaving a speck of Junk Dust.
// Returns the number of blocks removed.
function siphonSweep(server, entry) {
    const level = server.overworld
    if (level == null) {
        return 0
    }

    const junk = siphonJunkIds()
    if (junk.length === 0) {
        return 0
    }

    let removed = 0
    // Walk the cube nearest-first: the Siphon eats the closest junk before
    // reaching further out.
    for (let r = 0; r <= SIPHON_RADIUS && removed < SIPHON_BLOCKS_PER_SWEEP; r++) {
        for (let dx = -r; dx <= r && removed < SIPHON_BLOCKS_PER_SWEEP; dx++) {
            for (let dy = -r; dy <= r && removed < SIPHON_BLOCKS_PER_SWEEP; dy++) {
                for (let dz = -r; dz <= r && removed < SIPHON_BLOCKS_PER_SWEEP; dz++) {
                    // Only the shell of radius r, so each radius is visited once.
                    if (Math.max(Math.abs(dx), Math.abs(dy), Math.abs(dz)) !== r) {
                        continue
                    }
                    const x = entry.x + dx
                    const y = entry.y + dy
                    const z = entry.z + dz
                    try {
                        const block = level.getBlock(x, y, z)
                        if (junk.indexOf(block.getId()) === -1) {
                            continue
                        }
                        block.set('minecraft:air')
                        try {
                            block.popItem(Item.of('kubejs:junk_dust'))
                        } catch (e) {
                        }
                        removed++
                    } catch (e) {
                    }
                }
            }
        }
    }

    // Tell the Creep a Siphon is working: as long as sweeps keep landing the
    // Creep holds off (see dustingDayActive in junk_creep.js), so a ring of
    // Siphons can finish clearing a field instead of racing blocks that keep
    // landing behind them. The flag decays on its own when the sweep goes quiet.
    if (removed > 0) {
        try {
            global.SIPHON_SWEEP_TICK = siphonTick
        } catch (e) {
        }
    }

    return removed
}

let siphonTick = 0

ServerEvents.tick(event => {
    siphonTick++

    const server = event.server
    if (server == null) {
        return
    }

    // Advance an in-progress rehydrate scan a slice every tick (bounded work:
    // SIPHON_REHYDRATE_PER_STEP lookups) so the sweep cadence below stays
    // independent of how long a full pass takes.
    if (rehydrateCursor != null) {
        try {
            stepRehydrate(server)
        } catch (e) {
            rehydrateCursor = null
        }
    }

    if (siphonTick % SIPHON_INTERVAL_TICKS !== 0) {
        return
    }

    // Pick up any Siphon the registry has lost (e.g. after a world restart).
    // The rehydrate scan is a 65x33x65 volume per player (~139k lookups), so it
    // is spread over ticks instead of being walked in one go. A fresh pass is
    // started on the very first sweep after a (re)load, so Siphons placed
    // before the restart come back immediately instead of after a delay, and
    // then every 30 sweeps (~2.5 minutes) thereafter. Between passes the
    // registry is authoritative.
    if (siphonTick === SIPHON_INTERVAL_TICKS || siphonTick % (SIPHON_INTERVAL_TICKS * 30) === 0) {
        try {
            if (rehydrateCursor == null) {
                rehydrateCursor = beginRehydrate(server)
            }
        } catch (e) {
            rehydrateCursor = null
        }
    }

    const positions = global.SIPHON_POSITIONS
    Object.keys(positions).forEach(key => {
        const entry = positions[key]
        try {
            const level = server.overworld
            if (level == null || !isSiphonBlockAt(level, entry.x, entry.y, entry.z)) {
                // The Siphon is gone (broken or the world changed under it):
                // drop the stale registration.
                delete positions[key]
                return
            }
            siphonSweep(server, entry)
        } catch (e) {
        }
    })
})

// Operator readout: how many Siphons are registered and active, plus the
// nearest few to the operator so a machine lost in the landscape (or one that
// came back after a restart) can actually be found again.
const SIPHON_LIST_LIMIT = 5

ServerEvents.customCommand('slopfactory_siphons', event => {
    const player = event.entity
    if (player == null || !player.isPlayer()) {
        return
    }

    let entries = []
    try {
        entries = Object.keys(global.SIPHON_POSITIONS || {}).map(key => global.SIPHON_POSITIONS[key])
    } catch (e) {
        entries = []
    }

    try {
        player.tell(Text.green('Junk Siphons active: ' + entries.length))
    } catch (e) {
    }

    if (entries.length === 0) {
        return
    }

    // Nearest-first, then report only the closest handful so the chat stays
    // readable with a big ring of Siphons.
    try {
        const px = player.x
        const py = player.y
        const pz = player.z
        entries.sort((a, b) => {
            const da = (a.x - px) * (a.x - px) + (a.y - py) * (a.y - py) + (a.z - pz) * (a.z - pz)
            const db = (b.x - px) * (b.x - px) + (b.y - py) * (b.y - py) + (b.z - pz) * (b.z - pz)
            return da - db
        })
        const parts = []
        const limit = Math.min(SIPHON_LIST_LIMIT, entries.length)
        for (let i = 0; i < limit; i++) {
            const e = entries[i]
            parts.push(e.x + ' ' + e.y + ' ' + e.z)
        }
        player.tell(Text.yellow('Nearest: ' + parts.join(', ')))
    } catch (e) {
    }
})

// Loot: the Siphon must drop itself when broken.
//
// KubeJS does not generate a loot table for a custom block, so without one the
// machine would simply vanish when mined - a brutal loss for a craft that
// costs a Cleaning Core. A plain self-drop table fixes that, and because it
// goes through the normal loot path (addSimpleBlock) the block still needs the
// right tool (requiresTool(true) is set in the startup script) to drop.
ServerEvents.blockLootTables(event => {
    // BlockStatePredicate.of() turns the block id string into the predicate
    // the loot API expects (Rhino does not coerce a bare string to the
    // interface on its own).
    event.addSimpleBlock(BlockStatePredicate.of('kubejs:junk_siphon'))
})

// Harvesting: the Siphon is registered with requiresTool(true), so a pickaxe
// (the mineable/pickaxe tag) is what lets it drop. Without this tag the block
// would be unbreakable-with-drops no matter how long you swung at it.
ServerEvents.tags('block', event => {
    event.add('minecraft:mineable/pickaxe', 'kubejs:junk_siphon')
})
