import { screen, within } from '@testing-library/react'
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

  it.each([
    ['Slow & Steady', '/games/slow-and-steady-thumb.png'],
    ['The long way round', '/games/the-long-way-round-thumb.png'],
  ])('plays %s right on the page from its thumbnail', async (title, thumb) => {
    renderRoute('/games')
    const card = screen.getByRole('region', { name: title })
    expect(within(card).queryByLabelText(`${title} game screen`)).not.toBeInTheDocument()
    const play = within(card).getByRole('button', { name: `play ${title}` })
    expect(play.querySelector('img')).toHaveAttribute('src', thumb)

    await userEvent.click(play)
    expect(within(card).getByLabelText(`${title} game screen`)).toBeInTheDocument()
    expect(within(card).getByRole('heading', { name: 'World map' })).toBeInTheDocument()
    expect(within(card).getByRole('button', { name: 'start · enter' })).toBeInTheDocument()
    // only the game that was opened is playing
    expect(screen.getAllByRole('button', { name: 'start · enter' })).toHaveLength(1)

    await userEvent.click(within(card).getByRole('button', { name: 'put it away' }))
    expect(within(card).queryByLabelText(`${title} game screen`)).not.toBeInTheDocument()
    expect(within(card).getByRole('button', { name: `play ${title}` })).toBeInTheDocument()
  })

  it('puts Slow & Steady on its own page, under Games, with its title screen and map', () => {
    renderRoute('/games/slow-and-steady')
    expect(screen.getByRole('heading', { level: 1, name: 'Slow & Steady' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Games' })).toHaveAttribute('aria-current', 'page')
    expect(screen.getByRole('link', { name: /back to games/ })).toHaveAttribute('href', '/games')
    expect(screen.getByLabelText('Slow & Steady game screen')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'start · enter' })).toBeInTheDocument()
    expect(screen.getByText('1 · The flowerpot')).toBeInTheDocument()
    expect(screen.getByRole('img', { name: 'Live world map of the garden' })).toBeInTheDocument()
    expect(screen.getByRole('group', { name: 'Touch controls' })).toBeInTheDocument()
    expect(screen.getByText('spin dash')).toBeInTheDocument()
    // no grappling hook in the garden
    expect(screen.queryByRole('button', { name: 'hook' })).not.toBeInTheDocument()
  })

  it('puts The long way round on its own page, with the 3 x 3 crow map', () => {
    renderRoute('/games/the-long-way-round')
    expect(
      screen.getByRole('heading', { level: 1, name: 'The long way round' }),
    ).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Games' })).toHaveAttribute('aria-current', 'page')
    expect(screen.getByLabelText('The long way round game screen')).toBeInTheDocument()
    expect(screen.getByText(/a crow took pip’s golden shell to the top/)).toBeInTheDocument()
    expect(screen.getByText('A3 · Root cellar')).toBeInTheDocument()
    expect(screen.getByText('C1 · Crow’s nest')).toBeInTheDocument()
    expect(
      screen.getByRole('img', { name: 'Live world map of the long way round' }),
    ).toBeInTheDocument()
    expect(screen.getByText('grappling hook, once you find the acorn')).toBeInTheDocument()
    expect(screen.getByText('spin dash')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'hook' })).toBeInTheDocument()
    expect(screen.queryByRole('group', { name: 'Pick a map' })).not.toBeInTheDocument()
  })

  it('toggles sound', async () => {
    renderRoute('/games/slow-and-steady')
    const sound = screen.getByRole('button', { name: 'sound on' })
    await userEvent.click(sound)
    expect(sound).toHaveTextContent('sound off')
    expect(sound).toHaveAttribute('aria-pressed', 'false')
  })
})
