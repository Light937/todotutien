import { AnimatePresence, motion } from 'framer-motion'
import { CalendarClock, X } from 'lucide-react'
import { useEffect, useState } from 'react'
import { GRADES } from '../data'
import { useDaoStore } from '../store'
import type { Grade, Task } from '../types'

interface Props { open: boolean; onClose: () => void; task?: Task | null }
const toLocalInput = (value: string) => {
  if (!value) return ''
  const date = new Date(value)
  return new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 16)
}

export default function TaskDialog({ open, onClose, task }: Props) {
  const addTask = useDaoStore((state) => state.addTask)
  const updateTask = useDaoStore((state) => state.updateTask)
  const [title, setTitle] = useState('')
  const [note, setNote] = useState('')
  const [grade, setGrade] = useState<Grade>('low')
  const [category, setCategory] = useState('Học tập')
  const [dueAt, setDueAt] = useState('')
  const [recurrence, setRecurrence] = useState<'none' | 'daily'>('none')

  useEffect(() => {
    if (!open) return
    setTitle(task?.title ?? '')
    setNote(task?.note ?? '')
    setGrade(task?.grade ?? 'low')
    setCategory(task?.category ?? 'Học tập')
    setDueAt(toLocalInput(task?.dueAt ?? ''))
    setRecurrence(task?.recurrence ?? 'none')
  }, [open, task])

  const submit = (event: React.FormEvent) => {
    event.preventDefault()
    if (!title.trim()) return
    const payload = { title: title.trim(), note: note.trim(), grade, category, dueAt: dueAt ? new Date(dueAt).toISOString() : '', recurrence }
    if (task) updateTask(task.id, payload)
    else addTask(payload)
    onClose()
  }

  return <AnimatePresence>
    {open && <motion.div className="modal-backdrop" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onMouseDown={(event) => { if (event.target === event.currentTarget) onClose() }}>
      <motion.form className="dialog glass-panel task-dialog" onSubmit={submit} initial={{ opacity: 0, y: 24, scale: 0.97 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 16, scale: 0.98 }}>
        <div className="dialog-heading"><div><p className="eyebrow">THIÊN ĐẠO · NHIỆM VỤ</p><h2>{task ? 'Tu chỉnh nhiệm vụ' : 'Lập nhiệm vụ mới'}</h2></div><button type="button" className="icon-button" onClick={onClose} aria-label="Đóng"><X size={19} /></button></div>
        <label className="field-label" htmlFor="task-title">Tên nhiệm vụ <b>*</b></label>
        <input id="task-title" autoFocus className="text-input" value={title} onChange={(event) => setTitle(event.target.value)} placeholder="Ví dụ: Hoàn thành bài tập Toán..." maxLength={90} required />
        <label className="field-label" htmlFor="task-note">Ghi chú / mục tiêu nhỏ</label>
        <textarea id="task-note" className="text-input textarea" value={note} onChange={(event) => setNote(event.target.value)} placeholder="Ghi lại điều cần nhớ..." rows={2} maxLength={240} />
        <div className="form-row">
          <div><label className="field-label" htmlFor="task-category">Đạo nghiệp</label><select id="task-category" className="text-input" value={category} onChange={(event) => setCategory(event.target.value)}><option>Học tập</option><option>Công việc</option><option>Sức khỏe</option><option>Cá nhân</option><option>Dự án</option></select></div>
          <div><label className="field-label" htmlFor="task-due">Thời hạn {grade === 'urgent' && <b>*</b>}</label><div className="input-with-icon"><CalendarClock size={15} /><input id="task-due" className="text-input" type="datetime-local" value={dueAt} onChange={(event) => setDueAt(event.target.value)} required={grade === 'urgent'} /></div></div>
        </div>
        <span className="field-label">Phẩm cấp nhiệm vụ</span>
        <div className="grade-options">
          {(Object.keys(GRADES) as Grade[]).map((key) => <button type="button" key={key} className={`grade-option grade-${key} ${grade === key ? 'active' : ''}`} onClick={() => setGrade(key)}><span>{GRADES[key].label}</span><small>{GRADES[key].xp} Tu Vi</small></button>)}
        </div>
        <label className="recurrence-row"><input type="checkbox" checked={recurrence === 'daily'} onChange={(event) => setRecurrence(event.target.checked ? 'daily' : 'none')} /><span><b>Tuần hoàn mỗi ngày</b><small>Tự mở lại vào ngày mới sau khi hoàn thành.</small></span></label>
        <div className="dialog-actions"><button type="button" className="secondary-button" onClick={onClose}>Hủy bỏ</button><button type="submit" className="primary-button" disabled={!title.trim() || (grade === 'urgent' && !dueAt)}>{task ? 'Lưu thay đổi' : 'Ghi vào Thiên Đạo'}</button></div>
      </motion.form>
    </motion.div>}
  </AnimatePresence>
}
