import { useLayoutEffect, useMemo } from 'react'
import { PreferencesContext } from '../hooks/preferencesContext'
import { useLocalStorage } from '../hooks/useLocalStorage'
import { useAccountPrefs } from '../hooks/useAccountPrefs'
import { DEFAULT_APPEARANCE, applyAppearance, cleanAppearance } from '../utils/theme'

// Mặc định bật đủ hiệu ứng trên mọi máy; muốn giảm thì chỉnh trong Cài đặt.
const DEFAULT_PREFERENCES = { music: true, reducedMotion: false, performanceMode: false }

const ALL_DEFAULTS = { ...DEFAULT_PREFERENCES, ...DEFAULT_APPEARANCE }

export default function PreferencesProvider({ children }) {
  const [prefs, setPrefs] = useLocalStorage('love-story-preferences', DEFAULT_PREFERENCES)

  const appearance = useMemo(() => cleanAppearance(prefs), [prefs])
  useLayoutEffect(() => applyAppearance(appearance), [appearance])

  // CSS và scrollToSection đọc class này, không theo cài đặt của hệ điều hành.
  useLayoutEffect(() => {
    document.documentElement.classList.toggle('reduce-motion', Boolean(prefs.reducedMotion))
  }, [prefs.reducedMotion])
  const accountSave = useAccountPrefs(prefs, setPrefs, ALL_DEFAULTS)

  const value = useMemo(() => {
    const change = (next) => setPrefs((prev) => ({ ...prev, ...next, unsaved: { ...prev.unsaved, ...next } }))
    return {
      ...appearance,
      accountSave,
      setAppearance: change,
      music: prefs.music,
      reducedMotion: prefs.reducedMotion,
      performanceMode: prefs.performanceMode,
      lite: prefs.reducedMotion || prefs.performanceMode,
      setMusic: (music) => change({ music }),
      setReducedMotion: (reducedMotion) => change({ reducedMotion }),
      setPerformanceMode: (performanceMode) => change({ performanceMode }),
    }
  }, [prefs, appearance, accountSave, setPrefs])

  return <PreferencesContext.Provider value={value}>{children}</PreferencesContext.Provider>
}
