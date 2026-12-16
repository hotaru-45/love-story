import { useLayoutEffect } from 'react'
import { createPortal } from 'react-dom'
import { DEBT_DAY_TEXT } from '../../utils/debtDay'
import InvitationFace from './InvitationFace'
import { fitCard } from './exportCard'

// Bản thiệp đúng tỉ lệ 12×17 cm (khung 600×850), gắn vào <body> suốt lúc thiệp đang
// mở, nằm ngoài màn hình. Luôn sẵn trong trang để nút In gọi window.print() ngay
// trong cú bấm; khi in, CSS (@media print) chỉ in đúng tấm này.
export default function PrintableInvitation({ invitation, groom, bride, cardRef }) {
  useLayoutEffect(() => {
    let alive = true
    fitCard(cardRef.current)
    // Đo lại khi font thật tải xong (đo bằng font dự phòng sẽ sai kích thước).
    document.fonts?.ready.then(() => alive && fitCard(cardRef.current))
    return () => {
      alive = false
    }
  }, [invitation, groom, bride, cardRef])

  return createPortal(
    <div className="debt-print-root" aria-hidden="true">
      <div ref={cardRef} className="debt-paper debt-print-card">
        <span className="foil-frame" aria-hidden="true" />
        <div className="debt-print-card__body">
          <div>
            <InvitationFace invitation={invitation} groom={groom} bride={bride} size="print" />
          </div>
        </div>
        <p className="debt-print-card__foot">Anh nợ em · lập ngày {DEBT_DAY_TEXT}</p>
      </div>
    </div>,
    document.body,
  )
}
