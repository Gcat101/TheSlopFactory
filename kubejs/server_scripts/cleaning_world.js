// Slop Factory - In-World Cleaning
// The pack's namesake: the Cleaning Core is a real tool, not just a quest item.
// Right-clicking a tagged junk block while holding a Cleaning Core erases the
// junk from the world, one block at a time. This is the literal goal of the
// Slop Factory - leave no junk behind.

BlockEvents.rightClicked('#c:junk_blocks', event => {
    const player = event.player

    // Only the Cleaning Core triggers cleaning; bare hands mine as normal.
    if (event.item.id !== 'kubejs:cleaning_core') {
        return
    }

    // Cancel the default interaction (so nothing is placed or toggled) and
    // erase the junk block, leaving clean air in its place.
    event.cancel()
    event.block.set('minecraft:air')

    // A little feedback so operators know the core did its job.
    if (!player.isCreative()) {
        player.tell(Text.green('The Cleaning Core purifies the junk!'))
    }
})
