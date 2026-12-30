// Slop Factory - Junk Cleaning Recipes
// The core loop: junk naturally clutters the world, and the player refines it
// through a compression -> washing -> refinery chain into the Cleaning Core.
//
// All custom items live under the `kubejs:` namespace (KubeJS auto-namespaces
// anything registered through StartupEvents.registry).

// A unified item tag for every block that counts as "world junk".
ServerEvents.tags('item', event => {
    event.add('c:junk_blocks', [
        'minecraft:cobblestone',
        'minecraft:mossy_cobblestone',
        'minecraft:gravel',
        'minecraft:dirt',
        'minecraft:coarse_dirt',
        'minecraft:sand',
        'minecraft:red_sand',
        'minecraft:clay',
        'minecraft:netherrack',
        'minecraft:end_stone'
    ])
})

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
})
