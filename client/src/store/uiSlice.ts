import { createSlice, type PayloadAction } from '@reduxjs/toolkit'

export interface UiState {
  sidebarOpen: boolean
  compactMode: boolean
}

const initialState: UiState = {
  sidebarOpen: false,
  compactMode: false,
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
    toggleCompactMode(state) {
      state.compactMode = !state.compactMode
    },
    setCompactMode(state, action: PayloadAction<boolean>) {
      state.compactMode = action.payload
    },
  },
})

export const { toggleSidebar, setSidebarOpen, toggleCompactMode, setCompactMode } = uiSlice.actions
export default uiSlice.reducer
