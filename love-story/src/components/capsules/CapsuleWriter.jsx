import { useMemo, useState } from 'react'
import { DatePicker, Form, Input, Modal } from 'antd'
import dayjs from 'dayjs'
import { CalendarHeart, Send } from 'lucide-react'
import InlineError from '../ui/InlineError'
import useResource from '../../hooks/useResource'
import { audioUrl, fetchUpcomingEvents, uploadImage } from '../../utils/loveStoryApi'
import VoiceRecorder from '../voice/VoiceRecorder'
import { formatKey, nextAnniversary } from './capsuleDates'

const TITLE_MAX = 80
const CONTENT_MAX = 5000

// Các chip chọn nhanh ngày mở; "custom" mở DatePicker.
function buildQuickDates(anniversary) {
  const today = dayjs()
  const list = []
  if (anniversary) {
    list.push({
      key: 'anniversary',
      label: `Kỷ niệm ${anniversary.years} năm (${anniversary.date.format('DD/MM')})`,
      value: anniversary.date.format('YYYY-MM-DD'),
    })
  }
  list.push({ key: '1m', label: '1 tháng nữa', value: today.add(1, 'month').format('YYYY-MM-DD') })
  list.push({ key: '6m', label: '6 tháng nữa', value: today.add(6, 'month').format('YYYY-MM-DD') })
  list.push({ key: 'custom', label: 'Tự chọn ngày', value: null })
  return list
}

function QuickDatePicker({ value, onChange, options }) {
  const matched = options.find((o) => o.value && o.value === value)
  const [custom, setCustom] = useState(Boolean(value) && !matched)
  const activeKey = custom ? 'custom' : matched?.key

  return (
    <div className="flex flex-col gap-3">
      <div role="radiogroup" aria-label="Ngày mở thư" className="flex flex-wrap gap-2">
        {options.map((o) => {
          const checked = activeKey === o.key
          return (
            <button
              key={o.key}
              type="button"
              role="radio"
              aria-checked={checked}
              onClick={() => {
                setCustom(o.key === 'custom')
                if (o.value) onChange(o.value)
              }}
              className={`inline-flex min-h-11 items-center gap-1.5 rounded-full border px-4 text-sm transition-colors ${
                checked
                  ? 'border-rose-500 bg-rose-50 font-semibold text-rose-700'
                  : 'border-black/10 text-ink hover:border-rose-300'
              }`}
            >
              {o.key === 'anniversary' && <CalendarHeart className="h-4 w-4" aria-hidden="true" />}
              {o.label}
            </button>
          )
        })}
      </div>
      {custom && (
        <DatePicker
          aria-label="Chọn ngày mở thư"
          format="DD/MM/YYYY"
          size="large"
          className="w-full sm:w-64"
          value={value ? dayjs(value) : null}
          disabledDate={(d) => !d.isAfter(dayjs(), 'day')}
          onChange={(d) => onChange(d ? d.format('YYYY-MM-DD') : null)}
        />
      )}
    </div>
  )
}

// Ô giọng nói như một input của Form: value = { file: File|null, removed: boolean }.
function VoiceField({ value, onChange, existingUrl }) {
  const v = value || { file: null, removed: false }
  return (
    <VoiceRecorder
      value={v.file}
      existingUrl={v.removed ? null : existingUrl}
      onChange={(file) => onChange({ ...v, file })}
      onRemoveExisting={() => onChange({ file: null, removed: true })}
    />
  )
}

// Modal viết / sửa thư hẹn giờ. `capsule` có giá trị → đang sửa thư của mình.
// Mốc 'Kỷ niệm N năm' lấy từ server (Couple_events_upcoming); chưa tải xong thì tự tính từ startDate.
const fetchEvents = () => fetchUpcomingEvents(20)
function anniversaryFromEvents(events) {
  // Đúng hôm kỷ niệm thì mốc là hôm nay — server chỉ nhận ngày mở sau hôm nay, nên bỏ qua.
  const e = (events || []).find((x) => x.auto && x.days_left > 0 && String(x._id).startsWith('auto-year-'))
  return e ? { years: Number(String(e._id).slice('auto-year-'.length)), date: dayjs(e.date) } : null
}

