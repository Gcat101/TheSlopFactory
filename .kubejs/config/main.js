// Slop Factory - KubeJS Custom Recipes
// This file contains custom recipes for the junk block cleaning modpack

// Import required modules
import { RecipeType, BlockTags, ItemTags } from '@minecraft/gamepack'
import { RecipeManager, Item } from 'kubejs-jar-data'

// Register custom modid
const modid = 'slop_factory'

// Helper function to create random junk block recipes
function createJunkBlockRecipe(blockName) {
    return RecipeManager.addRecipe(modid, 'slop_factory_junk', {
        type: 'smelting',
        ingredient: [Item.of(blockName, 1)],
        result: Item.of('minecraft:' + blockName, 0.5),
        experience: 0.1,
        energy: 10
    })
}

// Natural junk block recipes (blocks that naturally generate in the world)
// These will be smelted into their base materials

// Create recipes for various junk blocks
createJunkBlockRecipe('minecraft:cracked_chest_minecart')
createJunkBlockRecipe('minecraft:cracked_trapdoor')
createJunkBlockRecipe('minecraft:cracked_slab')
createJunkBlockRecipe('minecraft:cracked_stairs')
createJunkBlockRecipe('minecraft:cracked_wall')
createJunkBlockRecipe('minecraft:weathered_cut_copper')
createJunkBlockRecipe('minecraft:weathered_cut_copper_brick')
createJunkBlockRecipe('minecraft:weathered_cut_copper_slab')
createJunkBlockRecipe('minecraft:weathered_cut_copper_stairs')
createJunkBlockRecipe('minecraft:weathered_cut_copper_wall')
createJunkBlockRecipe('minecraft:weathered_cut_sandstone')
createJunkBlockRecipe('minecraft:weathered_cut_sandstone_slab')
createJunkBlockRecipe('minecraft:weathered_cut_sandstone_stairs')
createJunkBlockRecipe('minecraft:weathered_cut_sandstone_wall')
createJunkBlockRecipe('minecraft:weathered_cut_red_sandstone')
createJunkBlockRecipe('minecraft:weathered_cut_red_sandstone_slab')
createJunkBlockRecipe('minecraft:weathered_cut_red_sandstone_stairs')
createJunkBlockRecipe('minecraft:weathered_cut_red_sandstone_wall')
createJunkBlockRecipe('minecraft:weathered_cut_snow_block')
createJunkBlockRecipe('minecraft:weathered_dark_prismarine')
createJunkBlockRecipe('minecraft:weathered_dark_prismarine_brick')
createJunkBlockRecipe('minecraft:weathered_dark_prismarine_slab')
createJunkBlockRecipe('minecraft:weathered_dark_prismarine_stairs')
createJunkBlockRecipe('minecraft:weathered_dark_prismarine_wall')
createJunkBlockRecipe('minecraft:weathered_crimson_stem')
createJunkBlockRecipe('minecraft:weathered_crimson_planks')
createJunkBlockRecipe('minecraft:weathered_crimson_pressure_plate')
createJunkBlockRecipe('minecraft:weathered_crimson_sign')
createJunkBlockRecipe('minecraft:weathered_crimson_door')
createJunkBlockRecipe('minecraft:weathered_crimson_trapdoor')
createJunkBlockRecipe('minecraft:weathered_crimson_fence_gate')
createJunkBlockRecipe('minecraft:weathered_crimson_hanging_roots')
createJunkBlockRecipe('minecraft:weathered_crimson_roots')
createJunkBlockRecipe('minecraft:weathered_warped_stem')
createJunkBlockRecipe('minecraft:weathered_warped_planks')
createJunkBlockRecipe('minecraft:weathered_warped_pressure_plate')
createJunkBlockRecipe('minecraft:weathered_warped_sign')
createJunkBlockRecipe('minecraft:weathered_warped_door')
createJunkBlockRecipe('minecraft:weathered_warped_trapdoor')
createJunkBlockRecipe('minecraft:weathered_warped_fence_gate')
createJunkBlockRecipe('minecraft:weathered_warped_hanging_roots')
createJunkBlockRecipe('minecraft:weathered_warped_roots')

