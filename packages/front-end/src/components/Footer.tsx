/**
 * Purpose: Brown bottom bar shown on every page. Holds every page that isn't a
 * game (games are the circle buttons on the home page), evenly spaced.
 *
 * Author: Jack Greenlaw
 * Edits: Jacob Matthews (home page redesign)
 */
import {Link, useLocation} from 'react-router'

import buttons from '@/styles/BarButton.module.css'
import classes from '@/styles/FooterStyle.module.css'

type FooterLink = {
  link: string
  label: string
  mikmaq?: string
}

const footerLinks: FooterLink[] = [
  {link: '/dictionary', label: 'Dictionary', mikmaq: 'Kllusuwaqnn Kwilmumkl'},
  {link: '/faq', label: 'FAQ'},
  {link: '/privacypolicy', label: 'Privacy Policy'},
  {link: '/nikanatutitewk', label: "Nikana'tu'tite'wk"},
  {link: '/admin/signin', label: 'Admin Login'},
  {link: '/admin', label: 'Edit Dictionary'},
  {link: '/admin/game-settings', label: 'Game Settings'}
]

/**
 * Purpose: Renders the fixed footer bar of navigation buttons.
 *
 * Parameters: None
 */
export function Footer() {
  const {pathname} = useLocation()

  return (
    <footer className={classes.footer}>
      <nav className={classes.links} aria-label="More pages">
        {footerLinks.map(item => (
          <Link
            key={item.link}
            to={item.link}
            className={buttons.button}
            data-active={pathname === item.link || undefined}
          >
            {item.mikmaq ? (
              <>
                <span className={buttons.primary}>{item.mikmaq}</span>
                <span className={buttons.secondary}>{item.label}</span>
              </>
            ) : (
              <span className={buttons.primary}>{item.label}</span>
            )}
          </Link>
        ))}
      </nav>
    </footer>
  )
}
