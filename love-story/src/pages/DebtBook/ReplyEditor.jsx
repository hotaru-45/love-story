import { useState } from 'react'
import { Form, Input, Modal } from 'antd'
import InlineError from '../../components/ui/InlineError'

// Viết hoặc sửa lời đáp dưới một món nợ. Lời của anh chỉ hiện để đọc, không sửa được ở đây.
export default function ReplyEditor({ item, onSave, onClose }) {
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
      await onSave(item, values.reply)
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
      title={item.reply ? 'Sửa lời viết lại' : 'Viết lại cho anh'}
      okText="Lưu"
      cancelText="Thôi"
      confirmLoading={busy}
      onOk={submit}
      onCancel={onClose}
      destroyOnHidden
    >
      <div className="mb-4 bg-[#f1e8d6] px-4 py-3 text-[#3e3025]">
        <p className="text-xs font-semibold">Anh nợ em: {item.title}</p>
        {item.body && <p className="mt-1 whitespace-pre-line text-sm leading-relaxed">{item.body}</p>}
      </div>
      <Form form={form} layout="vertical" initialValues={{ reply: item.reply }} requiredMark={false}>
        <Form.Item
          name="reply"
          label="Lời của em"
          rules={[
            { required: true, whitespace: true, message: 'Viết vài chữ đã nhé' },
            { max: 1200, message: 'Tối đa 1200 ký tự' },
          ]}
        >
          <Input.TextArea showCount maxLength={1200} autoFocus autoSize={{ minRows: 4, maxRows: 10 }} />
        </Form.Item>
      </Form>
      <InlineError tone="light" message={error} className="mt-4" />
    </Modal>
  )
}