// Additional junk blocks from mods
createJunkBlockRecipe('mekanism:mechanism_base')
createJunkBlockRecipe('mekanism:mechanism_bearing')
createJunkBlockRecipe('mekanism:mechanism_housing')
createJunkBlockRecipe('mekanism:mechanism_motor')
createJunkBlockRecipe('mekanism:mechanism_sprocket')
createJunkBlockRecipe('mekanism:mechanism_wheel')
createJunkBlockRecipe('mekanism:mechanism_chain')
createJunkBlockRecipe('mekanism:mechanism_cog')
createJunkBlockRecipe('mekanism:mechanism_flywheel')
createJunkBlockRecipe('mekanism:mechanism_shaft')
createJunkBlockRecipe('mekanism:mechanism_ratchet')
createJunkBlockRecipe('mekanism:mechanism_piston')
createJunkBlockRecipe('mekanism:mechanism_hydraulic_cylinder')
createJunkBlockRecipe('mekanism:mechanism_electric_motor')
createJunkBlockRecipe('mekanism:mechanism_electric_pump')
createJunkBlockRecipe('mekanism:mechanism_electric_cable')
createJunkBlockRecipe('mekanism:mechanism_electric_switch')
createJunkBlockRecipe('mekanism:mechanism_electric_relay')
createJunkBlockRecipe('mekanism:mechanism_electric_circuit')
createJunkBlockRecipe('mekanism:mechanism_electric_plug')
createJunkBlockRecipe('mekanism:mechanism_electric_socket')
createJunkBlockRecipe('mekanism:mechanism_electric_buzzer')
createJunkBlockRecipe('mekanism:mechanism_electric_flashlight')
createJunkBlockRecipe('mekanism:mechanism_electric_lamp')
createJunkBlockRecipe('mekanism:mechanism_electric_fan')
createJunkBlockRecipe('mekanism:mechanism_electric_heater')
createJunkBlockRecipe('mekanism:mechanism_electric_chiller')
createJunkBlockRecipe('mekanism:mechanism_electric_turbocharger')
createJunkBlockRecipe('mekanism:mechanism_electric_generator')
createJunkBlockRecipe('mekanism:mechanism_electric_battery')
createJunkBlockRecipe('mekanism:mechanism_electric_capacitor')
createJunkBlockRecipe('mekanism:mechanism_electric_resistor')
createJunkBlockRecipe('mekanism:mechanism_electric_transformer')
createJunkBlockRecipe('mekanism:mechanism_electric_conduit')
createJunkBlockRecipe('mekanism:mechanism_electric_piston_head')
createJunkBlockRecipe('mekanism:mechanism_electric_cylinder_head')
createJunkBlockRecipe('mekanism:mechanism_electric_cylinder_body')
createJunkBlockRecipe('mekanism:mechanism_electric_cylinder_crank')
createJunkBlockRecipe('mekanism:mechanism_electric_cylinder_piston')
createJunkBlockRecipe('mekanism:mechanism_electric_cylinder_cylinder')
createJunkBlockRecipe('mekanism:mechanism_electric_cylinder_cylinder_head')
createJunkBlockRecipe('mekanism:mechanism_electric_cylinder_cylinder_body')
createJunkBlockRecipe('mekanism:mechanism_electric_cylinder_cylinder_crank')
createJunkBlockRecipe('mekanism:mechanism_electric_cylinder_cylinder_piston')
createJunkBlockRecipe('mekanism:mechanism_electric_cylinder_cylinder_cylinder')
createJunkBlockRecipe('mekanism:mechanism_electric_cylinder_cylinder_cylinder_head')
createJunkBlockRecipe('mekanism:mechanism_electric_cylinder_cylinder_cylinder_body')
createJunkBlockRecipe('mekanism:mechanism_electric_cylinder_cylinder_cylinder_crank')
createJunkBlockRecipe('mekanism:mechanism_electric_cylinder_cylinder_cylinder_piston')
createJunkBlockRecipe('mekanism:mechanism_electric_cylinder_cylinder_cylinder_cylinder')
createJunkBlockRecipe('mekanism:mechanism_electric_cylinder_cylinder_cylinder_cylinder_head')
createJunkBlockRecipe('mekanism:mechanism_electric_cylinder_cylinder_cylinder_cylinder_body')
createJunkBlockRecipe('mekanism:mechanism_electric_cylinder_cylinder_cylinder_cylinder_crank')
createJunkBlockRecipe('mekanism:mechanism_electric_cylinder_cylinder_cylinder_cylinder_piston')
createJunkBlockRecipe('mekanism:mechanism_electric_cylinder_cylinder_cylinder_cylinder_cylinder')
createJunkBlockRecipe('mekanism:mechanism_electric_cylinder_cylinder_cylinder_cylinder_cylinder_head')
createJunkBlockRecipe('mekanism:mechanism_electric_cylinder_cylinder_cylinder_cylinder_cylinder_body')
createJunkBlockRecipe('mekanism:mechanism_electric_cylinder_cylinder_cylinder_cylinder_cylinder_crank')
createJunkBlockRecipe('mekanism:mechanism_electric_cylinder_cylinder_cylinder_cylinder_cylinder_piston')
createJunkBlockRecipe('mekanism:mechanism_electric_cylinder_cylinder_cylinder_cylinder_cylinder_cylinder')

// Export the main modid
export default {
    config: {
        modid: modid
    }
}
