// Slop Factory - Starter Reading Material
// Give every operator the Heracles quest book and the Slop Factory Operator's
// Manual (Patchouli) the first time they join, so the guide to cleaning the
// world is always at hand. Granted only once per player, tracked via
// persistent NBT so it survives logins and world restarts.
// player.give drops the item at the player's feet if their inventory is full.

// The two books handed out on first join. The manual is the deeper, in-world
// explanation of the process; the quest book is the step-by-step checklist.
const STARTER_BOOKS = ['heracles:quest_book', 'patchouli:guide_book']

PlayerEvents.loggedIn(event => {
    const player = event.player

    // Skip if this player has already received their starter books.
    // NOTE: persistentData values come back as NBT numbers (Java Bytes), so
    // compare loosely against a truthy number instead of `=== true`, otherwise
    // the books would be re-granted on every login.
    if (player.persistentData.slopFactoryStarterBooksGranted) {
        return
    }

    let grantedAny = false

    STARTER_BOOKS.forEach(id => {
        // Only hand out a book if the item actually exists in this pack. Guarding
        // here means a missing/renamed mod can never spam an error on every login.
        if (!Item.exists(id)) {
            return
        }

        // The Patchouli guide book is an empty shell until it is bound to a
        // book id via its NBT - unbound it opens with an "invalid book" error.
        // Bind it to our Operators Manual so it is actually readable.
        let stack
        if (id === 'patchouli:guide_book') {
            // SNBT string syntax: '<id> {<nbt>}'. The space before the brace is
            // required. Patchouli reads its book id from the top-level
            // 'patchouli:book' string tag, so the key must be quoted here.
            stack = Item.of('patchouli:guide_book {"patchouli:book":"kubejs:operators_manual"}')
        } else {
            stack = Item.of(id)
        }

        player.give(stack)
        grantedAny = true
    })

    // Only mark as granted once something was actually handed out, so a pack
    // that later re-adds a book still delivers it.
    if (grantedAny) {
        player.persistentData.putBoolean('slopFactoryStarterBooksGranted', true)
    }
})
