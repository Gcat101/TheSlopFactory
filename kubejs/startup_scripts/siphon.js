// Slop Factory - The Junk Siphon
// The Cleaning Core cleans junk by hand; the Siphon is the machine that does
// the same job on its own. Placed in the world, it slowly pulls junk blocks
// out of the ground around itself and coughs them back up as Junk Dust, so a
// player who has automated the factory no longer has to walk the world.
//
// It is deliberately a plain block (no block entity): the Siphon's work is
// driven by a server-side registry in server_scripts/siphon.js, which keeps
// the implementation in the same script that owns the junk list and avoids
// the registration risk of a custom block entity. The block still behaves
// like a solid, stone-sound machine block - hard to break, tool required.

StartupEvents.registry('block', event => {
    event.create('junk_siphon')
        .displayName('Junk Siphon')
        .textureAll('kubejs:block/junk_siphon')
        .hardness(3.5)
        .resistance(3.5)
        .requiresTool(true)
        .stoneSoundType()
})