export default function CapsuleWriter({ open, capsule, startDate, onClose, onSubmit }) {
  const [form] = Form.useForm()
  const [sending, setSending] = useState(false)
  const [error, setError] = useState(null)
  const { data: events } = useResource(fetchEvents, { refetchOnVisible: false })
  const anniversary = useMemo(() => anniversaryFromEvents(events) || nextAnniversary(startDate), [events, startDate])
  const options = useMemo(() => buildQuickDates(anniversary), [anniversary])
  const initialValues = capsule
    ? { title: capsule.title, content: capsule.content, open_at: capsule.open_at, voice: { file: null, removed: false } }
    : { title: '', content: '', open_at: options[0].value, voice: { file: null, removed: false } }

  async function handleOk() {
    let values
    try {
      values = await form.validateFields()
    } catch {
      return
    }
    setSending(true)
    setError(null)
    try {
      const { voice: voiceField, ...rest } = values
      const payload = { ...rest, title: values.title.trim(), content: values.content.trim() }
      if (voiceField?.file) payload.voice = await uploadImage(voiceField.file, 'voice-notes')
      else if (voiceField?.removed) payload.voice = ''
      await onSubmit(payload)
      onClose()
    } catch (err) {
      setError(err.message || 'Không gửi được lá thư, thử lại nhé')
    } finally {
      setSending(false)
    }
  }

  return (
    <Modal
      open={open}
      onCancel={onClose}
      onOk={handleOk}
      okText={
        <span className="inline-flex items-center gap-1.5">
          <Send className="h-4 w-4" aria-hidden="true" />
          {capsule ? 'Lưu thư' : 'Khoá thư lại'}
        </span>
      }
      cancelText="Huỷ"
      okButtonProps={{ loading: sending, size: 'large' }}
      cancelButtonProps={{ size: 'large', disabled: sending }}
      title={capsule ? 'Sửa thư hẹn giờ' : 'Viết thư hẹn giờ'}
      width={640}
      destroyOnHidden
      maskClosable={!sending}
    >
      <p className="mb-4 text-sm text-neutral-600">
        Thư sẽ được khoá lại. Người kia chỉ đọc được từ ngày bạn chọn, kể cả khi mở công cụ của trình duyệt.
      </p>
      <Form key={capsule?._id ?? 'new'} form={form} layout="vertical" initialValues={initialValues} requiredMark={false}>
        <Form.Item
          name="title"
          label="Tiêu đề"
          rules={[
            { required: true, whitespace: true, message: 'Đặt cho lá thư một cái tên nhé' },
            { max: TITLE_MAX, message: `Tối đa ${TITLE_MAX} ký tự` },
          ]}
        >
          <Input size="large" maxLength={TITLE_MAX} showCount placeholder="Gửi em của một năm sau" />
        </Form.Item>
        <Form.Item
          name="content"
          label="Nội dung"
          rules={[
            { required: true, whitespace: true, message: 'Lá thư chưa có chữ nào' },
            { max: CONTENT_MAX, message: `Tối đa ${CONTENT_MAX} ký tự` },
          ]}
        >
          <Input.TextArea
            maxLength={CONTENT_MAX}
            showCount
            autoSize={{ minRows: 6, maxRows: 14 }}
            className="!font-serif !text-[17px] !leading-relaxed"
          />
        </Form.Item>
        <Form.Item
          name="open_at"
          label={`Ngày mở${capsule ? ` (hiện tại ${formatKey(capsule.open_at)})` : ''}`}
          rules={[{ required: true, message: 'Chọn ngày mở thư' }]}
        >
          <QuickDatePicker options={options} />
        </Form.Item>
        <Form.Item name="voice" label="Giọng nói (không bắt buộc)">
          <VoiceField existingUrl={audioUrl(capsule?.FILE_VOICE)} />
        </Form.Item>
      </Form>
      <InlineError message={error} tone="light" />
    </Modal>
  )
}
