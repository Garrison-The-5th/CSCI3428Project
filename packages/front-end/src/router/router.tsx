/**
 * The routes to other pages
 *
 * Author(s):
 * Wenda Tan
 * (Originally John's Code)
 */

import {AppShell} from '@mantine/core'
import {createBrowserRouter, Outlet, RouterProvider, useLocation} from 'react-router'

import {Footer} from '@/components/Footer'
import {Header} from '@/components/Header'
import {
  AccountsPage,
  AdminGameSettingsPage,
  AdminPage,
  DictionaryPage,
  ErrorPage,
  FAQ,
  HomePage,
  IslandGamePage,
  NikanatutitewkPage,
  PrivacyPolicy,
  SentenceBuilderGame,
  SigninPage,
  WordMatchGame
} from '@/pages'
import {accountsLoader} from './accounts.loader'
import {adminLoader} from './admin.loader'
import {authLoader} from './auth.loader'
import {signinLoader} from './signin.loader'
import {wordsLoader} from './words.loader'

const router = createBrowserRouter([
  {
    element: <Layout />,
    loader: wordsLoader,
    children: [
      {
        path: '/',
        element: <HomePage />
      },
      {
        path: '/matching-game',
        loader: wordsLoader,
        element: <WordMatchGame />
      },
      {
        path: '/eskasoni-island-game',
        element: <IslandGamePage />
      },
      {
        path: '/sentence-builder-game',
        element: <SentenceBuilderGame />
      },
      {
        path: '/dictionary',
        loader: wordsLoader,
        element: <DictionaryPage />
      },
      {
        path: '/faq',
        element: <FAQ />
      },
      {
        path: '/privacypolicy',
        element: <PrivacyPolicy />
      },
      {
        path: '/nikanatutitewk',
        element: <NikanatutitewkPage />
      },
      {
        path: '/admin',
        loader: adminLoader,
        element: <AdminPage />
      },
      {
        path: '/admin/signin',
        loader: signinLoader,
        element: <SigninPage />
      },
      {
        path: '/admin/accounts',
        loader: accountsLoader,
        element: <AccountsPage />
      },
      {
        path: '/admin/game-settings',
        loader: authLoader,
        element: <AdminGameSettingsPage />
      }
    ]
  },
  {
    path: '*',
    element: <ErrorPage />
  }
])

export function Router() {
  return <RouterProvider router={router} />
}

/**
 * Purpose: Page frame shared by every route. The brown header and footer are
 * fixed, so they stay on screen while a game is being played and only the
 * content between them scrolls.
 */
function Layout() {
  const {pathname} = useLocation()
  // The home page draws its own full-bleed forest background
  const isHome = pathname === '/'

  return (
    <AppShell
      header={{height: {base: 64, sm: 80}}}
      footer={{height: {base: 72, sm: 80}}}
      padding={isHome ? 0 : 'md'}
    >
      <AppShell.Header withBorder={false}>
        <Header />
      </AppShell.Header>
      <AppShell.Main>
        <Outlet />
      </AppShell.Main>
      <AppShell.Footer withBorder={false}>
        <Footer />
      </AppShell.Footer>
    </AppShell>
  )
}
