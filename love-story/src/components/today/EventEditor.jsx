import { useState } from 'react'
import { DatePicker, Form, Input, Modal, Segmented, Switch } from 'antd'
import dayjs from 'dayjs'
import InlineError from '../ui/InlineError'
import { EVENT_KINDS } from '../../data/eventKindMeta'

const TITLE_MAX = 80
const REMIND_OPTIONS = [
  { value: 0, label: 'Không' },
  { value: 1, label: '1 ngày' },
  { value: 3, label: '3 ngày' },
  { value: 7, label: '7 ngày' },
]

function KindPicker({ value, onChange }) {
  return (
    <div role="radiogroup" aria-label="Loại sự kiện" className="flex flex-wrap gap-2">
      {EVENT_KINDS.map(({ key, label, Icon }) => {
        const checked = value === key
        return (
          <button
            key={key}
            type="button"
            role="radio"
            aria-checked={checked}
            onClick={() => onChange(key)}
            className={`inline-flex min-h-11 items-center gap-1.5 rounded-full border px-4 text-sm transition-colors ${
              checked ? 'border-rose-500 bg-rose-50 font-semibold text-rose-700' : 'border-black/10 text-ink hover:border-rose-300'
            }`}
          >
            <Icon className="h-4 w-4" aria-hidden="true" />
            {label}
          </button>
        )
      })}
    </div>
  )
}

// Modal thêm / sửa sự kiện đếm ngược. `event` có giá trị → đang sửa.
export default function EventEditor({ event, onClose, onSubmit }) {
  const [form] = Form.useForm()
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState(null)
  const initialValues = event
    ? {
        title: event.title,
        date: dayjs(event.base_date || event.date),
        kind: event.kind,
        repeat_yearly: event.repeat_yearly,
        remind_days_before: event.remind_days_before,
      }
    : { title: '', date: null, kind: 'date', repeat_yearly: false, remind_days_before: 1 }

  async function handleOk() {
    let values
    try {
      values = await form.validateFields()
    } catch {
      return
    }
    setSaving(true)
    setError(null)
    try {
      await onSubmit({ ...values, title: values.title.trim(), date: values.date.format('YYYY-MM-DD') })
      onClose()
    } catch (err) {
      setError(err.message || 'Chưa lưu được sự kiện, thử lại nhé')
    } finally {
      setSaving(false)
    }
  }

  return (
    <Modal
      open
      onCancel={onClose}
      onOk={handleOk}
      okText={event ? 'Lưu' : 'Thêm sự kiện'}
      cancelText="Huỷ"
      okButtonProps={{ loading: saving, size: 'large' }}
      cancelButtonProps={{ size: 'large', disabled: saving }}
      title={event ? 'Sửa sự kiện' : 'Thêm sự kiện sắp tới'}
      destroyOnHidden
      maskClosable={!saving}
    >
      <Form form={form} layout="vertical" initialValues={initialValues} requiredMark={false} className="pt-2">
        <Form.Item
          name="title"
          label="Tên sự kiện"
          rules={[
            { required: true, whitespace: true, message: 'Đặt tên cho sự kiện nhé' },
            { max: TITLE_MAX, message: `Tối đa ${TITLE_MAX} ký tự` },
          ]}
        >
          <Input size="large" maxLength={TITLE_MAX} showCount placeholder="Đi Đà Lạt" />
        </Form.Item>
        <Form.Item name="date" label="Ngày" rules={[{ required: true, message: 'Chọn ngày diễn ra' }]}>
          <DatePicker size="large" format="DD/MM/YYYY" className="w-full sm:w-64" />
        </Form.Item>
        <Form.Item name="kind" label="Loại">
          <KindPicker />
        </Form.Item>
        <Form.Item name="repeat_yearly" label="Lặp lại hằng năm" valuePropName="checked">
          <Switch />
        </Form.Item>
        <Form.Item name="remind_days_before" label="Nhắc qua mail trước">
          <Segmented options={REMIND_OPTIONS} size="large" />
        </Form.Item>
      </Form>
      <InlineError message={error} tone="light" />
    </Modal>
  )
}
