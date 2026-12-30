// Slop Factory - Quest Book hand-out
// Give every operator the Heracles quest book the first time they join, so the
// guide to cleaning the world is always at hand. Granted only once per player,
// tracked via persistent NBT so it survives logins and world restarts.
// player.give drops the book at the player's feet if their inventory is full.

PlayerEvents.loggedIn(event => {
    const player = event.player

    // Skip if this player has already received their quest book.
    // NOTE: persistentData values come back as NBT numbers (Java Bytes), so
    // compare loosely against a truthy number instead of `=== true`, otherwise
    // the book would be re-granted on every login.
    if (player.persistentData.slopFactoryQuestBookGranted) {
        return
    }

    // Only hand out the book if the item actually exists in this pack. Guarding
    // here means a missing/renamed mod can never spam an error on every login.
    if (!Item.exists('heracles:quest_book')) {
        return
    }

    player.give(Item.of('heracles:quest_book'))
    player.persistentData.putBoolean('slopFactoryQuestBookGranted', true)
})
