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

// Blocks that make good ground for junk to appear on. Kept to clean natural
// surface blocks so the creep never buries a player's build or a machine: it
// only lands on clean natural ground and their families.
//
// On top of the ground whitelist, placement requires skylight above the spot
// (see tryPlaceJunk), so a stone or dirt floor inside a roofed base is safe.
//
// NOTE: only CLEAN ground belongs here. Blocks that are themselves junk
// (stone, dirt, sand, gravel, rooted_dirt, ...) are deliberately NOT in this
// list, so the creep never stacks junk on top of junk. grass_block, podzol,
// mycelium and snow_block are clean surfaces, so junk can appear on them - and
// the isJunk() guard below keeps that true even if the junk list grows later.
const GROUND_IDS = [
    'minecraft:grass_block',
    'minecraft:podzol',
    'minecraft:mycelium',
    'minecraft:snow_block'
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

// True when the id is in the shared junk list. Guarding placement with this
// means a junk block can never end up as ground for more junk, even if the
// whitelist and the junk list drift apart later.
function isJunk(id) {
    return junkIds().indexOf(id) !== -1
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
    // Only the overworld creep: the nether has no sky light so nothing would
    // ever pass the skylight check, and the end's floor is end_stone (which is
    // junk itself, so stacking junk on it would just hide the problem). The
    // overworld check happens before anything else, so it is never a per-block
    // cost in the other dimensions.
    if (!level.isOverworld()) {
        return false
    }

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

        const groundId = ground.getId()
        const aboveId = above.getId()

        // Only clutter clean natural ground: GROUND_IDS holds no junk blocks,
        // and isJunk() double-checks the shared junk list, so a junk block can
        // never be the surface another junk block lands on.
        if (!isGround(groundId) || isJunk(groundId)) {
            continue
        }

        // Only onto open air, and only where the sky is visible - a roofed or
        // underground floor has air above it but no sky light, so it is left
        // alone. The isJunk(aboveId) check stops junk from being stuffed into
        // an existing junk block's space (junk on junk), too.
        if (aboveId === 'minecraft:air' && !isJunk(aboveId) && above.getCanSeeSky()) {
            above.set(randomJunkId())
            return true
        }
    }

    return false
}

// Operator quality-of-life: `/kubejs custom_command slopfactory_cleannear`
// scans a small 16x16x8 cube around the player for junk blocks and reports
// how many are inside it. Handy for checking a base boundary before building
// and for finding the last stragglers the Creep left behind. Read-only: it
// never changes the world. KubeJS's custom command argument is a single word,
// so the scan radius is fixed (8 blocks horizontally, 4 vertically).
ServerEvents.customCommand('slopfactory_cleannear', event => {
    const player = event.entity
    if (player == null || !player.isPlayer()) {
        return
    }

    const level = player.level
    const junk = junkIds()
    const px = Math.floor(player.x)
    const py = Math.floor(player.y)
    const pz = Math.floor(player.z)
    let found = 0

    for (let dx = -8; dx <= 8; dx++) {
        for (let dy = -4; dy <= 4; dy++) {
            for (let dz = -8; dz <= 8; dz++) {
                const id = level.getBlock(px + dx, py + dy, pz + dz).getId()
                if (junk.indexOf(id) !== -1) {
                    found++
                }
            }
        }
    }

    try {
        player.tell(Text.green('Junk blocks within 8 blocks: ' + found))
    } catch (e) {
    }
})

// Escalation: the longer a world has been running, the harder the Creep
// pushes back. Every ESCALATION_TICKS of server uptime the creep deposits one
// extra block per cycle, up to CREEP_MAX_BLOCKS_PER_TICK. This keeps the
// mid/late game from going quiet once the player automates - there is always
// more junk to feed the Slop Factory.
const ESCALATION_TICKS = 24000       // one Minecraft day = one tier up
const CREEP_MAX_BLOCKS_PER_TICK = 6

let creepTick = 0

// How many blocks the Creep lays down per cycle right now. Starts at the
// baseline (CREEP_BLOCKS_PER_TICK) and steps up once per in-game day, capped.
function creepBlocksPerCycle() {
    const tiers = Math.floor(creepTick / ESCALATION_TICKS)
    const scaled = CREEP_BLOCKS_PER_TICK + tiers
    return scaled > CREEP_MAX_BLOCKS_PER_TICK ? CREEP_MAX_BLOCKS_PER_TICK : scaled
}

// Slop Factory - Dusting Day
// A player who has placed a Siphon wants to see the Creep back off while the
// machine works. A Siphon that erases junk stamps a self-timed flag on the
// shared global (global.SIPHON_SWEEP_TICK, written by siphon.js); while that
// flag is recent the Creep holds its fire, so a ring of Siphons can finish
// clearing a field instead of racing blocks that keep landing behind it. The
// flag decays on its own a few cycles after the last sweep, and nothing here
// ever stops junk creeping back in once the machines go quiet.

// How many creep cycles the Creep stays off after a Siphon sweep. Three cycles
// (~90 seconds) is long enough for a ring of Siphons to finish a field and short
// enough that the Creep returns the moment the machines stop.
const DUSTING_DAY_CYCLES = 3

// True while a Siphon has swept recently: the Creep then skips its deposit for
// this cycle so the machines get a clean run at the field.
function dustingDayActive() {
    try {
        const last = global.SIPHON_SWEEP_TICK
        if (last == null) {
            return false
        }
        // Both are server tick counters since script load, so the difference is
        // elapsed time; a negative value (after a reload) reads as not recent.
        const age = creepTick - last
        return age >= 0 && age <= DUSTING_DAY_CYCLES * CREEP_INTERVAL_TICKS
    } catch (e) {
        return false
    }
}

