import { useState } from 'react'
import { DatePicker, Input, Modal, Switch } from 'antd'
import dayjs from 'dayjs'
import ImagePickerField from '../ImagePickerField'
import InlineError from '../ui/InlineError'
import { uploadImage } from '../../utils/loveStoryApi'

const NOTE_MAX = 500

// Hoàn thành một điều muốn làm: ngày, ảnh, ghi chú, và tuỳ chọn biến thành chương kỷ niệm.
export default function BucketCompleteModal({ item, onClose, onSubmit }) {
  const [doneAt, setDoneAt] = useState(dayjs())
  const [file, setFile] = useState(null)
  const [preview, setPreview] = useState(null)
  const [note, setNote] = useState('')
  const [makeChapter, setMakeChapter] = useState(false)
  const [touchedSwitch, setTouchedSwitch] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState(null)

  function handlePick(f, url) {
    setFile(f)
    setPreview(url)
    if (!touchedSwitch) setMakeChapter(true)
  }

  async function handleOk() {
    if (!doneAt) {
      setError('Chọn ngày đã làm nhé')
      return
    }
    setSaving(true)
    setError(null)
    try {
      const photo = file ? await uploadImage(file, 'bucket-items') : ''
      await onSubmit({
        done_at: doneAt.format('YYYY-MM-DD'),
        photo,
        note: note.trim(),
        make_chapter: makeChapter,
      })
      onClose()
    } catch (err) {
      setError(err.message || 'Chưa lưu được, thử lại nhé')
    } finally {
      setSaving(false)
    }
  }

  return (
    <Modal
      open
      onCancel={onClose}
      onOk={handleOk}
      okText="Đã làm xong"
      cancelText="Huỷ"
      okButtonProps={{ loading: saving, size: 'large' }}
      cancelButtonProps={{ size: 'large', disabled: saving }}
      title={`Đã làm: ${item.title}`}
      destroyOnHidden
      maskClosable={!saving}
    >
      <div className="flex flex-col gap-5 pt-2">
        <label className="flex flex-col gap-1.5">
          <span className="text-sm font-medium">Ngày làm</span>
          <DatePicker
            size="large"
            format="DD/MM/YYYY"
            value={doneAt}
            onChange={setDoneAt}
            disabledDate={(d) => d.isAfter(dayjs(), 'day')}
            className="w-full sm:w-64"
          />
        </label>
        <div className="flex flex-col gap-1.5">
          <span className="text-sm font-medium">Ảnh kỷ niệm (tuỳ chọn)</span>
          <ImagePickerField previewUrl={preview} onPick={handlePick} />
        </div>
        <label className="flex flex-col gap-1.5">
          <span className="text-sm font-medium">Ghi chú</span>
          <Input.TextArea
            value={note}
            onChange={(e) => setNote(e.target.value)}
            maxLength={NOTE_MAX}
            showCount
            autoSize={{ minRows: 3, maxRows: 8 }}
            placeholder="Hôm đó thế nào?"
          />
        </label>
        <label className="flex min-h-11 items-center justify-between gap-4 rounded-2xl border border-black/10 px-4 py-2">
          <span>
            <span className="block text-sm font-medium">Thêm thành chương kỷ niệm</span>
            <span className="block text-xs text-neutral-500">Chương mới sẽ hiện trong phần Chuyện kể.</span>
          </span>
          <Switch
            checked={makeChapter}
            onChange={(v) => {
              setTouchedSwitch(true)
              setMakeChapter(v)
            }}
          />
        </label>
        <InlineError message={error} tone="light" />
      </div>
    </Modal>
  )
}
