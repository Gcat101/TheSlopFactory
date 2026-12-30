// Slop Factory - Junk Creeps Back
// The pack's premise: junk blocks naturally appear in the world. Without this
// script the world starts clean-ish and the Slop Factory has nothing to do.
// Once per player per ~30 seconds a couple of blocks of junk are deposited on
// exposed, skylit natural ground near them, so the factory always has fresh
// feed-stock and the Cleaning Core always has a job.
//
// The junk list lives in cleaning_world.js (JUNK_BLOCK_IDS) and is shared with
// the c:junk_blocks tags and the in-world cleaning listeners, so the blocks
// that creep in are exactly the blocks the Core can erase.

// How often (in server ticks) the creep runs. 600 ticks = 30 seconds.
const CREEP_INTERVAL_TICKS = 600

// How many blocks of junk are deposited per creep tick, per player.
const CREEP_BLOCKS_PER_TICK = 2

// How many candidate spots are tested per block deposited. Junk only lands on
// exposed, skylit natural ground, so many candidates are rejected (underground,
// under a roof, inside a player's base) - the extra attempts keep the creep from
// being invisible in built-up areas.
const CREEP_ATTEMPTS_PER_BLOCK = 12

// How far from the player (in blocks, horizontal) junk may appear.
const CREEP_RADIUS = 16

// Blocks that make good ground for junk to appear on. Kept to natural surface
// blocks so the creep never buries a player's build or a machine: it only
// lands on grass/dirt/stone/sand/gravel/snow and their families.
//
// On top of the ground whitelist, placement requires skylight above the spot
// (see tryPlaceJunk), so a stone or dirt floor inside a roofed base is safe.
const GROUND_IDS = [
    'minecraft:grass_block',
    'minecraft:dirt',
    'minecraft:coarse_dirt',
    'minecraft:rooted_dirt',
    'minecraft:podzol',
    'minecraft:mycelium',
    'minecraft:stone',
    'minecraft:granite',
    'minecraft:diorite',
    'minecraft:andesite',
    'minecraft:deepslate',
    'minecraft:tuff',
    'minecraft:calcite',
    'minecraft:sand',
    'minecraft:red_sand',
    'minecraft:gravel',
    'minecraft:clay',
    'minecraft:snow_block',
    'minecraft:basalt',
    'minecraft:blackstone',
    'minecraft:netherrack',
    'minecraft:end_stone'
]

function isGround(id) {
    return GROUND_IDS.indexOf(id) !== -1
}

// The shared junk block list from cleaning_world.js. Each script file has its
// own scope, so this is read off the global object at call time (rather than
// at load time) so load order never matters.
function junkIds() {
    return global.JUNK_BLOCK_IDS || []
}

// Pick a random junk block id from the shared list.
function randomJunkId() {
    const ids = junkIds()
    if (ids.length === 0) {
        return 'minecraft:cobblestone'
    }
    return ids[Math.floor(Math.random() * ids.length)]
}

// Try to drop one block of junk on exposed, skylit natural ground near the
// player. Returns true when a block was actually placed.
//
// The skylight check is what keeps the creep out of a player's base: a floor
// block with air above it but a roof overhead has no sky light, so it is never
// touched. Junk only appears on ground you can see the sky from - the same
// exposed ground the manual promises.
function tryPlaceJunk(level, player) {
    // Random horizontal offset around the player.
    const dx = Math.floor((Math.random() * 2 - 1) * CREEP_RADIUS)
    const dz = Math.floor((Math.random() * 2 - 1) * CREEP_RADIUS)
    const x = Math.floor(player.x) + dx
    const z = Math.floor(player.z) + dz

    // Search downwards from a little above the player for the first ground
    // block, then place the junk on top of it.
    const top = Math.floor(player.y) + 6
    const bottom = Math.floor(player.y) - 12
    for (let y = top; y >= bottom; y--) {
        const ground = level.getBlock(x, y, z)
        const above = level.getBlock(x, y + 1, z)

        if (isGround(ground.getId()) && above.getId() === 'minecraft:air' && above.getCanSeeSky()) {
            above.set(randomJunkId())
            return true
        }
    }

    return false
}

let creepTick = 0

ServerEvents.tick(event => {
    creepTick++
    if (creepTick % CREEP_INTERVAL_TICKS !== 0) {
        return
    }

    const players = event.server.players
    players.forEach(player => {
        const level = player.level
        if (level == null) {
            return
        }

        for (let i = 0; i < CREEP_BLOCKS_PER_TICK; i++) {
            for (let attempt = 0; attempt < CREEP_ATTEMPTS_PER_BLOCK; attempt++) {
                if (tryPlaceJunk(level, player)) {
                    break
                }
            }
        }
    })
})
