// Slop Factory - Quest Book hand-out
// Give every operator the Heracles quest book the first time they join, so the
// guide to cleaning the world is always at hand. Granted only once per player,
// tracked via persistent NBT so it survives logins and world restarts.
// player.give drops the book at the player's feet if their inventory is full.

PlayerEvents.loggedIn(event => {
    const player = event.player

    // Skip if this player has already received their quest book.
    if (player.persistentData.slopFactoryQuestBookGranted === true) {
        return
    }

    player.give(Item.of('heracles:quest_book'))
    player.persistentData.slopFactoryQuestBookGranted = true
})
