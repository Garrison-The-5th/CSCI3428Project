/**
 * Purpose: Homepage component. A Nova Scotia forest with the games as
 * black-and-white circle buttons in the middle and a character on the right.
 *
 * Author: Alison Cook
 * Edits: Jacob Matthews (redesign from the "Goat Island game home page" mockup)
 */
import type {Icon} from '@phosphor-icons/react'

import {PawPrintIcon, PuzzlePieceIcon, TextAaIcon} from '@phosphor-icons/react'
import {useMemo} from 'react'
import {Link} from 'react-router'

import character1 from '@/assets/images/characters/character1.png'
import character2 from '@/assets/images/characters/character2.png'
import classes from '@/styles/home.module.css'

type Game = {
  link: string
  mikmaq: string
  english: string
  icon: Icon
  // Kept from the old game selection modal so tests can find each game
  cy: string
}

const games: Game[] = [
  {
    link: '/matching-game',
    mikmaq: 'Klusuwaqnminal',
    english: 'Word Match',
    icon: PuzzlePieceIcon,
    cy: 'play-button-words'
  },
  {
    link: '/eskasoni-island-game',
    mikmaq: "Te'puljwe'kati Waisisk",
    english: 'Goat Island Animals',
    icon: PawPrintIcon,
    cy: 'play-button-goat-island-animals'
  },
  // No Mi'kmaq title yet for this game, so only the English name is shown
  {
    link: '/sentence-builder-game',
    mikmaq: 'Sentence Builder',
    english: 'Build Sentences',
    icon: TextAaIcon,
    cy: 'play-button-build-sentences'
  }
]

/**
 * Purpose: Renders the home/landing page.
 *
 * Parameters: None
 */
export function HomePage() {
  /**
   * Purpose: Randomly selects character 1 or 2 to be shown on the landing page
   */
  const character = useMemo(() => (Math.random() > 0.5 ? character1 : character2), [])

  return (
    <div className={classes.page}>
      <section className={classes.games} aria-labelledby="play-heading">
        <h1 id="play-heading" className={classes.heading}>
          <span className={classes.headingMikmaq}>Almila'si</span>
          <span className={classes.headingEnglish}>Play</span>
        </h1>

        {games.map(game => {
          const GameIcon = game.icon
          return (
            <Link key={game.link} to={game.link} className={classes.circle} data-cy={game.cy}>
              <GameIcon size={30} weight="bold" aria-hidden="true" />
              <span className={classes.circleTitle}>{game.mikmaq}</span>
              <span className={classes.circleSubtitle}>{game.english}</span>
            </Link>
          )
        })}
      </section>

      <img src={character} alt="" className={classes.person} />
    </div>
  )
}