ServerEvents.tick(event => {
    creepTick++
    if (creepTick % CREEP_INTERVAL_TICKS !== 0) {
        return
    }

    const server = event.server
    if (server == null) {
        return
    }

    // Dusting Day: a Siphon that is actively sweeping keeps the Creep off the
    // field for a few cycles, so the machine gets a clean run at the junk around
    // it instead of racing blocks that land behind it. The flag decays on its
    // own, so the Creep always comes back once the Siphon goes quiet.
    if (dustingDayActive()) {
        return
    }

    const blocksPerCycle = creepBlocksPerCycle()

    const players = server.players
    players.forEach(player => {
        const level = player.level
        if (level == null) {
            return
        }

        for (let i = 0; i < blocksPerCycle; i++) {
            for (let attempt = 0; attempt < CREEP_ATTEMPTS_PER_BLOCK; attempt++) {
                if (tryPlaceJunk(level, player)) {
                    break
                }
            }
        }
    })
})

// Operator quality-of-life: `/kubejs custom_command slopfactory_scan`
// reports how many of the 16x16 columns near the player still hold junk, and
// how bad the dirtiest one is. It uses the same shared junk list as the Creep
// and the Cleaning Core, and is read-only: it never changes the world.
// KubeJS's custom command argument is a single word, so the scan radius is
// fixed - the chunk the player stands in plus its eight neighbours, and only
// the slice of height the player can see (16 blocks up, 8 down).
//
// The volume is 3x3 chunks x 16 x 16 x 25 = 57,600 block lookups, which is far
// too much to walk in one tick (it froze the server for a few frames when the
// command ran). It is therefore sliced: SCAN_COMMAND_PER_TICK positions are examined
// per server tick and the scan resumes on the next tick with a fresh slice, so
// a chat command never stalls the game. Mirrors the slicing used by the
// 48-block purge in world_scan.js.
const SCAN_COMMAND_PER_TICK = 4000

ServerEvents.customCommand('slopfactory_scan', event => {
    const player = event.entity
    if (player == null || !player.isPlayer()) {
        return
    }

    const level = player.level
    const junk = junkIds()
    const px = Math.floor(player.x)
    const py = Math.floor(player.y)
    const pz = Math.floor(player.z)
    const CHUNK = 16

    // The chunk cell the player is standing in, in chunk coordinates.
    const centreX = Math.floor(px / CHUNK)
    const centreZ = Math.floor(pz / CHUNK)

    // Flat cursor over the 3x3 chunk block: 0..8 select the column cell,
    // then dx, dz and dy walk the 16x16x25 slice of each cell.
    const CELLS = 9
    const dxLen = CHUNK
    const dzLen = CHUNK
    const dyLen = 25 // dy from -8 to 16 inclusive
    const perCell = dxLen * dzLen * dyLen
    const total = CELLS * perCell
    let cursor = 0
    let dirty = 0
    let worst = 0
    let cellFound = 0
    let cellIndex = -1

    function cellCoords(cell) {
        // cell is 0..8 -> cx offset from centre (-1..1), cz offset (-1..1)
        const cx = centreX - 1 + (cell % 3)
        const cz = centreZ - 1 + Math.floor(cell / 3)
        return [cx * CHUNK, cz * CHUNK]
    }

    const server = event.server

    function slice() {
        const limit = Math.min(cursor + SCAN_COMMAND_PER_TICK, total)
        for (; cursor < limit; cursor++) {
            const cell = Math.floor(cursor / perCell)
            if (cell !== cellIndex) {
                // Flush the previous cell before starting the next one.
                if (cellIndex !== -1 && cellFound > 0) {
                    dirty++
                    if (cellFound > worst) {
                        worst = cellFound
                    }
                }
                cellIndex = cell
                cellFound = 0
            }
            const within = cursor % perCell
            const dy = Math.floor(within / (dxLen * dzLen)) - 8
            const rem = within % (dxLen * dzLen)
            const dx = Math.floor(rem / dzLen)
            const dz = rem % dzLen
            const [baseX, baseZ] = cellCoords(cell)
            try {
                const id = level.getBlock(baseX + dx, py + dy, baseZ + dz).getId()
                if (junk.indexOf(id) !== -1) {
                    cellFound++
                }
            } catch (e) {
            }
        }

        if (cursor < total) {
            try {
                server.scheduleInTicks(1, slice)
            } catch (e) {
            }
        } else {
            // Flush the last cell.
            if (cellIndex !== -1 && cellFound > 0) {
                dirty++
                if (cellFound > worst) {
                    worst = cellFound
                }
            }
            try {
                player.tell(Text.green('Dirty 16x16 columns around you: ' + dirty + ' (dirtiest has ' + worst + ' junk blocks)'))
            } catch (e) {
            }
        }
    }

    slice()
})

// Operator quality-of-life: `/kubejs custom_command slopfactory_creep`
// reports how hard the Creep is currently pressing: the escalation tier and
// how many blocks it deposits per cycle. Read-only.
ServerEvents.customCommand('slopfactory_creep', event => {
    const player = event.entity
    if (player == null || !player.isPlayer()) {
        return
    }

    const tier = Math.floor(creepTick / ESCALATION_TICKS)
    const perCycle = creepBlocksPerCycle()

    const paused = dustingDayActive()

    try {
        player.tell(Text.green('Junk Creep: tier ' + tier + ' - ' + perCycle + ' blocks per cycle' + (paused ? ' (paused: Siphon Dusting Day)' : '')))
    } catch (e) {
    }
})
