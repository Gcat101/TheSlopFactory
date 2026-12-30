// Slop Factory - Custom Junk Items
// Registered via KubeJS startup so they can be referenced by server recipes and quests.
// KubeJS registers all custom items under its own `kubejs:` namespace.

StartupEvents.registry('item', event => {
    // Raw junk artifacts that drop from "junk" sources and are refined into useful goods.
    event.create('compressed_junk')
        .displayName('Compressed Junk')
        .texture('kubejs:item/compressed_junk')

    event.create('purified_scrap')
        .displayName('Purified Scrap')
        .texture('kubejs:item/purified_scrap')

    event.create('refined_alloy')
        .displayName('Refined Alloy')
        .texture('kubejs:item/refined_alloy')

    event.create('cleaning_core')
        .displayName('Cleaning Core')
        .texture('kubejs:item/cleaning_core')
})
