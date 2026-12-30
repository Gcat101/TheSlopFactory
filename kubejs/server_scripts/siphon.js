// Slop Factory - Junk Siphon
// The Siphon is the machine half of the pack's promise. Placed in the world, it
// periodically scans a small cube around itself and erases any junk block it
// finds, dropping Junk Dust in its place - the same thing the Cleaning Core
// does, just without the operator walking around.
//
// The registry of placed Siphons is kept on the shared KubeJS global so it
// survives a script reload. Stale entries are pruned on every sweep, and a
// Siphon that is broken is removed immediately. A Siphon placed before a world
// restart is picked up again by rehydrateSiphons(), which scans the ground
// around each online player for the block.

// How often (in server ticks) a Siphon does a sweep. 100 ticks = 5 seconds.
const SIPHON_INTERVAL_TICKS = 100

// How far from the Siphon it reaches, in blocks, on every axis. Deliberately
// small: the Siphon is a tidy machine, not a world-cleaner - that is what the
// purge command and the Core are for.
const SIPHON_RADIUS = 6

// How many junk blocks a single Siphon erases per sweep.
const SIPHON_BLOCKS_PER_SWEEP = 4

// How far around each player rehydrateSiphons() looks for Siphons that are not
// yet in the registry. Only used after a restart; 32 blocks keeps it cheap.
const SIPHON_REHYDRATE_RADIUS = 32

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

BlockEvents.placed('kubejs:junk_siphon', event => {
    try {
        const pos = event.block.pos
        if (!event.block.level.isOverworld()) {
            return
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
function rehydrateSiphons(server) {
    const level = server.overworld
    if (level == null) {
        return
    }
    const players = server.players
    const positions = global.SIPHON_POSITIONS

    players.forEach(player => {
        try {
            const px = Math.floor(player.x)
            const py = Math.floor(player.y)
            const pz = Math.floor(player.z)
            for (let dx = -SIPHON_REHYDRATE_RADIUS; dx <= SIPHON_REHYDRATE_RADIUS; dx++) {
                for (let dy = -16; dy <= 16; dy++) {
                    for (let dz = -SIPHON_REHYDRATE_RADIUS; dz <= SIPHON_REHYDRATE_RADIUS; dz++) {
                        const x = px + dx
                        const y = py + dy
                        const z = pz + dz
                        const key = siphonKey(x, y, z)
                        if (positions[key]) {
                            continue
                        }
                        if (isSiphonBlockAt(level, x, y, z)) {
                            registerSiphon(x, y, z)
                        }
                    }
                }
            }
        } catch (e) {
        }
    })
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

    return removed
}

let siphonTick = 0

ServerEvents.tick(event => {
    siphonTick++
    if (siphonTick % SIPHON_INTERVAL_TICKS !== 0) {
        return
    }

    const server = event.server
    if (server == null) {
        return
    }

    // Pick up any Siphon the registry has lost (e.g. after a world restart).
    // The rehydrate scan is a 65x33x65 volume per player, far too heavy to run
    // every 5-second sweep, so it only runs every 30 sweeps (~2.5 minutes).
    // Between runs the registry is authoritative.
    if (siphonTick % (SIPHON_INTERVAL_TICKS * 30) === 0) {
        try {
            rehydrateSiphons(server)
        } catch (e) {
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

// Operator readout: how many Siphons are registered and active.
ServerEvents.customCommand('slopfactory_siphons', event => {
    const player = event.entity
    if (player == null || !player.isPlayer()) {
        return
    }

    let count = 0
    try {
        count = Object.keys(global.SIPHON_POSITIONS || {}).length
    } catch (e) {
        count = 0
    }

    try {
        player.tell(Text.green('Junk Siphons active: ' + count))
    } catch (e) {
    }
})
