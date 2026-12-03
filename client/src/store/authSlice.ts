import { createSlice, type PayloadAction } from '@reduxjs/toolkit'

export interface User {
  _id: string
  name: string
  email: string
  createdAt?: string
  updatedAt?: string
}

export type AuthState =
  | { status: 'checking' | 'unavailable' | 'anonymous'; user: null }
  | { status: 'authenticated'; user: User }

const initialState: AuthState = {
  status: 'checking',
  user: null,
}

const authSlice = createSlice({
  name: 'auth',
  initialState: initialState as AuthState,
  reducers: {
    setChecking: (): AuthState => ({ status: 'checking', user: null }),
    setUnavailable: (): AuthState => ({ status: 'unavailable', user: null }),
    setAnonymous: (): AuthState => ({ status: 'anonymous', user: null }),
    setAuthenticated: (_state, action: PayloadAction<User>): AuthState => ({
      status: 'authenticated',
      user: action.payload,
    }),
  },
})

export const { setChecking, setUnavailable, setAnonymous, setAuthenticated } = authSlice.actions
export default authSlice.reducer
