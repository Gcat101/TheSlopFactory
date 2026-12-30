// Slop Factory - In-World Cleaning
// The pack's namesake: the Cleaning Core is a real tool, not just a quest item.
// Right-clicking a junk block while holding a Cleaning Core erases the junk
// from the world. Sneak while right-clicking to sweep the eight junk blocks
// around it on the same layer. This is the literal goal of the Slop Factory -
// leave no junk behind.

// Every block that counts as "world junk". This is the single source of truth
// for the pack's junk list: the `c:junk_blocks` tags below are built from it,
// and the in-world cleaning listeners cover exactly the same ids.
// Stored on the shared KubeJS global so other server scripts (junk_creep.js)
// can read the same list. Each script file has its own scope, so a plain
// top-level const would not be visible outside this file.
global.JUNK_BLOCK_IDS = [
    'minecraft:cobblestone',
    'minecraft:mossy_cobblestone',
    'minecraft:stone',
    'minecraft:granite',
    'minecraft:diorite',
    'minecraft:andesite',
    'minecraft:gravel',
    'minecraft:dirt',
    'minecraft:coarse_dirt',
    'minecraft:sand',
    'minecraft:red_sand',
    'minecraft:clay',
    'minecraft:netherrack',
    'minecraft:end_stone',
    'minecraft:deepslate',
    'minecraft:cobbled_deepslate',
    'minecraft:tuff',
    'minecraft:calcite',
    'minecraft:soul_sand',
    'minecraft:soul_soil',
    'minecraft:basalt',
    'minecraft:blackstone',
    'minecraft:rooted_dirt',
    'minecraft:dripstone_block',
    'minecraft:pointed_dripstone'
]

// Local alias so this file can still read the list directly.
const JUNK_BLOCK_IDS = global.JUNK_BLOCK_IDS

// Register BOTH tags from the same list so the crafting tag and the in-world
// cleaning mechanic can never drift apart.
ServerEvents.tags('item', event => {
    event.add('c:junk_blocks', JUNK_BLOCK_IDS)
})

ServerEvents.tags('block', event => {
    event.add('c:junk_blocks', JUNK_BLOCK_IDS)
})

// Same list under the Forge-style `forge:junk_blocks` name so other mods'
// recipe/tag browsers (JEI, Mekanism) and any tag lookup that prefers the
// forge namespace resolve the same blocks.
ServerEvents.tags('item', event => {
    event.add('forge:junk_blocks', JUNK_BLOCK_IDS)
})

ServerEvents.tags('block', event => {
    event.add('forge:junk_blocks', JUNK_BLOCK_IDS)
})

// True when the block at this position is one of the pack's junk blocks.
// Read from the shared list at call time, so the sweep below and the
// per-id listeners can never disagree about what counts as junk.
function isJunkBlock(block) {
    try {
        return JUNK_BLOCK_IDS.indexOf(block.getId()) !== -1
    } catch (e) {
        return false
    }
}

// Is the operator holding the sneak key? Vanilla's Entity.isShiftKeyDown() is
// the exposed name; a couple of aliases are tried as a guard so a rename in a
// future KubeJS build can never break the sweep (or the cleaning itself).
function isSneaking(player) {
    try {
        return player.isShiftKeyDown()
    } catch (e) {
    }
    try {
        return player.isSneaking()
    } catch (e) {
    }
    try {
        return player.isCrouching()
    } catch (e) {
    }
    return false
}

// The live id of the block at this BlockContainerJS, read straight from the
// level instead of the object's cached state. A BlockContainerJS caches the
// BlockState the first time it is read, so an object captured during the
// right-click event would still report junk after another purge (or the player)
// already turned that position to air. Purging on that stale view would erase
// nothing yet still drop a second Junk Dust. Falls back to the cached id if the
// live read fails.
function liveBlockId(block) {
    try {
        const id = block.level.getBlock(block.pos).getId()
        if (id != null) {
            return String(id)
        }
    } catch (e) {
    }
    try {
        return String(block.getId())
    } catch (e) {
        return ''
    }
}

