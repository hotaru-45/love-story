import { useState } from 'react'
import { Form, Input, Modal } from 'antd'
import InlineError from '../../components/ui/InlineError'

const FIELDS = [
  { name: 'groom', label: 'Chú rể', max: 120 },
  { name: 'bride', label: 'Cô dâu', max: 120 },
  { name: 'groom_family', label: 'Nhà trai', max: 120 },
  { name: 'bride_family', label: 'Nhà gái', max: 120 },
  { name: 'date_text', label: 'Hôn lễ được cử hành vào', max: 300 },
  { name: 'lunar_text', label: 'Âm lịch', max: 300 },
  { name: 'place_text', label: 'Tại', max: 300 },
  { name: 'verse', label: 'Lời thơ', max: 300, area: true },
  { name: 'closing', label: 'Lời kết', max: 300, area: true },
]

// Sửa lời trên thiệp. Dòng để trống sẽ được ẩn khỏi thiệp.
export default function InvitationEditor({ invitation, onSave, onClose }) {
  const [form] = Form.useForm()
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
      const clean = Object.fromEntries(FIELDS.map((f) => [f.name, values[f.name] ?? '']))
      await onSave(clean)
      onClose()
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <Modal open title="Lời trên thiệp" okText="Lưu" cancelText="Thôi" confirmLoading={busy} onOk={submit} onCancel={onClose} destroyOnHidden>
      <p className="mb-4 text-sm text-black/65">Dòng nào để trống sẽ không hiện trên thiệp.</p>
      <Form form={form} layout="vertical" initialValues={invitation} requiredMark={false}>
        {FIELDS.map((f) => (
          <Form.Item key={f.name} name={f.name} label={f.label} rules={[{ max: f.max, message: `Tối đa ${f.max} ký tự` }]}>
            {f.area ? <Input.TextArea maxLength={f.max} autoSize={{ minRows: 2, maxRows: 4 }} /> : <Input maxLength={f.max} />}
          </Form.Item>
        ))}
      </Form>
      <InlineError tone="light" message={error} />
    </Modal>
  )
}
