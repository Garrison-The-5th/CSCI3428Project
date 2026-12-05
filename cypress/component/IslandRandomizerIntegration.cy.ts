/// <reference types="cypress" />

/**
 * [IT-1] Bottom-up integration test: island-randomizer.ts + island-data.ts
 *
 * Driver: generates 50 games with generateAnimalGame(ANIMALS, GAME_LEVELS.length)
 * and checks the game rules on every one. Runs in isolation: no game page,
 * router, API or database is loaded.
 *
 * Run alone:
 *   npx cypress run --component --spec cypress/component/IslandRandomizerIntegration.cy.ts
 *
 * Author: Jacob Matthews (generated with AI)
 */

import {ANIMALS, GAME_LEVELS} from '@/pages/island-discover-game/island-data'
import {fisherYatesShuffle, generateAnimalGame} from '@/pages/island-discover-game/island-randomizer'

const GAMES_TO_GENERATE = 50
const OPTIONS_PER_LEVEL = 3

describe('Island randomizer + island data (bottom-up integration)', () => {
  const games = Array.from({length: GAMES_TO_GENERATE}, () => generateAnimalGame(ANIMALS, GAME_LEVELS.length))

  it('gives every game one correct animal per level', () => {
    games.forEach(game => {
      expect(game.correctAnswers).to.have.length(GAME_LEVELS.length)
      expect(game.levelOptions).to.have.length(GAME_LEVELS.length)
    })
  })

  it('never uses the same animal as the correct answer twice in one game', () => {
    games.forEach(game => {
      const ids = game.correctAnswers.map(animal => animal.id)
      expect(new Set(ids).size).to.equal(ids.length)
    })
  })

  it('only uses animals from island-data', () => {
    const validIds = ANIMALS.map(animal => animal.id)
    games.forEach(game => {
      game.correctAnswers.forEach(animal => expect(validIds).to.include(animal.id))
      game.levelOptions.flat().forEach(animal => expect(validIds).to.include(animal.id))
    })
  })

  it('shows exactly 3 different options on every level', () => {
    games.forEach(game => {
      game.levelOptions.forEach(options => {
        expect(options).to.have.length(OPTIONS_PER_LEVEL)
        expect(new Set(options.map(animal => animal.id)).size).to.equal(OPTIONS_PER_LEVEL)
      })
    })
  })

  it("includes the level's correct animal exactly once in its options", () => {
    games.forEach(game => {
      game.levelOptions.forEach((options, level) => {
        const matches = options.filter(animal => animal.id === game.correctAnswers[level].id)
        expect(matches).to.have.length(1)
      })
    })
  })

  it('produces different games (the order is actually random)', () => {
    const orders = new Set(games.map(game => game.correctAnswers.map(animal => animal.id).join(',')))
    // 7! = 5040 possible orders, so 50 games should almost never all match
    expect(orders.size).to.be.greaterThan(1)
  })

  it('fisherYatesShuffle keeps the same items and does not change its input', () => {
    const original = [...ANIMALS]
    const shuffled = fisherYatesShuffle(ANIMALS)

    expect(shuffled).to.have.length(ANIMALS.length)
    expect(shuffled.map(a => a.id)).to.have.members(ANIMALS.map(a => a.id))
    expect(ANIMALS).to.deep.equal(original)
  })

  it('throws when there are more levels than animals', () => {
    expect(() => generateAnimalGame(ANIMALS, ANIMALS.length + 1)).to.throw()
  })
})