// Purify a single junk block: erase it to air, drop one speck of Junk Dust and
// bump the operator's purification counter. Returns true when the block was
// actually junk and got purified. Every step is individually guarded - none of
// the effects may ever stop the block from being cleaned.
function purifyBlock(block, player) {
    if (block == null) {
        return false
    }
    if (JUNK_BLOCK_IDS.indexOf(liveBlockId(block)) === -1) {
        return false
    }

    // Erase the junk block, leaving clean air in its place.
    try {
        block.set('minecraft:air')
    } catch (e) {
        return false
    }

    // Literal goal of the pack: the junk is GONE. No drops, no loot table -
    // the block is wiped from the world, not mined.
    //
    // The purification still leaves something behind: a speck of Junk Dust
    // (the raw feed-stock for the factory). This is the payoff for walking
    // the world by hand early on, before Mekanism automates the same loop.
    try {
        block.popItem(Item.of('kubejs:junk_dust'))
    } catch (e) {
        // Purely a bonus - never let loot block the cleaning.
    }

    // Bump the operator's purification counter (reported by
    // `/kubejs custom_command slopfactory_progress`). Purely cosmetic -
    // never let counting interfere with cleaning.
    try {
        const tag = player.persistentData
        const cleaned = tag.getInt('slopCleanedCount')
        tag.putInt('slopCleanedCount', cleaned + 1)
    } catch (e) {
    }

    return true
}

// Sweeping the neighbourhood on a sneak-click is a bonus: the eight blocks
// around the clicked one on the same layer are purified too. Junk only -
// the sweep never touches anything a player built.
const SWEEP_OFFSETS = [
    [-1, 0], [1, 0], [0, -1], [0, 1],
    [-1, -1], [-1, 1], [1, -1], [1, 1]
]

// NOTE: One listener per junk block id. The rightClicked filter is transformed
// into a Block via BlockWrapper.getBlock(), which only accepts real registry
// ids - a `#tag` string resolves to null, so tag filters never fire. Building a
// listener per id from the same list keeps the mechanic and the tags in sync.
//
// The handler deliberately does NOT cancel the Forge RightClickBlock event.
// Canceling it would also hide the interaction from every other listener on
// that event - including the Heracles block_interaction quest task that watches
// RightClickBlock - so the hand-purify quest would never complete. Nothing else
// needs suppressing: the junk blocks have no right-click use of their own, so
// letting the interaction fall through to vanilla does no harm.
//
// Both hands are checked: the tool should work whether the Core is held in the
// main hand or the off hand.
//
// The accessor names are easy to get wrong: KubeJS exposes
// `player.getMainHandItem()` and `player.getOffHandItem()` (capital H, from
// LivingEntityKJS). A misspelled off-hand call throws, and because the check
// below is wrapped in try/catch that would silently disable the off-hand tool
// instead of breaking loudly. So both spellings are tried in turn, and the
// tool keeps working whichever name the running KubeJS build exposes.
const CORE_ITEM_ID = 'kubejs:cleaning_core'

// The Scrub Brush is the cheap, early sibling of the Cleaning Core: it cleans a
// single junk block per click (no sweep) and wears out after 24 uses. It is
// handled by the same listeners so both tools purify identically - the only
// difference is that the Brush never sweeps and cannot be used in the off hand
// (it is a tool, not a focus).
const BRUSH_ITEM_ID = 'kubejs:scrub_brush'

function isHoldingCore(stack) {
    try {
        return stack != null && String(stack.id) === CORE_ITEM_ID
    } catch (e) {
        return false
    }
}

function isHoldingBrush(stack) {
    try {
        return stack != null && String(stack.id) === BRUSH_ITEM_ID
    } catch (e) {
        return false
    }
}

// True when the operator is holding a Cleaning Core in either hand, or a Scrub
// Brush in the main hand.
function holdsCleaningTool(player) {
    if (holdsCore(player)) {
        return true
    }
    try {
        if (isHoldingBrush(player.getMainHandItem())) {
            return true
        }
    } catch (e) {
    }
    return false
}

