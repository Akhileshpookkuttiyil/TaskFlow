import { configureStore } from '@reduxjs/toolkit'
import authReducer from './authSlice'
import uiReducer, { SIDEBAR_COLLAPSED_KEY } from './uiSlice'

export const store = configureStore({
  reducer: {
    auth: authReducer,
    ui: uiReducer,
  },
})

let lastSidebarCollapsed = store.getState().ui.sidebarCollapsed

store.subscribe(() => {
  const nextSidebarCollapsed = store.getState().ui.sidebarCollapsed
  if (nextSidebarCollapsed === lastSidebarCollapsed) {
    return
  }
  lastSidebarCollapsed = nextSidebarCollapsed
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(SIDEBAR_COLLAPSED_KEY, String(nextSidebarCollapsed))
    } catch {
      // Ignore storage errors (e.g. restricted storage environments)
    }
  }
})

export type RootState = ReturnType<typeof store.getState>
export type AppDispatch = typeof store.dispatch
