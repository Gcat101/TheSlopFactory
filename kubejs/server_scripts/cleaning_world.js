// Slop Factory - In-World Cleaning
// The pack's namesake: the Cleaning Core is a real tool, not just a quest item.
// Right-clicking a junk block while holding a Cleaning Core erases the junk
// from the world, one block at a time. This is the literal goal of the Slop
// Factory - leave no junk behind.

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

// NOTE: One listener per junk block id. The rightClicked filter is transformed
// into a Block via BlockWrapper.getBlock(), which only accepts real registry
// ids - a `#tag` string resolves to null, so tag filters never fire. Building a
// listener per id from the same list keeps the mechanic and the tags in sync.
//
// event.cancel() throws an internal EventExit that KubeJS catches outside the
// handler, so the callback is simply aborted at that point; all work happens
// first and the cancel is the last statement.
//
// Both hands are checked: the tool should work whether the Core is held in the
// main hand or the off hand.
JUNK_BLOCK_IDS.forEach(id => {
    BlockEvents.rightClicked(id, event => {
        const player = event.player

        if (player == null) {
            return
        }

        // Is a Cleaning Core held in either hand?
        let hasCore = false
        try {
            const mainHand = player.getMainHandItem()
            const offHand = player.getOffhandItem()
            hasCore = (mainHand != null && String(mainHand.id) === 'kubejs:cleaning_core') ||
                (offHand != null && String(offHand.id) === 'kubejs:cleaning_core')
        } catch (e) {
            hasCore = false
        }

        if (!hasCore) {
            return
        }

        // Erase the junk block, leaving clean air in its place.
        event.block.set('minecraft:air')

        // Literal goal of the pack: the junk is GONE. No drops, no loot table -
        // the block is wiped from the world, not mined.
        //
        // The purification still leaves something behind: a speck of Junk Dust
        // (the raw feed-stock for the factory). This is the payoff for walking
        // the world by hand early on, before Mekanism automates the same loop.
        try {
            event.block.popItem(Item.of('kubejs:junk_dust'))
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

        // A little feedback so operators know the core did its job. Feedback is
        // cosmetic - never let it break the cleaning mechanic.
        try {
            player.tell(Text.green('The Cleaning Core purifies the junk!'))
        } catch (e) {
        }

        // Cancel the default interaction LAST.
        event.cancel()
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