// True when the operator is holding an actual Cleaning Core (either hand). The
// sweep is a Core-only bonus - the Scrub Brush never sweeps.
function holdsCoreTool(player) {
    return holdsCore(player)
}

// Wears the held Scrub Brush by one durability point and discards it once it
// breaks. Damage goes through vanilla ItemStack.hurt() when KubeJS exposes it;
// otherwise the stack's vanilla 'Damage' tag is bumped by hand. KubeJS's own
// damage helpers take enum arguments (InteractionHand / EquipmentSlot) and a
// string does not coerce to one of those, so they throw and the brush would
// never wear at all.
function wearBrush(player) {
    // Wearing the brush deliberately avoids the enum-taking damage helpers:
    // KubeJS's damageHeldItem takes an InteractionHand *enum* (a string does
    // not coerce and it throws) and damageEquipment takes an EquipmentSlot.
    //
    // Instead the brush is worn the vanilla way: a server-side
    // ItemStack.hurt(1) with a random source. The item is registered with
    // maxDamage(24), so the durability bar and the "break at zero" behaviour
    // come for free. If the running KubeJS build does not expose hurt(), fall
    // back to writing the vanilla 'Damage' NBT tag directly.
    try {
        const stack = player.getMainHandItem()
        if (stack == null || stack.isEmpty()) {
            return
        }

        // Preferred: let vanilla apply the wear (and shatter the stack on the
        // last point, with its break sound and all).
        try {
            const random = player.level != null ? player.level.random : null
            if (random != null && stack.hurt) {
                stack.hurt(1, random, null)
                return
            }
        } catch (e0) {
        }

        // Fallback: bump the vanilla 'Damage' integer in the stack's NBT by
        // hand. A brand new brush has no NBT tag yet; getNbt() then returns
        // null, so a fresh tag is built and attached with withNBT (which
        // returns a copy that is written back into the held slot). If KubeJS
        // exposes getOrCreateTag() it is used directly and nothing is copied.
        const max = 24
        let damage = 0
        let tag = null
        try {
            if (stack.getOrCreateTag) {
                tag = stack.getOrCreateTag()
            }
        } catch (e2) {
            tag = null
        }
        if (tag == null) {
            try {
                tag = stack.getNbt()
            } catch (e3) {
                tag = null
            }
        }
        if (tag != null) {
            try {
                damage = tag.getInt('Damage') || 0
            } catch (e4) {
                damage = 0
            }
        }
        damage = damage + 1
        if (damage >= max) {
            // The brush has worn out: blank the slot.
            player.setMainHandItem(Item.of('minecraft:air'))
        } else {
            try {
                if (tag != null) {
                    tag.putInt('Damage', damage)
                } else {
                    // No tag existed yet (a brand new brush): rebuild the
                    // stack from SNBT with the damage baked in. The SNBT
                    // 'item {tag}' form is the same one the Operator's Manual
                    // recipe uses, so it is known to parse on this pack.
                    player.setMainHandItem(Item.of('kubejs:scrub_brush {Damage:' + damage + '}'))
                }
            } catch (e5) {
            }
        }
    } catch (e) {
        // Never let wear stop the scrub.
    }
}

// True when the operator is holding a Cleaning Core in the main hand or the
// off hand (or both).
function holdsCore(player) {
    try {
        if (isHoldingCore(player.getMainHandItem())) {
            return true
        }
    } catch (e) {
    }
    try {
        if (isHoldingCore(player.getOffHandItem())) {
            return true
        }
    } catch (e) {
    }
    try {
        if (isHoldingCore(player.getOffhandItem())) {
            return true
        }
    } catch (e) {
    }
    return false
}

