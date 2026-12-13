import { createContext, useContext } from 'react'
export const AppCtx = createContext({ loaded: false, go: () => {} })
export const useApp = () => useContext(AppCtx)
