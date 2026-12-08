import useResource from '../../hooks/useResource'
import { fetchOnThisDay } from '../../utils/loveStoryApi'
import OnThisDay from './OnThisDay'
import UpcomingEvents from './UpcomingEvents'

// Dải "hôm nay" ngay dưới phần giới thiệu: ngày này tháng trước (trái) + sự kiện
// sắp tới (phải). Không có kỷ niệm nào trùng ngày thì sự kiện chiếm cả hàng.
export default function TodayStrip({ onOpenStory }) {
  const { data } = useResource(fetchOnThisDay)
  const hasMemories = Boolean(data?.length)
  return (
    <section aria-label="Hôm nay" className="relative mx-auto grid w-full max-w-5xl gap-6 px-6 md:grid-cols-2">
      {hasMemories && <OnThisDay items={data} onOpenStory={onOpenStory} />}
      <UpcomingEvents className={hasMemories ? '' : 'md:col-span-2'} />
    </section>
  )
}