JUNK_BLOCK_IDS.forEach(id => {
    BlockEvents.rightClicked(id, event => {
        const player = event.player

        if (player == null) {
            return
        }

        // NOTE: the "is a cleaning tool held?" check below happens AFTER the
        // single-hand-dispatch guard, so the decision order is first "is this
        // the one dispatch to act on?" and only then "is the tool actually in
        // the hand that dispatch refers to?". That matters for the Scrub Brush:
        // the click that wears it out removes it before the off-hand dispatch
        // arrives, and we do not want that late dispatch to re-run any logic.

        // Only act on ONE of the two hand events Forge fires for a single
        // right-click. Forge dispatches PlayerInteractEvent.RightClickBlock for
        // the main hand and then again for the off hand whenever the first one
        // was not cancelled, and KubeJS forwards both to BlockEvents.rightClicked.
        // Because the erase is deferred a tick (so the Purify the World quest
        // still sees the junk), both dispatches would queue the very same blocks
        // and each one would purify them again on the next tick - dropping two
        // Junk Dust per block and bumping the purified counter twice.
        //
        // The Core can live in EITHER hand, so the check cannot simply be
        // "main hand only": that would break a Core held in the off hand (the
        // off-hand dispatch is the only one that would still fire, and it gets
        // rejected here). Instead pick the single dispatch whose hand actually
        // holds a Core. Main-hand click -> act on the main-hand event (and the
        // off-hand dispatch that follows is ignored). Off-hand click -> the
        // main hand is empty of a Core, so the main-hand dispatch is skipped
        // and the off-hand one is the one that acts.
        let handIsMain = null
        try {
            const hand = event.hand
            if (hand != null) {
                let handName = ''
                try {
                    handName = String(hand.name())
                } catch (e2) {
                    handName = String(hand)
                }
                handIsMain = handName.toLowerCase().indexOf('main') !== -1
            }
        } catch (e) {
            handIsMain = null
        }

        // Unknown hand (a KubeJS build that does not expose it): fall through
        // and act normally rather than silently disabling the tool.
        if (handIsMain === true) {
            // Main-hand dispatch: act only if a cleaning tool really is in
            // that hand (Cleaning Core or Scrub Brush).
            let mainHasTool = false
            try {
                const mainStack = player.getMainHandItem()
                mainHasTool = isHoldingCore(mainStack) || isHoldingBrush(mainStack)
            } catch (e) {
                mainHasTool = true
            }
            if (!mainHasTool) {
                return
            }
        } else if (handIsMain === false) {
            // Off-hand dispatch: act only if the Core really is in that hand.
            let offHasCore = false
            try {
                offHasCore = isHoldingCore(player.getOffHandItem())
            } catch (e) {
                try {
                    offHasCore = isHoldingCore(player.getOffhandItem())
                } catch (e2) {
                    offHasCore = true
                }
            }
            if (!offHasCore) {
                return
            }
        }

        // Final sanity check: something that can clean must actually be held.
        // (The per-hand checks above already enforce this when the hand is
        // known; this covers a KubeJS build that does not expose event.hand.)
        //
        // This is a *sanity* check, not the authority on which hand acted. It
        // deliberately accepts a tool in either hand: a Cleaning Core in the
        // off hand must permit an off-hand click even though the main hand is
        // empty. The per-hand checks above have already rejected the case where
        // the dispatch's own hand held nothing, so this line can only be true
        // when the click really was with a tool.
        if (!holdsCleaningTool(player)) {
            return
        }

        // Collect the targets first: the clicked block, plus - when the
        // operator sneaks - the eight blocks around it on the same layer.
        // Sneak-cleaning is the fast way to wipe out the stray junk the Creep
        // leaves behind without a machine in sight. Only junk is ever queued,
        // so the sweep can never touch anything a player built.
        const targets = []
        try {
            if (isJunkBlock(event.block)) {
                targets.push(event.block)
            }
        } catch (e) {
        }
        // The sweep is a Cleaning Core feature only - the cheap Scrub Brush
        // cleans one block per click and nothing else.
        let sweeping = false
        try {
            sweeping = isSneaking(player) && holdsCoreTool(player)
        } catch (e) {
            sweeping = false
        }
        try {
            if (targets.length > 0 && sweeping) {
                SWEEP_OFFSETS.forEach(offset => {
                    const neighbour = event.block.offset(offset[0], 0, offset[1])
                    if (isJunkBlock(neighbour)) {
                        targets.push(neighbour)
                    }
                })
            }
        } catch (e) {
            // The sweep is a bonus - never let it block the main cleaning.
        }

        if (targets.length === 0) {
            return
        }

        // Apply the purification on the NEXT server tick instead of right now.
        //
        // The Heracles "Purify the World" quest watches the Forge
        // RightClickBlock event and reads the block state there. If we wiped
        // the junk to air during our own RightClickBlock listener, a listener
        // that runs after ours (Heracles') would see air and the quest task
        // would never fire. Deferring the world edit by one tick leaves the
        // junk block in place for the rest of this event's dispatch - every
        // other listener (Heracles included) sees the junk - and the clean
        // itself lands a tick later, out of every listener's view.
        //
        // If a server is somehow unavailable, fall back to cleaning immediately
        // so the Core never stops working.
        let scheduled = false
        try {
            const server = event.server
            if (server != null) {
                server.scheduleInTicks(1, () => {
                    targets.forEach(target => {
                        try {
                            purifyBlock(target, player)
                        } catch (e) {
                        }
                    })
                })
                scheduled = true
            }
        } catch (e) {
            scheduled = false
        }

        if (!scheduled) {
            targets.forEach(target => {
                try {
                    purifyBlock(target, player)
                } catch (e) {
                }
            })
        }

        // A Scrub Brush wears out: every use costs one point of durability,
        // and it breaks (vanishes) once the last point is spent. The Cleaning
        // Core never wears out. Durability is applied here, at click time, so
        // one click = one use even though the block edit lands a tick later.
        //
        // The brush is a main-hand tool only (the hand guard above already
        // rejects an off-hand brush click), so the check reads the main hand
        // and not the hand the event describes - that way the brush that just
        // scrubbed is the one that wears, even on a dispatch where the main
        // hand held the brush and the off hand held something else.
        //
        // BUT: an off-hand Cleaning Core click must NOT wear a Brush that
        // happens to sit in the main hand. The Core is the tool that did the
        // work (the hand guard up top only passes an off-hand dispatch when
        // the off hand holds a Core), so the brush wear is only applied when
        // this dispatch is actually the main-hand one. Unknown hand (null)
        // falls back to the old main-hand read.
        let usingBrush = false
        try {
            if (handIsMain !== false) {
                usingBrush = isHoldingBrush(player.getMainHandItem())
            }
        } catch (e) {
            usingBrush = false
        }
        if (usingBrush) {
            wearBrush(player)
        }

        // A little feedback so operators know the tool did its job. Feedback is
        // cosmetic - never let it break the cleaning mechanic. Counted from the
        // queued targets so the message matches what is about to be cleaned.
        try {
            if (targets.length > 1 && !usingBrush) {
                player.tell(Text.green('The Cleaning Core sweeps ' + targets.length + ' blocks of junk!'))
            } else if (usingBrush) {
                player.tell(Text.green('The Scrub Brush scrubs the junk away.'))
            } else {
                player.tell(Text.green('The Cleaning Core purifies the junk!'))
            }
        } catch (e) {
        }
    })
})

// Read-only progress readout: `/kubejs custom_command slopfactory_progress`.
// KubeJS's custom_command argument is a single word, so the command has no
// parameters - it simply reports the running total for the player who sent it.
ServerEvents.customCommand('slopfactory_progress', event => {
    const player = event.entity
    if (player == null || !player.isPlayer()) {
        return
    }

    let cleaned = 0
    try {
        cleaned = player.persistentData.getInt('slopCleanedCount')
    } catch (e) {
        cleaned = 0
    }

    try {
        player.tell(Text.green('Junk blocks purified so far: ' + cleaned))
    } catch (e) {
    }
})
