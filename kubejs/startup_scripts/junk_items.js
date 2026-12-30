// Slop Factory - Custom Junk Items
// Registered via KubeJS startup so they can be referenced by server recipes and
// quests. KubeJS registers all custom items under its own `kubejs:` namespace.
//
// Textures live in kubejs/assets/kubejs/textures/item/<name>.png, so the
// texture id is simply `kubejs:item/<name>`.

StartupEvents.registry('item', event => {
    // Raw junk artifacts that drop from "junk" sources and are refined into
    // useful goods.
    event.create('compressed_junk')
        .texture('kubejs:item/compressed_junk')
        .tooltip('Eight junk blocks squashed into one tidy lump.')
        .displayName('Compressed Junk')

    event.create('purified_scrap')
        .texture('kubejs:item/purified_scrap')
        .tooltip('Washed clean. Smelt or infuse it into Refined Alloy.')
        .displayName('Purified Scrap')

    event.create('refined_alloy')
        .texture('kubejs:item/refined_alloy')
        .tooltip('The gleaming heart of the Slop Factory.')
        .displayName('Refined Alloy')

    event.create('cleaning_core')
        .texture('kubejs:item/cleaning_core')
        .tooltip('Right-click junk blocks to erase them from the world.')
        .displayName('Cleaning Core')

    // The raw feed-stock for the whole factory: a single lump of compressed
    // junk is refined into Purified Scrap. Also the fuel for later automation.
    event.create('junk_dust')
        .texture('kubejs:item/junk_dust')
        .tooltip('Grinding junk down is messy work, but it goes a long way.')
        .displayName('Junk Dust')

    // A mid-game cleaning tool: weaker than the Cleaning Core (a single block
    // per click, never sweeps) but far cheaper to make, so an operator can
    // start clearing ground before the Core is affordable. Like the Core, it
    // erases junk on right-click and drops a speck of Junk Dust.
    event.create('scrub_brush')
        .texture('kubejs:item/scrub_brush')
        .tooltip('Right-click junk to scrub it away. No sweep - build a Cleaning Core for that.')
        .displayName('Scrub Brush')
        .maxDamage(24)
})
