import { useLayoutEffect, useRef } from 'react'
import { createPortal } from 'react-dom'
import { DEBT_DAY_TEXT } from '../../utils/debtDay'
import InvitationFace from './InvitationFace'

// Bản thiệp đúng tỉ lệ 12×17 cm (khung 600×850), chỉ gắn vào trang trong lúc tải ảnh
// hoặc in. Nằm ngoài màn hình; khi in thì CSS (@media print) chỉ in đúng tấm này.
export default function PrintableInvitation({ invitation, groom, bride, cardRef }) {
  const innerRef = useRef(null)

  // Lời trên thiệp do anh tự viết, có thể dài: co nhỏ cả khối chữ cho vừa khung,
  // thay vì để tràn ra ngoài tấm thiệp in.
  useLayoutEffect(() => {
    const inner = innerRef.current
    if (!inner) return
    inner.style.transform = ''
    const box = inner.parentElement
    const scale = Math.min(1, box.clientHeight / inner.scrollHeight, box.clientWidth / inner.scrollWidth)
    if (scale < 1) inner.style.transform = `scale(${scale})`
  }, [invitation, groom, bride])

  return createPortal(
    <div className="debt-print-root" aria-hidden="true">
      <div ref={cardRef} className="debt-paper debt-print-card">
        <span className="foil-frame" aria-hidden="true" />
        <div className="debt-print-card__body">
          <div ref={innerRef}>
            <InvitationFace invitation={invitation} groom={groom} bride={bride} size="print" />
          </div>
        </div>
        <p className="debt-print-card__foot">Anh nợ em · lập ngày {DEBT_DAY_TEXT}</p>
      </div>
    </div>,
    document.body,
  )
}
