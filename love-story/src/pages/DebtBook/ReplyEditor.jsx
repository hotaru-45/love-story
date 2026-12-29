import { useState } from 'react'
import { Button, Form, Input, Modal, Popconfirm } from 'antd'
import InlineError from '../../components/ui/InlineError'

// Em viết lại dưới một món nợ. Lời của anh chỉ hiện để đọc, không sửa được ở đây.
export default function ReplyEditor({ item, onSave, onClose }) {
  const [form] = Form.useForm()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  async function save(reply) {
    setBusy(true)
    setError('')
    try {
      await onSave(item, reply)
      onClose()
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  async function submit() {
    let values
    try {
      values = await form.validateFields()
    } catch {
      return
    }
    await save(values.reply)
  }

  return (
    <Modal
      open
      title={item.reply ? 'Sửa lời em' : 'Viết lại cho anh'}
      onCancel={onClose}
      destroyOnHidden
      footer={
        <div className="flex flex-wrap items-center justify-end gap-2">
          {item.reply && (
            <Popconfirm
              title="Gỡ lời này khỏi tờ giấy nợ?"
              description="Chữ em đã viết sẽ bị xoá, không lấy lại được."
              okText="Gỡ"
              cancelText="Giữ lại"
              okButtonProps={{ danger: true }}
              onConfirm={() => save('')}
            >
              <Button danger type="text" disabled={busy} className="mr-auto">
                Gỡ lời này
              </Button>
            </Popconfirm>
          )}
          <Button onClick={onClose}>Thôi</Button>
          <Button type="primary" loading={busy} onClick={submit}>
            Lưu
          </Button>
        </div>
      }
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
