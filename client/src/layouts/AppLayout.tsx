import {
  useEffect,
  useId,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
} from 'react'
import { useMutation } from '@tanstack/react-query'
import {
  ChevronDown,
  Folder,
  LayoutDashboard,
  ListTodo,
  LogOut,
  Menu,
  User,
  X,
  type LucideIcon,
} from 'lucide-react'
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router'
import { useToast } from '../components/Toast'
import { api, TOKEN_KEY } from '../lib/api'
import { queryClient } from '../lib/queryClient'
import { lockBodyScroll } from '../lib/scrollLock'
import { setAnonymous } from '../store/authSlice'
import { useAppDispatch, useAppSelector } from '../store/hooks'
import { setSidebarOpen, toggleCompactMode, toggleSidebar } from '../store/uiSlice'

interface NavItem {
  to: string
  label: string
  end: boolean
  icon: LucideIcon
}

const primaryNavItems: NavItem[] = [
  { to: '/dashboard', label: 'Dashboard', end: true, icon: LayoutDashboard },
  { to: '/projects', label: 'Projects', end: false, icon: Folder },
  { to: '/tasks', label: 'Tasks', end: false, icon: ListTodo },
]

function WorkspaceBrandMark({ className = 'h-[18px] w-[22px]' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 20"
      fill="none"
      className={`shrink-0 ${className}`}
      aria-hidden="true"
    >
      <path d="M2 18.5 8.8 1.5h3.8L5.8 18.5H2Z" fill="#115E59" />
      <path d="M9.8 18.5 16.6 1.5h3.8L13.6 18.5H9.8Z" fill="#0D9488" />
    </svg>
  )
}

function getUserInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return 'U'
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase()
}

