/**
 * Purpose: Brown top bar shown on every page: app title on the left, the
 * colour scheme toggle and Home button on the right.
 *
 * Author: Jack Greenlaw
 * Edits: Alison Cook, Jacob Matthews (home page redesign)
 */
import {FeatherIcon} from '@phosphor-icons/react'
import {Link, useLocation} from 'react-router'

import buttons from '@/styles/BarButton.module.css'
import classes from '@/styles/HeaderStyle.module.css'
import {ColorSchemeToggle} from './ColorSchemeToggle'

/**
 * Purpose: Renders the fixed header bar.
 *
 * Parameters: None
 */
export function Header() {
  const {pathname} = useLocation()

  return (
    <header className={classes.header}>
      <Link to="/" className={classes.brand}>
        <FeatherIcon size={36} weight="duotone" color="#fff" aria-hidden="true" className={classes.icon} />
        <span className={classes.titles}>
          <span className={classes.title}>Ekina'masimk L'nui'simk</span>
          <span className={classes.subtitle}>Learning the Mi'kmaw language</span>
        </span>
      </Link>

      <div className={classes.actions}>
        <ColorSchemeToggle />
        <Link to="/" className={buttons.button} data-active={pathname === '/' || undefined}>
          <span className={buttons.primary}>Apaja'si Nikantuk</span>
          <span className={buttons.secondary}>Home</span>
        </Link>
      </div>
    </header>
  )
}
