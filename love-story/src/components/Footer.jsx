import { Heart, Settings } from 'lucide-react'
import Art from './ui/Art'
import { useLoveStoryData } from '../hooks/loveStoryDataContext'

export default function Footer({ onOpenSettings }) {
  const { footerInfo, coupleInfo } = useLoveStoryData()

  return (
    <footer className="relative z-10 border-t border-white/5 px-6 pb-28 pt-14 text-center">
      <Art name="bouquet" className="mx-auto mb-4 h-20 w-20" />
      <p className="font-script text-4xl text-gradient-rose">
        {coupleInfo.person1} &amp; {coupleInfo.person2}
      </p>
      {footerInfo.madeBy && (
        <p className="mt-3 inline-flex items-center gap-1.5 text-sm text-dusk">
          Thực hiện với
          <Heart className="h-3.5 w-3.5 text-rose-400" fill="currentColor" aria-label="tình yêu" />
          bởi <span className="text-mist">{footerInfo.madeBy}</span>
        </p>
      )}
      <div className="mt-6">
        <button type="button" onClick={onOpenSettings} className="btn-ghost">
          <Settings className="h-4 w-4" aria-hidden="true" />
          Cài đặt
        </button>
      </div>
    </footer>
  )
}
