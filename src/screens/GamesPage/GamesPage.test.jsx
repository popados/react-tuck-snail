import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { renderRoute } from '@/test/renderRoute'

describe('GamesPage', () => {
  // jsdom has no canvas; the game page still renders everything around it.
  beforeEach(() => {
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null)
  })
  afterEach(() => vi.restoreAllMocks())

  it('shows the shelf, with Games marked in the nav', () => {
    renderRoute('/games')
    expect(screen.getByRole('heading', { level: 1, name: 'Games' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'On your shelf' })).toBeInTheDocument()
    expect(screen.getByText('Trail scarf for the web game')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Games' })).toHaveAttribute('aria-current', 'page')
  })

  it('plays Slow & Steady right on the page from its thumbnail', async () => {
    renderRoute('/games')
    expect(screen.getByRole('heading', { name: 'Slow & Steady' })).toBeInTheDocument()
    expect(screen.queryByLabelText('Slow and Steady game screen')).not.toBeInTheDocument()
    const play = screen.getByRole('button', { name: 'play Slow & Steady' })
    expect(play.querySelector('img')).toHaveAttribute('src', '/games/slow-and-steady-thumb.png')

    await userEvent.click(play)
    expect(screen.getByLabelText('Slow and Steady game screen')).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'World map' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Games' })).toHaveAttribute('aria-current', 'page')

    await userEvent.click(screen.getByRole('button', { name: 'put it away' }))
    expect(screen.queryByLabelText('Slow and Steady game screen')).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'play Slow & Steady' })).toBeInTheDocument()
  })

  it('puts the game on its own page, under Games, with its title screen and map', () => {
    renderRoute('/games/slow-and-steady')
    expect(screen.getByRole('heading', { level: 1, name: 'Slow & Steady' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Games' })).toHaveAttribute('aria-current', 'page')
    expect(screen.getByRole('link', { name: /back to games/ })).toHaveAttribute('href', '/games')
    expect(screen.getByLabelText('Slow and Steady game screen')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'start · enter' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'World map' })).toBeInTheDocument()
    expect(screen.getByText('1 · The flowerpot')).toBeInTheDocument()
    expect(screen.getByRole('group', { name: 'Touch controls' })).toBeInTheDocument()
  })

  it('toggles sound', async () => {
    renderRoute('/games/slow-and-steady')
    const sound = screen.getByRole('button', { name: 'sound on' })
    await userEvent.click(sound)
    expect(sound).toHaveTextContent('sound off')
    expect(sound).toHaveAttribute('aria-pressed', 'false')
  })
})
