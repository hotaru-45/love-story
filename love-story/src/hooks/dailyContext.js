import { createContext, useContext } from 'react'

export const DailyContext = createContext(null)

export function useDaily() {
  const ctx = useContext(DailyContext)
  if (!ctx) throw new Error('useDaily must be used inside <DailyProvider>')
  return ctx
}