export function AppLayout() {
  const dispatch = useAppDispatch()
  const navigate = useNavigate()
  const location = useLocation()
  const toast = useToast()
  const user = useAppSelector((state) => state.auth.user)
  const sidebarOpen = useAppSelector((state) => state.ui.sidebarOpen)
  const compactMode = useAppSelector((state) => state.ui.compactMode)

  const [accountMenuOpen, setAccountMenuOpen] = useState(false)
  const accountMenuId = useId()
  const accountMenuContainerRef = useRef<HTMLDivElement>(null)
  const accountButtonRef = useRef<HTMLButtonElement>(null)
  const sidebarToggleButtonRef = useRef<HTMLButtonElement>(null)
  const profileMenuItemRef = useRef<HTMLAnchorElement>(null)
  const logoutMenuItemRef = useRef<HTMLButtonElement>(null)
  const logoutInFlightRef = useRef(false)

  const logoutMutation = useMutation({
    mutationFn: () => api.post('/auth/logout'),
    onSettled: () => {
      logoutInFlightRef.current = false
      localStorage.removeItem(TOKEN_KEY)
      queryClient.clear()
      dispatch(setSidebarOpen(false))
      navigate('/', { replace: true })
      dispatch(setAnonymous())
      toast('success', 'Logged out.')
    },
  })

  useEffect(() => {
    setAccountMenuOpen(false)
    dispatch(setSidebarOpen(false))
  }, [dispatch, location.pathname, location.search])

  useEffect(() => {
    if (!sidebarOpen) return

    const desktopQuery = window.matchMedia('(min-width: 1024px)')
    if (desktopQuery.matches) {
      dispatch(setSidebarOpen(false))
      return
    }

    const releaseScrollLock = lockBodyScroll()

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault()
        dispatch(setSidebarOpen(false))
        window.requestAnimationFrame(() => {
          sidebarToggleButtonRef.current?.focus()
        })
      }
    }

    const handleDesktopChange = (event: MediaQueryListEvent) => {
      if (event.matches) {
        dispatch(setSidebarOpen(false))
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    desktopQuery.addEventListener('change', handleDesktopChange)
    return () => {
      releaseScrollLock()
      window.removeEventListener('keydown', handleKeyDown)
      desktopQuery.removeEventListener('change', handleDesktopChange)
    }
  }, [dispatch, sidebarOpen])

  useEffect(() => {
    if (!accountMenuOpen) {
      return
    }

    const handlePointerDown = (event: PointerEvent) => {
      const target = event.target as Node | null
      if (target && !accountMenuContainerRef.current?.contains(target)) {
        setAccountMenuOpen(false)
      }
    }

    const handleFocusIn = (event: FocusEvent) => {
      const target = event.target as Node | null
      if (target && !accountMenuContainerRef.current?.contains(target)) {
        setAccountMenuOpen(false)
      }
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault()
        setAccountMenuOpen(false)
        accountButtonRef.current?.focus()
      } else if (event.key === 'Tab') {
        setAccountMenuOpen(false)
      }
    }

    document.addEventListener('pointerdown', handlePointerDown)
    document.addEventListener('focusin', handleFocusIn)
    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown)
      document.removeEventListener('focusin', handleFocusIn)
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [accountMenuOpen])

  const closeSidebar = () => dispatch(setSidebarOpen(false))

  const getEnabledMenuItems = (): HTMLElement[] => {
    const items: HTMLElement[] = []
    if (profileMenuItemRef.current) {
      items.push(profileMenuItemRef.current)
    }
    if (logoutMenuItemRef.current && !logoutMenuItemRef.current.disabled) {
      items.push(logoutMenuItemRef.current)
    }
    return items
  }

  const handleAccountTriggerClick = () => {
    if (sidebarOpen) {
      closeSidebar()
    }
    setAccountMenuOpen((open) => !open)
  }

  const handleAccountTriggerKeyDown = (event: ReactKeyboardEvent<HTMLButtonElement>) => {
    if (event.key === 'ArrowDown') {
      event.preventDefault()
      if (sidebarOpen) {
        closeSidebar()
      }
      setAccountMenuOpen(true)
      window.requestAnimationFrame(() => {
        profileMenuItemRef.current?.focus()
      })
    } else if (event.key === 'ArrowUp') {
      event.preventDefault()
      if (sidebarOpen) {
        closeSidebar()
      }
      setAccountMenuOpen(true)
      window.requestAnimationFrame(() => {
        const items = getEnabledMenuItems()
        items[items.length - 1]?.focus()
      })
    } else if ((event.key === 'Enter' || event.key === ' ') && !accountMenuOpen) {
      event.preventDefault()
      if (sidebarOpen) {
        closeSidebar()
      }
      setAccountMenuOpen(true)
      window.requestAnimationFrame(() => {
        profileMenuItemRef.current?.focus()
      })
    }
  }

  const handleAccountMenuKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    const items = getEnabledMenuItems()
    if (items.length === 0) {
      return
    }
    const activeIndex = items.indexOf(document.activeElement as HTMLElement)

    if (event.key === 'ArrowDown') {
      event.preventDefault()
      const nextIndex = activeIndex === -1 ? 0 : (activeIndex + 1) % items.length
      items[nextIndex]?.focus()
    } else if (event.key === 'ArrowUp') {
      event.preventDefault()
      const prevIndex =
        activeIndex === -1 ? items.length - 1 : (activeIndex - 1 + items.length) % items.length
      items[prevIndex]?.focus()
    } else if (event.key === 'Home') {
      event.preventDefault()
      items[0]?.focus()
    } else if (event.key === 'End') {
      event.preventDefault()
      items[items.length - 1]?.focus()
    }
  }

  const handleProfileClick = () => {
    setAccountMenuOpen(false)
    closeSidebar()
  }

  const handleLogoutClick = () => {
    if (logoutMutation.isPending || logoutInFlightRef.current) {
      return
    }
    logoutInFlightRef.current = true
    setAccountMenuOpen(false)
    closeSidebar()
    logoutMutation.mutate()
  }

  return (
    <div className="flex min-h-dvh bg-[#F8F9FB] text-slate-900">
      {sidebarOpen && (
        <div
          aria-hidden="true"
          onClick={closeSidebar}
          className="fixed inset-0 z-40 bg-slate-900/35 lg:hidden"
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-[220px] shrink-0 flex-col border-r border-slate-200 bg-white transition-[transform,visibility] duration-200 lg:sticky lg:top-0 lg:h-dvh lg:translate-x-0 lg:visible ${
          sidebarOpen ? 'visible translate-x-0' : 'invisible -translate-x-full'
        }`}
      >
        <div className="flex h-[60px] shrink-0 items-center justify-between border-b border-slate-200/90 px-4">
          <Link
            to="/dashboard"
            onClick={closeSidebar}
            className="inline-flex items-center gap-2 rounded-md py-1 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700"
          >
            <WorkspaceBrandMark />
            <span className="text-[16px] font-semibold tracking-[-0.02em] text-slate-900">
              TaskFlow
            </span>
          </Link>

          <button
            type="button"
            aria-label="Close sidebar"
            onClick={() => {
              closeSidebar()
              window.requestAnimationFrame(() => {
                sidebarToggleButtonRef.current?.focus()
              })
            }}
            className="inline-flex h-8 w-8 items-center justify-center rounded-md text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700 lg:hidden"
          >
            <X className="h-4 w-4" strokeWidth={1.75} />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-3" aria-label="Primary">
          <div className="space-y-0.5">
            {primaryNavItems.map((item) => {
              const Icon = item.icon
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  onClick={closeSidebar}
                  className={({ isActive }) =>
                    `group flex items-center gap-2.5 rounded-md px-2.5 py-2 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700 ${
                      isActive
                        ? 'bg-teal-50 text-teal-800'
                        : 'text-slate-600 hover:bg-slate-100/80 hover:text-slate-900'
                    }`
                  }
                >
                  {({ isActive }) => (
                    <>
                      <Icon
                        aria-hidden="true"
                        strokeWidth={1.75}
                        className={`h-4 w-4 shrink-0 ${
                          isActive
                            ? 'text-teal-700'
                            : 'text-slate-400 group-hover:text-slate-600'
                        }`}
                      />
                      <span className="truncate">{item.label}</span>
                    </>
                  )}
                </NavLink>
              )
            })}
          </div>
        </nav>

        <div className="shrink-0 border-t border-slate-200/80 px-4 py-3.5">
          <div className="flex items-center gap-2">
            <WorkspaceBrandMark className="h-[15px] w-[18px]" />
            <span className="text-sm font-medium tracking-[-0.015em] text-slate-600">
              TaskFlow
            </span>
          </div>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-[60px] shrink-0 items-center justify-between gap-3 border-b border-slate-200/90 bg-white px-4 sm:px-6">
          <div className="flex min-w-0 items-center gap-2.5">
            <button
              ref={sidebarToggleButtonRef}
              type="button"
              aria-label="Toggle sidebar"
              aria-expanded={sidebarOpen}
              onClick={() => {
                setAccountMenuOpen(false)
                dispatch(toggleSidebar())
              }}
              className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-slate-200 bg-white text-slate-600 transition-colors hover:bg-slate-50 hover:text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700 lg:hidden"
            >
              <Menu className="h-4 w-4" strokeWidth={1.75} />
            </button>
            <span className="truncate text-sm font-medium text-slate-600">Workspace</span>
          </div>

          <div className="flex shrink-0 items-center gap-2.5 sm:gap-3.5">
            <button
              type="button"
              role="switch"
              aria-checked={compactMode}
              aria-label="Compact mode"
              title="Toggle compact mode"
              onClick={() => dispatch(toggleCompactMode())}
              className={`inline-flex items-center gap-2 rounded-md border px-2.5 py-1.5 text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700 ${
                compactMode
                  ? 'border-teal-700/35 bg-teal-50/75 text-teal-800'
                  : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50 hover:text-slate-900'
              }`}
            >
              <span>Compact</span>
              <span
                aria-hidden="true"
                className={`relative inline-flex h-4 w-7 shrink-0 items-center rounded-full transition-colors ${
                  compactMode ? 'bg-teal-700' : 'bg-slate-300'
                }`}
              >
                <span
                  className={`inline-block h-3 w-3 transform rounded-full bg-white transition-transform ${
                    compactMode ? 'translate-x-3.5' : 'translate-x-0.5'
                  }`}
                />
              </span>
            </button>

            {user && (
              <>
                <span aria-hidden="true" className="hidden h-5 w-px bg-slate-200 sm:block" />
                <div ref={accountMenuContainerRef} className="relative">
                  <button
                    ref={accountButtonRef}
                    type="button"
                    aria-haspopup="menu"
                    aria-expanded={accountMenuOpen}
                    aria-controls={accountMenuOpen ? accountMenuId : undefined}
                    onClick={handleAccountTriggerClick}
                    onKeyDown={handleAccountTriggerKeyDown}
                    className={`group flex min-w-0 items-center gap-2 rounded-lg px-1.5 py-1 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700 sm:gap-2.5 sm:px-2 ${
                      accountMenuOpen ? 'bg-slate-100/80' : 'hover:bg-slate-100/70'
                    }`}
                  >
                    <span className="sr-only sm:hidden">Account menu for {user.name}</span>
                    <span
                      aria-hidden="true"
                      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-teal-200/80 bg-teal-50 text-xs font-medium tracking-tight text-teal-800"
                    >
                      {getUserInitials(user.name)}
                    </span>
                    <span className="hidden min-w-0 text-left sm:block">
                      <span className="block max-w-[150px] truncate text-sm font-medium leading-tight text-slate-900 lg:max-w-[190px]">
                        {user.name}
                      </span>
                      <span className="block max-w-[150px] truncate text-xs leading-tight text-slate-500 lg:max-w-[190px]">
                        {user.email}
                      </span>
                    </span>
                    <ChevronDown
                      aria-hidden="true"
                      strokeWidth={1.75}
                      className={`h-4 w-4 shrink-0 transition-transform duration-150 ${
                        accountMenuOpen
                          ? 'rotate-180 text-slate-600'
                          : 'text-slate-400 group-hover:text-slate-600'
                      }`}
                    />
                  </button>

                  {accountMenuOpen && (
                    <div
                      id={accountMenuId}
                      role="menu"
                      aria-label="Account menu"
                      onKeyDown={handleAccountMenuKeyDown}
                      className="absolute right-0 top-full z-30 mt-1.5 w-44 max-w-[calc(100vw-2rem)] rounded-lg border border-slate-200 bg-white p-1 shadow-[0_8px_24px_rgba(15,23,42,0.08)]"
                    >
                      <Link
                        ref={profileMenuItemRef}
                        to="/profile"
                        role="menuitem"
                        onClick={handleProfileClick}
                        className="group flex w-full items-center gap-2.5 rounded-md px-3 py-2 text-left text-sm font-medium text-slate-700 transition-colors hover:bg-slate-100/80 hover:text-slate-900 focus:bg-slate-100/80 focus:text-slate-900 focus:outline-none"
                      >
                        <User
                          aria-hidden="true"
                          strokeWidth={1.75}
                          className="h-4 w-4 shrink-0 text-slate-400 group-hover:text-slate-600 group-focus:text-slate-600"
                        />
                        <span>Profile</span>
                      </Link>

                      <button
                        ref={logoutMenuItemRef}
                        type="button"
                        role="menuitem"
                        disabled={logoutMutation.isPending}
                        onClick={handleLogoutClick}
                        className="group mt-0.5 flex w-full items-center gap-2.5 rounded-md px-3 py-2 text-left text-sm font-medium text-slate-700 transition-colors hover:bg-slate-100/80 hover:text-slate-900 focus:bg-slate-100/80 focus:text-slate-900 focus:outline-none disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        <LogOut
                          aria-hidden="true"
                          strokeWidth={1.75}
                          className="h-4 w-4 shrink-0 text-slate-400 group-hover:text-slate-600 group-focus:text-slate-600"
                        />
                        <span>{logoutMutation.isPending ? 'Logging out…' : 'Logout'}</span>
                      </button>
                    </div>
                  )}
                </div>
              </>
            )}
          </div>
        </header>

        <main
          className={`flex min-w-0 flex-1 flex-col ${
            compactMode
              ? 'px-4 py-4 sm:px-5 lg:px-6 lg:py-5'
              : 'px-4 py-5 sm:px-6 lg:px-7 lg:py-6'
          }`}
        >
          <Outlet />
        </main>
      </div>
    </div>
  )
}
