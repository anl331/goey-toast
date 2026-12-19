import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { render, screen, fireEvent, act } from '@testing-library/react'
import type { ReactElement } from 'react'

vi.mock('sonner', () => ({
  toast: { custom: vi.fn(), dismiss: vi.fn() },
  Toaster: () => null,
}))

import { toast } from 'sonner'
import { createNotificationPresets, type PresetApi } from '../components/NotificationPresets'
import { gooeyToast, _resetQueue } from '../gooey-toast'
import type { GooeyToastOptions } from '../types'

function setup() {
  const shown: { title: string; type: string; options: GooeyToastOptions }[] = []
  const api = {
    show: vi.fn((title, type, options) => { shown.push({ title, type, options }); return options.id! }),
    dismiss: vi.fn(),
    update: vi.fn(),
    updateQuietly: vi.fn(),
  } satisfies PresetApi
  const presets = createNotificationPresets(api)
  const body = () => render(shown[shown.length - 1].options.description as ReactElement)
  const last = () => shown[shown.length - 1]
  return { api, presets, body, last }
}

describe('notification presets', () => {
  it('message: avatar icon, preview, Reply and Mark read', () => {
    const { api, presets, body, last } = setup()
    const onReply = vi.fn()
    const onMarkRead = vi.fn()
    const id = presets.message({ id: 'm', from: 'Maya Chen', text: 'Running late', time: '2m', onReply, onMarkRead })
    expect(id).toBe('m')
    expect(last().title).toBe('Maya Chen')
    render(last().options.icon as ReactElement)
    expect(screen.getByRole('img', { name: 'Maya Chen' })).toHaveTextContent('MC')
    body()
    expect(screen.getByText('Running late')).toBeInTheDocument()
    expect(screen.getByText('2m')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Reply' }))
    fireEvent.click(screen.getByRole('button', { name: 'Mark read' }))
    expect(onReply).toHaveBeenCalledOnce()
    expect(onMarkRead).toHaveBeenCalledOnce()
    expect(api.dismiss).toHaveBeenCalledWith('m')
  })

  it('message: an image URL avatar renders an <img> with alt', () => {
    const { presets, last } = setup()
    presets.message({ from: 'Ana', avatar: 'https://x.test/a.png', text: 'hi' })
    render(last().options.icon as ReactElement)
    expect(screen.getByAltText('Ana')).toHaveAttribute('src', 'https://x.test/a.png')
  })

  it('call: avatar stack with +N, live timer, Join and Decline; stays open', () => {
    vi.useFakeTimers()
    const { presets, body, last } = setup()
    const onJoin = vi.fn()
    const onDecline = vi.fn()
    presets.call({
      title: 'Design sync',
      people: [{ name: 'Ana Ruiz' }, { name: 'Leo King' }, { name: 'Sam' }, { name: 'Kim' }],
      live: new Date(Date.now() - 42_000),
      onJoin,
      onDecline,
    })
    expect(last().options.timing?.displayDuration).toBeGreaterThan(1e9)
    expect(last().options.showProgress).toBe(false)
    render(last().options.icon as ReactElement)
    expect(screen.getByRole('img', { name: 'and 2 more' })).toHaveTextContent('+2')
    body()
    expect(screen.getByText('Ana, Leo and 2 others are in')).toBeInTheDocument()
    expect(screen.getByRole('timer')).toHaveTextContent('live 0:42')
    act(() => { vi.advanceTimersByTime(1000) })
    expect(screen.getByRole('timer')).toHaveTextContent('live 0:43')
    fireEvent.click(screen.getByRole('button', { name: 'Join' }))
    fireEvent.click(screen.getByRole('button', { name: 'Decline' }))
    expect(onJoin).toHaveBeenCalledOnce()
    expect(onDecline).toHaveBeenCalledOnce()
    vi.useRealTimers()
  })

  it('share: file chip with Open', () => {
    const { presets, body, last } = setup()
    const onOpen = vi.fn()
    presets.share({ from: 'Ana', note: 'Notes inside.', file: { name: 'Q3 report.pdf', size: '2.4 MB', meta: '12 pages' }, onOpen })
    expect(last().title).toBe('Ana shared a file')
    expect(last().options.showProgress).toBe(false)
    body()
    expect(screen.getByText('PDF')).toBeInTheDocument()
    expect(screen.getByText('2.4 MB · 12 pages')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Open' }))
    expect(onOpen).toHaveBeenCalledOnce()
  })

  it('connection: counts down quietly, then online() flips it to success', () => {
    vi.useFakeTimers()
    const { api, presets, last } = setup()
    const id = presets.connection({ id: 'net', retryIn: 2 })
    expect(last().title).toBe("You're offline")
    expect(last().options.titleMeta).toBe('retry in 2s')
    expect(last().options.duration).toBe(Infinity)
    act(() => { vi.advanceTimersByTime(1000) })
    expect(api.updateQuietly).toHaveBeenLastCalledWith('net', { titleMeta: 'retry in 1s' })
    presets.connection.online(id, { synced: 3 })
    expect(api.update).toHaveBeenCalledWith('net', expect.objectContaining({ title: 'Back online', titleMeta: '', type: 'success' }))
    render(api.update.mock.calls[0][1].description as ReactElement)
    expect(screen.getByText('3 offline changes synced')).toBeInTheDocument()
    act(() => { vi.advanceTimersByTime(5000) })
    expect(api.updateQuietly).toHaveBeenCalledTimes(1)
    vi.useRealTimers()
  })

  it('appUpdate: notes, version, Restart now and Later', () => {
    const { presets, body, last } = setup()
    const onRestart = vi.fn()
    const onLater = vi.fn()
    presets.appUpdate({ version: '2.4', notes: ['Faster sync', '12 bug fixes'], detail: '18 MB · takes about a minute', onRestart, onLater })
    expect(last().title).toBe('Update available')
    expect(last().options.titleMeta).toBe('v2.4')
    expect(last().options.showProgress).toBe(false)
    body()
    expect(screen.getAllByRole('listitem')).toHaveLength(2)
    expect(screen.queryByText(/v2\.4/)).toBeNull()
    expect(screen.getByText('18 MB · takes about a minute')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Restart now' }))
    fireEvent.click(screen.getByRole('button', { name: 'Later' }))
    expect(onRestart).toHaveBeenCalledOnce()
    expect(onLater).toHaveBeenCalledOnce()
  })

  it('permission: Allow and Not now; stays open', () => {
    const { presets, body, last } = setup()
    const onAllow = vi.fn()
    const onDeny = vi.fn()
    presets.permission({ title: 'Turn on notifications', text: 'Get a ping.', onAllow, onDeny })
    expect(last().options.timing?.displayDuration).toBeGreaterThan(1e9)
    body()
    fireEvent.click(screen.getByRole('button', { name: 'Allow' }))
    fireEvent.click(screen.getByRole('button', { name: 'Not now' }))
    expect(onAllow).toHaveBeenCalledOnce()
    expect(onDeny).toHaveBeenCalledOnce()
  })

  it('payment: amount with muted cents and a receipt button', () => {
    const { presets, body } = setup()
    const onClick = vi.fn()
    presets.payment({ amount: '$1,240.00', from: 'Northwind Studio', receipt: { id: 'INV-2041', method: 'Visa ••4242', onClick } })
    body()
    expect(screen.getByText('.00')).toBeInTheDocument()
    expect(screen.getByText('from Northwind Studio')).toBeInTheDocument()
    expect(screen.getByText('INV-2041 · Visa ••4242')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: /Receipt/ }))
    expect(onClick).toHaveBeenCalledOnce()
  })

  it('achievement confetti: default palette, one colour, a list, or off', () => {
    const { presets, body } = setup()
    const pieces = () => [...document.querySelectorAll<HTMLElement>('.gooey-confettiPiece')].map(e => e.style.getPropertyValue('--c'))

    presets.achievement({ title: 't', badge: 1 })
    let r = body()
    expect(pieces()[0]).toBe('var(--gooey-confetti-1, var(--_gooey-confetti-1))')
    r.unmount()

    presets.achievement({ title: 't', badge: 1, confetti: '#ff0066' })
    r = body()
    expect(new Set(pieces())).toEqual(new Set(['#ff0066']))
    r.unmount()

    presets.achievement({ title: 't', badge: 1, confetti: ['red', 'blue'] })
    r = body()
    expect(pieces().slice(0, 3)).toEqual(['red', 'blue', 'red'])
    r.unmount()

    presets.achievement({ title: 't', badge: 1, confetti: false })
    r = body()
    expect(document.querySelector('.gooey-confetti')).toBeNull()
    expect(screen.getByText('1')).toBeInTheDocument()
    r.unmount()

    // No badge needed: it pops from the card's shoulder
    presets.achievement({ title: 't', text: 'no badge' })
    body()
    expect(document.querySelector('.gooey-confetti')).not.toBeNull()
  })

  it('achievement: badge, day dots and best', () => {
    const { presets, body } = setup()
    presets.achievement({ title: '7-day streak', text: 'Keep it going.', badge: 7, days: [true, true, false, true, true, true, true], best: 12 })
    const { container } = body()
    expect(screen.getByText('7')).toBeInTheDocument()
    expect(screen.getByRole('list', { name: '6 of 7 days' })).toBeInTheDocument()
    expect(container.querySelectorAll('.gooey-day-today')).toHaveLength(1)
    expect(screen.getByText('best 12')).toBeInTheDocument()
    expect(container.querySelector('.gooey-confetti')).toHaveAttribute('aria-hidden', 'true')
    expect(container.querySelectorAll('.gooey-confetti-squiggle').length).toBeGreaterThan(0)
    // A back copy (clipped, behind the card edge) and a front copy per piece;
    // only once: a remounted body (hover re-expand) skips it
    const back = container.querySelectorAll('.gooey-confettiBack .gooey-confetti-back').length
    expect(back).toBeGreaterThan(0)
    expect(container.querySelectorAll('.gooey-confettiFront .gooey-confetti-front')).toHaveLength(back)
    expect(body().container.querySelector('.gooey-confetti')).toBeNull()
  })

  it('steps: count, progress bar, done and current step with start', () => {
    const { presets, body } = setup()
    const onStart = vi.fn()
    presets.steps({
      title: 'Set up workspace',
      steps: [{ label: 'Create account', done: true }, { label: 'Invite team' }, { label: 'First project' }],
      onStart,
    })
    const { container } = body()
    expect(screen.getByText('1/3')).toBeInTheDocument()
    expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '1')
    expect(container.querySelector('.gooey-step-done')).toHaveTextContent('Create account')
    fireEvent.click(screen.getByRole('button', { name: 'Start: Invite team' }))
    expect(onStart).toHaveBeenCalledWith(1)
  })
})

describe('gooeyToast preset methods', () => {
  beforeEach(() => { _resetQueue(); vi.mocked(toast.custom).mockClear() })
  afterEach(() => _resetQueue())

  it('each preset creates a toast and returns its id', () => {
    const ids = [
      gooeyToast.message({ from: 'A', text: 't' }),
      gooeyToast.call({ title: 'c', people: [], onJoin: () => {} }),
      gooeyToast.share({ from: 'A', file: { name: 'f.png' }, onOpen: () => {} }),
    ]
    ids.forEach(id => expect(typeof id).toBe('string'))
    expect(toast.custom).toHaveBeenCalledTimes(3)
    for (const name of ['connection', 'appUpdate', 'permission', 'payment', 'achievement', 'steps'] as const) {
      expect(typeof gooeyToast[name]).toBe('function')
    }
    expect(typeof gooeyToast.connection.online).toBe('function')
  })
})
