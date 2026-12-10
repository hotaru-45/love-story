import { useState } from 'react'
import { Form, Input, Modal } from 'antd'
import InlineError from '../../components/ui/InlineError'
import { DEBT_ICON_LIST } from './debtIcons'
import { SIDE_LABEL } from './paper'

// Viết / sửa một món nợ. Lỗi server hiện trong khung, giữ nguyên chữ đã nhập.
export default function DebtEditor({ item, side, onSave, onClose }) {
  const [form] = Form.useForm()
  const [icon, setIcon] = useState(item?.icon || 'other')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  async function submit() {
    let values
    try {
      values = await form.validateFields()
    } catch {
      return
    }
    setBusy(true)
    setError('')
    try {
      await onSave({ ...values, icon })
      onClose()
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <Modal
      open
      title={item ? 'Sửa món nợ' : 'Viết thêm một món nợ'}
      okText={item ? 'Lưu' : 'Ghi vào sổ'}
      cancelText="Thôi"
      confirmLoading={busy}
      onOk={submit}
      onCancel={onClose}
      destroyOnHidden
    >
      <Form form={form} layout="vertical" initialValues={{ title: item?.title || '', body: item?.body || '' }} requiredMark={false}>
        <Form.Item
          name="title"
          label={`${SIDE_LABEL[side] || 'Nợ'}…`}
          extra="Ví dụ: một đám cưới, một chiếc nhẫn"
          rules={[
            { required: true, whitespace: true, message: 'Viết món nợ là gì' },
            { max: 80, message: 'Tối đa 80 ký tự' },
          ]}
        >
          <Input showCount maxLength={80} autoFocus />
        </Form.Item>
        <Form.Item name="body" label="Vài dòng kể" rules={[{ max: 1200, message: 'Tối đa 1200 ký tự' }]}>
          <Input.TextArea showCount maxLength={1200} autoSize={{ minRows: 4, maxRows: 10 }} />
        </Form.Item>
        <fieldset>
          <legend className="mb-2 text-sm text-black/80">Biểu tượng</legend>
          <div role="radiogroup" aria-label="Biểu tượng" className="grid grid-cols-4 gap-2 sm:grid-cols-6">
            {DEBT_ICON_LIST.map(({ key, Icon, label }) => {
              const checked = key === icon
              return (
                <button
                  key={key}
                  type="button"
                  role="radio"
                  aria-checked={checked}
                  onClick={() => setIcon(key)}
                  className={`flex min-h-16 flex-col items-center justify-center gap-1 rounded-xl border text-[11px] transition-colors ${
                    checked ? 'border-[#7d2b22] bg-[#7d2b22]/10 text-[#7d2b22]' : 'border-black/10 text-black/70 hover:border-black/30'
                  }`}
                >
                  <Icon className="h-5 w-5" strokeWidth={1.5} aria-hidden="true" />
                  {label}
                </button>
              )
            })}
          </div>
        </fieldset>
      </Form>
      <InlineError tone="light" message={error} className="mt-4" />
    </Modal>
  )
}
