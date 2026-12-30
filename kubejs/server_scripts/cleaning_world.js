// Slop Factory - In-World Cleaning
// The pack's namesake: the Cleaning Core is a real tool, not just a quest item.
// Right-clicking a junk block while holding a Cleaning Core erases the junk
// from the world, one block at a time. This is the literal goal of the Slop
// Factory - leave no junk behind.

// The list of blocks that count as "world junk". Kept in sync with the
// `c:junk_blocks` tags defined in cleanup.js so the crafting tag and the
// in-world cleaning mechanic cover exactly the same blocks.
const JUNK_BLOCK_IDS = [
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
    'minecraft:blackstone'
]

// NOTE (1): BlockEvents.rightClicked's filter is transformed by KubeJS into a
// Block object via BlockWrapper.getBlock(), which only accepts real registry
// ids - a `#tag` string does NOT work there. So we register one listener per
// junk block id instead, which is the documented, reliable pattern.
//
// NOTE (2): event.cancel() throws an internal EventExit to short-circuit the
// handler, so NOTHING after it runs. All work (block removal, feedback) must
// therefore happen BEFORE cancel() is called.
JUNK_BLOCK_IDS.forEach(id => {
    BlockEvents.rightClicked(id, event => {
        // Only the Cleaning Core triggers cleaning; bare hands mine as normal.
        if (String(event.item.id) !== 'kubejs:cleaning_core') {
            return
        }

        // Erase the junk block, leaving clean air in its place.
        event.block.set('minecraft:air')

        // A little feedback so operators know the core did its job. There is
        // no JavaScript-visible creative-mode helper in KubeJS 6.5 (the
        // PlayerKJS mixin only exposes setCreativeMode), so the message is
        // always shown; it is cosmetic and guarded against API drift.
        try {
            event.player.tell(Text.green('The Cleaning Core purifies the junk!'))
        } catch (e) {
            // Feedback is cosmetic - never let it break the cleaning mechanic.
        }

        // Cancel the default interaction LAST (it aborts the rest of this
        // callback, so nothing may follow it).
        event.cancel()
    })
})
