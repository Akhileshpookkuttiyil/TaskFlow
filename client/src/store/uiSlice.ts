import { createSlice, type PayloadAction } from '@reduxjs/toolkit'

export const SIDEBAR_COLLAPSED_KEY = 'taskflow.sidebarCollapsed'

function loadSidebarCollapsed(): boolean {
  if (typeof window === 'undefined') {
    return false
  }
  try {
    return window.localStorage.getItem(SIDEBAR_COLLAPSED_KEY) === 'true'
  } catch {
    return false
  }
}

export interface UiState {
  sidebarOpen: boolean
  sidebarCollapsed: boolean
}

const initialState: UiState = {
  sidebarOpen: false,
  sidebarCollapsed: loadSidebarCollapsed(),
}

const uiSlice = createSlice({
  name: 'ui',
  initialState,
  reducers: {
    toggleSidebar(state) {
      state.sidebarOpen = !state.sidebarOpen
    },
    setSidebarOpen(state, action: PayloadAction<boolean>) {
      state.sidebarOpen = action.payload
    },
    toggleSidebarCollapsed(state) {
      state.sidebarCollapsed = !state.sidebarCollapsed
    },
  },
})

export const {
  toggleSidebar,
  setSidebarOpen,
  toggleSidebarCollapsed,
} = uiSlice.actions
export default uiSlice.reducer
