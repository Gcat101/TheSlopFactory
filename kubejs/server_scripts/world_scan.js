// Slop Factory - World Scan & Mass Purge
// The Creep keeps depositing junk across the world, and the operator's job is
// to leave no junk behind. Hand-cleaning is the intended early game; these two
// commands are the late-game sweep, so a factory that is fully automated can
// clear the rubble it left behind without walking every block.
//
//   /kubejs custom_command slopfactory_count
//       Read-only. Counts every junk block within 48 blocks of the player,
//       broken down by block id.
//   /kubejs custom_command slopfactory_purge
//       Purges every junk block within 48 blocks of the player. The work is
//       sliced across server ticks (a few hundred blocks per tick) so a big
//       purge never stalls the server, and every block pays out Junk Dust and
//       bumps the same purification counter the Cleaning Core uses.
//
// Both read the shared JUNK_BLOCK_IDS list from cleaning_world.js, so they can
// never disagree with the Creep, the tags or the Cleaning Core about what
// counts as junk.

// How far the scan reaches around the player, on every axis.
const SCAN_RADIUS = 48

// How many candidate positions are examined per server tick. The scan walks a
// cube, and 97^3 is about 900k positions - far too many to examine in one tick,
// so the scan itself is sliced too. ~20k positions per tick keeps a full scan
// under a second while leaving the server responsive.
const SCAN_PER_TICK = 20000

function junkIdList() {
    return global.JUNK_BLOCK_IDS || []
}

// Walks the cube around the origin, examining SCAN_PER_TICK positions per tick
// and collecting any junk block it finds. Calls `done(found)` once the whole
// volume has been walked. `found` is an array of [x, y, z] triples.
function scanForJunk(level, ox, oy, oz, radius, server, done) {
    const junk = junkIdList()
    const found = []

    // Cursor over the cube. Indexed as a flat counter so the slice can pick up
    // exactly where the last tick left off.
    const side = radius * 2 + 1
    const total = side * side * side
    let cursor = 0

    function slice() {
        const limit = Math.min(cursor + SCAN_PER_TICK, total)
        for (; cursor < limit; cursor++) {
            // Split the flat index back into (dx, dy, dz).
            const x = cursor % side
            const y = Math.floor(cursor / side) % side
            const z = Math.floor(cursor / (side * side))
            const dx = x - radius
            const dy = y - radius
            const dz = z - radius

            // Sphere, not cube: skip the corners so the 48-block scan is round.
            if (dx * dx + dy * dy + dz * dz > radius * radius) {
                continue
            }

            try {
                const id = level.getBlock(ox + dx, oy + dy, oz + dz).getId()
                if (junk.indexOf(id) !== -1) {
                    found.push([ox + dx, oy + dy, oz + dz])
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
            done(found)
        }
    }

    slice()
}

// Read-only: report what junk is in range, by block id.
ServerEvents.customCommand('slopfactory_count', event => {
    const player = event.entity
    if (player == null || !player.isPlayer()) {
        return
    }

    const level = player.level
    const server = player.server
    const px = Math.floor(player.x)
    const py = Math.floor(player.y)
    const pz = Math.floor(player.z)

    if (server == null) {
        return
    }

    try {
        player.tell(Text.yellow('Scanning ' + SCAN_RADIUS + ' blocks around you...'))
    } catch (e) {
    }

    scanForJunk(level, px, py, pz, SCAN_RADIUS, server, found => {
        const tally = {}
        found.forEach(p => {
            try {
                const id = level.getBlock(p[0], p[1], p[2]).getId()
                tally[id] = (tally[id] || 0) + 1
            } catch (e) {
            }
        })

        const lines = []
        Object.keys(tally).sort((a, b) => tally[b] - tally[a]).forEach(id => {
            lines.push(id + ' x' + tally[id])
        })

        try {
            player.tell(Text.green('Junk within ' + SCAN_RADIUS + ' blocks: ' + found.length))
            if (lines.length > 0) {
                player.tell(Text.yellow('  ' + lines.join(', ')))
            }
        } catch (e) {
        }
    })
})

// Write: purge every junk block in range, sliced across server ticks.
ServerEvents.customCommand('slopfactory_purge', event => {
    const player = event.entity
    if (player == null || !player.isPlayer()) {
        return
    }

    const level = player.level
    const server = player.server
    const px = Math.floor(player.x)
    const py = Math.floor(player.y)
    const pz = Math.floor(player.z)

    if (server == null) {
        return
    }

    try {
        player.tell(Text.yellow('Scanning ' + SCAN_RADIUS + ' blocks around you...'))
    } catch (e) {
    }

    scanForJunk(level, px, py, pz, SCAN_RADIUS, server, positions => {
        if (positions.length === 0) {
            try {
                player.tell(Text.green('No junk within ' + SCAN_RADIUS + ' blocks - nothing to purge.'))
            } catch (e) {
            }
            return
        }

        try {
            player.tell(Text.yellow('Purging ' + positions.length + ' junk blocks...'))
        } catch (e) {
        }

        let index = 0
        let cleaned = 0

        function nextSlice() {
            if (index >= positions.length) {
                try {
                    player.tell(Text.green('Purge complete: ' + cleaned + ' junk blocks erased.'))
                } catch (e) {
                }
                return
            }

            const end = Math.min(index + 256, positions.length)
            for (; index < end; index++) {
                const p = positions[index]
                try {
                    const block = level.getBlock(p[0], p[1], p[2])
                    // Re-read the live id: another purge, a player or the Creep
                    // may have changed this position since the scan ran.
                    if (junkIdList().indexOf(block.getId()) === -1) {
                        continue
                    }
                    block.set('minecraft:air')
                    try {
                        block.popItem(Item.of('kubejs:junk_dust'))
                    } catch (e) {
                    }
                    try {
                        const tag = player.persistentData
                        tag.putInt('slopCleanedCount', (tag.getInt('slopCleanedCount') || 0) + 1)
                    } catch (e) {
                    }
                    cleaned++
                } catch (e) {
                }
            }

            if (index < positions.length) {
                try {
                    server.scheduleInTicks(1, nextSlice)
                } catch (e) {
                }
            } else {
                try {
                    player.tell(Text.green('Purge complete: ' + cleaned + ' junk blocks erased.'))
                } catch (e) {
                }
            }
        }

        try {
            server.scheduleInTicks(1, nextSlice)
        } catch (e) {
        }
    })
})

// Operator quality-of-life: `/kubejs custom_command slopfactory_help`
// prints every Slop Factory command in one place, so an operator who forgets
// the names does not have to dig through the Operator's Manual. Read-only.
ServerEvents.customCommand('slopfactory_help', event => {
    const player = event.entity
    if (player == null || !player.isPlayer()) {
        return
    }

    const lines = [
        '/kubejs custom_command slopfactory_help - this list',
        '/kubejs custom_command slopfactory_progress - junk blocks purified so far',
        '/kubejs custom_command slopfactory_cleannear - count junk within 8 blocks',
        '/kubejs custom_command slopfactory_scan - dirtiest 16x16 columns around you',
        '/kubejs custom_command slopfactory_creep - current junk Creep tier',
        '/kubejs custom_command slopfactory_count - junk within 48 blocks, by type',
        '/kubejs custom_command slopfactory_purge - erase all junk within 48 blocks',
        '/kubejs custom_command slopfactory_siphons - active Siphons and the nearest',
    ]

    try {
        player.tell(Text.yellow('Slop Factory commands:'))
        lines.forEach(line => {
            player.tell(Text.green('  ' + line))
        })
    } catch (e) {
    }
})
