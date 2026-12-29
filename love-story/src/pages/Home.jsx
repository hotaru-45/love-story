import AntdRoot from '../components/AntdRoot'
import LoveStoryDataProvider from '../components/LoveStoryDataProvider'
import DailyProvider from '../components/DailyProvider'
import UnlockProvider from '../components/UnlockProvider'
import Experience from './Experience'

export default function Home({ onRelock }) {
  return (
    <AntdRoot>
      <LoveStoryDataProvider>
        <DailyProvider>
          <UnlockProvider>
            <Experience onRelock={onRelock} />
          </UnlockProvider>
        </DailyProvider>
      </LoveStoryDataProvider>
    </AntdRoot>
  )
}
