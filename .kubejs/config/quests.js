// Slop Factory - Custom Quests
// This file contains custom quests for the junk block cleaning modpack

import { QuestCategory, QuestBookId, BookId } from '@minecraft/gamepack'
import { QuestManager } from 'kubejs-jar-data'

// Register custom quest book
QuestManager.addBook(modid, {
    id: BookId.custom,
    title: 'Slop Factory Quests',
    description: 'Help clean up the world from junk blocks!',
    category: QuestCategory.misc,
    icon: 'minecraft:book',
    page: {
        text: `
# Slop Factory Quests

Welcome to **The Slop Factory**! Your mission is to help clean the world from various junk blocks that naturally appear in it.

## What are Junk Blocks?

Junk blocks are various items and blocks that can naturally generate in the world but are not useful. Some examples include:
- Cracked blocks (cracked chests, trapdoors, slabs, stairs, walls)
- Weathered blocks (weathered copper, sandstone, red sandstone, snow, dark prismarine)
- Crimborn/Warbred wood blocks (weathered crimson/warped stems, planks, signs, doors, trapdoors, fence gates, hanging roots, roots)
- Mekanism machinery parts (mechanisms, motors, pumps, generators, etc.)

## How to Clean Up

You can use the following methods to clean up junk blocks:
1. **Smelting**: Use a furnace or blast furnace to smelt junk blocks into their base materials.
2. **Mining**: Simply mine the blocks to collect the materials inside.
3. **Automated Systems**: Use automated systems to automatically process and clean up junk blocks.

## Quests

### Beginner Quests

1. **First Steps**
   - Find your first junk block
   - Mine it or smelt it to get the materials inside
   - *Reward: Knowledge*

2. **Junk Collector**
   - Collect 10 different types of junk blocks
   - Smelt them all to get the materials
   - *Reward: Small Knowledge*

3. **Junk Smelter**
   - Set up a furnace to smelt junk blocks
   - Process 50 junk blocks
   - *Reward: Medium Knowledge*

### Advanced Quests

4. **Weathered Wonder**
   - Find and collect all types of weathered blocks
   - Smelt them all to get the materials
   - *Reward: Large Knowledge*

5. **Crimborn/Crimbark Master**
   - Find all types of weathered crimson and warped blocks
   - Collect and smelt them all
   - *Reward: Huge Knowledge*

6. **Mekanism Machine**
   - Find and collect all types of Mekanism machinery parts
   - Smelt them all to get the materials
   - *Reward: Enormous Knowledge*

### Expert Quests

7. **Junk Beast**
   - Collect 100 different types of junk blocks
   - Smelt them all to get the materials
   - *Reward: Legendary Knowledge*

8. **World Cleaner**
   - Clean up 1000 junk blocks from the world
   - Smelt them all to get the materials
   - *Reward: Mythical Knowledge*

## Tips and Tricks

- **Automated Smelting**: Set up an automated smelting system using Mekanism machinery to process junk blocks efficiently.
- **Recycling**: Some junk blocks can be recycled into their base materials.
- **Storage**: Keep track of the different types of junk blocks you've collected.
- **Efficiency**: Use the most efficient smelting methods for each type of junk block.

## Rewards

As you complete quests, you will earn knowledge which can be used to unlock new recipes and abilities. Good luck cleaning up the world!

`
    }
})

// Create custom quests
const modid = 'slop_factory'

// Quest 1: First Steps
QuestManager.add(modid, {
    id: 'first_steps',
    title: 'First Steps',
    description: 'Find your first junk block and clean it up!',
    prerequisites: [],
    completion: {
        condition: (state) => {
            // Get all junk blocks the player has collected
            const junkBlocks = state.get('junk_blocks_collected') || []
            // Check if at least one junk block has been collected
            return junkBlocks.length > 0
        }
    },
    reward: {
        knowledge: 1
    }
})

// Quest 2: Junk Collector
QuestManager.add(modid, {
    id: 'junk_collector',
    title: 'Junk Collector',
    description: 'Collect 10 different types of junk blocks!',
    prerequisites: ['first_steps'],
    completion: {
        condition: (state) => {
            const junkBlocks = state.get('junk_blocks_collected') || []
            return junkBlocks.length >= 10
        }
    },
    reward: {
        knowledge: 2
    }
})

// Quest 3: Junk Smelter
QuestManager.add(modid, {
    id: 'junk_smelter',
    title: 'Junk Smelter',
    description: 'Process 50 junk blocks in a furnace!',
    prerequisites: ['junk_collector'],
    completion: {
        condition: (state) => {
            const junkBlocks = state.get('junk_blocks_smelted') || 0
            return junkBlocks >= 50
        }
    },
    reward: {
        knowledge: 3
    }
})

// Quest 4: Weathered Wonder
QuestManager.add(modid, {
    id: 'weathered_wonder',
    title: 'Weathered Wonder',
    description: 'Find and smelt all types of weathered blocks!',
    prerequisites: ['junk_smelter'],
    completion: {
        condition: (state) => {
            const weatheredBlocks = state.get('weathered_blocks_smelted') || 0
            return weatheredBlocks >= 50
        }
    },
    reward: {
        knowledge: 5
    }
})

// Quest 5: Crimborn/Crimbark Master
QuestManager.add(modid, {
    id: 'crimborn_master',
    title: 'Crimborn/Crimbark Master',
    description: 'Collect and smelt all weathered crimson and warped blocks!',
    prerequisites: ['weathered_wonder'],
    completion: {
        condition: (state) => {
            const crimsonBlocks = state.get('crimson_blocks_smelted') || 0
            const warpedBlocks = state.get('warped_blocks_smelted') || 0
            return crimsonBlocks >= 20 && warpedBlocks >= 20
        }
    },
    reward: {
        knowledge: 8
    }
})

// Quest 6: Mekanism Machine
QuestManager.add(modid, {
    id: 'mekanism_machine',
    title: 'Mekanism Machine',
    description: 'Find and smelt all Mekanism machinery parts!',
    prerequisites: ['crimborn_master'],
    completion: {
        condition: (state) => {
            const mekanismParts = state.get('mekanism_parts_smelted') || 0
            return mekanismParts >= 100
        }
    },
    reward: {
        knowledge: 10
    }
})

// Quest 7: Junk Beast
QuestManager.add(modid, {
    id: 'junk_beast',
    title: 'Junk Beast',
    description: 'Collect 100 different types of junk blocks!',
    prerequisites: ['mekanism_machine'],
    completion: {
        condition: (state) => {
            const junkBlocks = state.get('junk_blocks_collected') || []
            return junkBlocks.length >= 100
        }
    },
    reward: {
        knowledge: 20
    }
})

// Quest 8: World Cleaner
QuestManager.add(modid, {
    id: 'world_cleaner',
    title: 'World Cleaner',
    description: 'Clean up 1000 junk blocks from the world!',
    prerequisites: ['junk_beast'],
    completion: {
        condition: (state) => {
            const totalJunk = state.get('total_junk_cleaned') || 0
            return totalJunk >= 1000
        }
    },
    reward: {
        knowledge: 50
    }
})

// Export the main modid
export default {
    config: {
        modid: modid
    }
}
