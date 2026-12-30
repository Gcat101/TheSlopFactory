// Slop Factory - Junk Cleaning Recipes
// The core loop: junk naturally clutters the world, and the player refines it
// through a compression -> washing -> refinery chain into the Cleaning Core.
//
// All custom items live under the `kubejs:` namespace (KubeJS auto-namespaces
// anything registered through StartupEvents.registry).
//
// The junk block list and the `c:junk_blocks` tags are defined in
// cleaning_world.js so there is exactly one list, shared by the recipes and
// the in-world cleaning mechanic.

ServerEvents.recipes(event => {

    // ---------------------------------------------------------------------
    // STEP 1 - Compressing 8 junk blocks into 1 Compressed Junk
    // A single mixed-input recipe: any 8 blocks tagged as junk compress down
    // into one Compressed Junk, matching the "8 -> 1" narrative in the quests.
    // ---------------------------------------------------------------------
    event.shapeless('kubejs:compressed_junk', ['8x #c:junk_blocks'])
        .id('kubejs:compress_junk')

    // ---------------------------------------------------------------------
    // STEP 2 - Compressed Junk -> Purified Scrap ("washing")
    // Combining two Compressed Junk pieces with water separates useful scrap.
    // The bucket is returned: only the water is spent, never the bucket.
    // ---------------------------------------------------------------------
    event.shapeless('2x kubejs:purified_scrap', [
        '2x kubejs:compressed_junk',
        'minecraft:water_bucket'
    ]).replaceIngredient('minecraft:water_bucket', 'minecraft:bucket')
        .id('kubejs:purify_scrap')

    // Bulk cleaning without water (slower, less efficient but no bucket needed).
    event.shapeless('1x kubejs:purified_scrap', [
        '3x kubejs:compressed_junk'
    ]).id('kubejs:purify_scrap_dry')

    // ---------------------------------------------------------------------
    // STEP 3 - Purified Scrap -> Refined Alloy (smelting)
    // ---------------------------------------------------------------------
    event.smelting('kubejs:refined_alloy', 'kubejs:purified_scrap', 0.5)
        .id('kubejs:smelt_refined_alloy')

    event.blasting('kubejs:refined_alloy', 'kubejs:purified_scrap', 0.6)
        .id('kubejs:blast_refined_alloy')

    // ---------------------------------------------------------------------
    // The Operator's Manual - a Patchouli guide, recoverable if lost
    //
    // Vanilla 1.20.1 crafting results ignore an `nbt` field, so the book id
    // cannot ride along in the result JSON - a plain 'patchouli:guide_book'
    // output would be an unbound shell that opens with an invalid-book error.
    // modifyResult stamps the 'patchouli:book' tag onto the finished stack at
    // craft time instead, which is the only way to hand out a bound copy.
    // ---------------------------------------------------------------------
    event.shapeless('patchouli:guide_book', [
        'minecraft:book',
        'kubejs:compressed_junk'
    ]).modifyResult((grid, result) => result.withNBT({
        'patchouli:book': 'kubejs:operators_manual'
    })).id('kubejs:craft_operators_manual')

    // ---------------------------------------------------------------------
    // The Scrub Brush - the cheap, early cleaning tool
    //
    // Deliberately made from two sticks and one Purified Scrap - the first
    // thing the refinery produces - so an operator can start scrubbing junk by
    // hand before they can afford a Cleaning Core. It cleans one block per
    // click (no sweep) and wears out after 24 uses, so it is a stepping stone,
    // not a replacement: the Core stays the endgame tool.
    // ---------------------------------------------------------------------
    event.shaped('kubejs:scrub_brush', [
        ' S ',
        ' S ',
        ' P '
    ], {
        S: 'minecraft:stick',
        P: 'kubejs:purified_scrap'
    }).id('kubejs:craft_scrub_brush')

    // ---------------------------------------------------------------------
    // STEP 4 - Refined Alloy -> Cleaning Core (shaped assembly)
    // ---------------------------------------------------------------------
    event.shaped('kubejs:cleaning_core', [
        'RAR',
        'ACA',
        'RAR'
    ], {
        R: 'kubejs:refined_alloy',
        A: 'minecraft:amethyst_shard',
        C: 'minecraft:copper_ingot'
    }).id('kubejs:craft_cleaning_core')

    // ---------------------------------------------------------------------
    // Junk Dust - the extra feed-stock for the automated loop
    // One Compressed Junk can be ground into two Junk Dust, and Junk Dust can
    // be pressed back into Purified Scrap through the Mekanism chain. This
    // gives the factory a second, faster pathway once it is automated.
    // ---------------------------------------------------------------------
    event.shapeless('2x kubejs:junk_dust', [
        'kubejs:compressed_junk'
    ]).id('kubejs:grind_junk_dust')

    // The hand-sized version of the dust line: 2 Junk Dust packed together
    // with a water bucket (returned) wash into 1 Purified Scrap. This is the
    // same rate the Mekanism Enrichment Chamber runs at (see
    // enrich_junk_dust_scrap) so a player who has not built a machine yet can
    // still push dust through the chain by hand - matching the Dust Line quest
    // text, which promises a hand recipe. It also keeps the dust pathway from
    // being a dead end before Mekanism is powered.
    event.shapeless('1x kubejs:purified_scrap', [
        '2x kubejs:junk_dust',
        'minecraft:water_bucket'
    ]).replaceIngredient('minecraft:water_bucket', 'minecraft:bucket')
        .id('kubejs:wash_junk_dust')

    // ---------------------------------------------------------------------
    // Mekanism automation - the expert loop
    // The same refinement chain, but scaled up through Mekanism machines so
    // the Slop Factory can run unattended. Quests point players here.
    // ---------------------------------------------------------------------
    // Enrichment Chamber: 8 junk blocks -> 1 Compressed Junk (rate-limited
    // version of the hand-crafting compression step).
    event.custom({
        type: 'mekanism:enriching',
        input: { amount: 8, ingredient: { tag: 'c:junk_blocks' } },
        output: { item: 'kubejs:compressed_junk' }
    }).id('kubejs:enrich_compress_junk')

    // Enrichment Chamber: Compressed Junk -> 2 Purified Scrap (machine wash).
    event.custom({
        type: 'mekanism:enriching',
        input: { ingredient: { item: 'kubejs:compressed_junk' } },
        output: { item: 'kubejs:purified_scrap', count: 2 }
    }).id('kubejs:enrich_purify_scrap')

    // Enrichment Chamber: Junk Dust -> Purified Scrap, the final link in the
    // dust pathway so an automated line can consume junk directly.
    event.custom({
        type: 'mekanism:enriching',
        input: { amount: 2, ingredient: { item: 'kubejs:junk_dust' } },
        output: { item: 'kubejs:purified_scrap' }
    }).id('kubejs:enrich_junk_dust_scrap')

    // ---------------------------------------------------------------------
    // Botania integration - the magical purification route
    // Mana is a natural cleansing force: a Mana Pool can wash Compressed Junk
    // straight into Purified Scrap without a water bucket. This gives Botania
    // a real place in the expert chain for players who prefer magic to machines.
    // ---------------------------------------------------------------------
    // Mana Pool: Compressed Junk -> 2 Purified Scrap.
    event.custom({
        type: 'botania:mana_infusion',
        input: { item: 'kubejs:compressed_junk' },
        mana: 1200,
        output: { item: 'kubejs:purified_scrap', count: 2 }
    }).id('kubejs:mana_purify_scrap')

    // Mana Pool: Junk Dust -> Purified Scrap, the dust pathway for mana users.
    event.custom({
        type: 'botania:mana_infusion',
        input: { item: 'kubejs:junk_dust' },
        mana: 600,
        output: { item: 'kubejs:purified_scrap' }
    }).id('kubejs:mana_purify_dust')

    // Alchemy Catalyst: turn Purified Scrap directly into Refined Alloy with
    // mana instead of a furnace, completing an entirely magic-driven path.
    event.custom({
        type: 'botania:mana_infusion',
        catalyst: { type: 'block', block: 'botania:alchemy_catalyst' },
        input: { item: 'kubejs:purified_scrap' },
        mana: 2400,
        output: { item: 'kubejs:refined_alloy' }
    }).id('kubejs:mana_alloy')

    // Mekanism Crusher: grind Compressed Junk down into the Junk Dust that
    // feeds the dust line. This is the machine equivalent of the hand-crafted
    // `grind_junk_dust` recipe, and the reason a Crusher earns its place in an
    // automated Slop Factory.
    event.custom({
        type: 'mekanism:crushing',
        input: { ingredient: { item: 'kubejs:compressed_junk' } },
        output: { item: 'kubejs:junk_dust', count: 2 }
    }).id('kubejs:crush_compressed_junk')

    // Deliberately NO Crushing recipe for Junk Dust: crushing Junk Dust back
    // into Purified Scrap duplicated the Enrichment Chamber (enrich_junk_dust_scrap)
    // and let a Crusher skip the compression step the quest tree depends on.
    // The dust -> scrap step belongs to the Enrichment Chamber and the Mana Pool
    // only, so each machine keeps a distinct role in the Slop Factory.

    // ---------------------------------------------------------------------
    // The Raw Crusher line - feed the Crusher the world's junk directly
    //
    // The hand line compresses 8 junk blocks, then crushes that lump into 2
    // Junk Dust: 4 junk blocks per dust. A Crusher fed raw junk blocks at
    // 4 blocks -> 1 Junk Dust runs at exactly the same rate, so the world's
    // junk can be fed straight into a machine line with no crafting step.
    // This is the automation milestone: point a Crusher at a chest full of
    // cobblestone-and-friends (or a hopper line off your junk storage) and the
    // factory drinks it dry.
    // ---------------------------------------------------------------------
    event.custom({
        type: 'mekanism:crushing',
        input: { amount: 4, ingredient: { tag: 'c:junk_blocks' } },
        output: { item: 'kubejs:junk_dust' }
    }).id('kubejs:crush_junk_blocks')

    // ---------------------------------------------------------------------
    // The Junk Siphon - the machine that cleans the world for you
    //
    // The Cleaning Core cleans by hand, the Mekanism line refines what the
    // player feeds it, but neither actually removes junk from the world on
    // its own. The Siphon does: placed in the world it sweeps a 6-block
    // radius every 5 seconds, erasing junk blocks and leaving Junk Dust
    // behind - the same work as the Core, unattended.
    //
    // It is gated behind the factory it feeds: a Cleaning Core ringed with
    // Junk Dust and Compressed Junk is the price of not walking the world
    // anymore.
    // ---------------------------------------------------------------------
    event.shaped('kubejs:junk_siphon', [
        'JDJ',
        'DCD',
        'JDJ'
    ], {
        J: 'kubejs:junk_dust',
        D: 'kubejs:compressed_junk',
        C: 'kubejs:cleaning_core'
    }).id('kubejs:craft_junk_siphon')
})
