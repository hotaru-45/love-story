import { useState } from 'react'
import { Form, Input, Modal } from 'antd'
import InlineError from '../../components/ui/InlineError'

// Đổi câu hỏi bí mật. Người đã mở trang vẫn giữ quyền xem; đáp án cũ hết hiệu lực.
export default function SecretSettings({ question, onSave, onClose }) {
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
      await onSave(values)
      onClose()
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <Modal open title="Câu hỏi bí mật" okText="Lưu" cancelText="Thôi" confirmLoading={busy} onOk={submit} onCancel={onClose} destroyOnHidden>
      <Form form={form} layout="vertical" initialValues={{ question, answer: '' }} requiredMark={false}>
        <Form.Item
          name="question"
          label="Câu hỏi"
          rules={[
            { required: true, whitespace: true, message: 'Cần một câu hỏi' },
            { max: 160, message: 'Tối đa 160 ký tự' },
          ]}
        >
          <Input maxLength={160} />
        </Form.Item>
        <Form.Item
          name="answer"
          label="Đáp án mới"
          extra="Không phân biệt hoa thường, dấu, khoảng trắng hay dấu /."
          rules={[{ required: true, whitespace: true, message: 'Cần đáp án' }]}
        >
          <Input.Password autoComplete="new-password" />
        </Form.Item>
      </Form>
      <InlineError tone="light" message={error} />
    </Modal>
  )
}
