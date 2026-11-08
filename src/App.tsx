import { AnimatePresence, motion } from 'framer-motion'
import {
  ArrowUpRight, Bell, CalendarDays, Check, CheckCheck, ChevronRight,
  CircleHelp, Compass, Gem, LayoutDashboard, ListTodo, LockKeyhole,
  MoreHorizontal, Pencil, Plus, Settings2, ShieldAlert, ShoppingBag, Sparkles,
  Trash2, Volume2, VolumeX, Wind, Zap,
} from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import FocusOverlay from './components/FocusOverlay'
import SetupScreen from './components/SetupScreen'
import TaskDialog from './components/TaskDialog'
import { GRADES, ROOTS, SHOP_ITEMS } from './data'
import { formatDue, getRealm, isOverdue, useDaoStore } from './store'
import type { Task, TaskFilter } from './types'

type Page = 'overview' | 'quests' | 'realm' | 'shop' | 'settings'

const playReward = () => {
  const AudioCtor = window.AudioContext || (window as typeof window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
  if (!AudioCtor) return
  const context = new AudioCtor()
  ;[523.25, 659.25, 783.99].forEach((frequency, index) => {
    const oscillator = context.createOscillator()
    const gain = context.createGain()
    oscillator.type = 'sine'; oscillator.frequency.value = frequency
    gain.gain.setValueAtTime(0.0001, context.currentTime + index * 0.12)
    gain.gain.exponentialRampToValueAtTime(0.075, context.currentTime + index * 0.12 + 0.025)
    gain.gain.exponentialRampToValueAtTime(0.0001, context.currentTime + index * 0.12 + 0.48)
    oscillator.connect(gain); gain.connect(context.destination)
    oscillator.start(context.currentTime + index * 0.12); oscillator.stop(context.currentTime + index * 0.12 + 0.5)
  })
  window.setTimeout(() => void context.close(), 1000)
}

const localDateKey = (value: string | Date) => {
  const date = value instanceof Date ? value : new Date(value)
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
}
const todayKey = () => localDateKey(new Date())
const greeting = () => { const hour = new Date().getHours(); return hour < 11 ? 'Buổi sáng an lành' : hour < 18 ? 'Buổi chiều tinh tiến' : 'Buổi tối tĩnh tu' }

function Sidebar({ page, onChange, profile, xp, stones, onFocus }: { page: Page; onChange: (page: Page) => void; profile: { name: string; root: string }; xp: number; stones: number; onFocus: () => void }) {
  const root = ROOTS.find((item) => item.id === profile.root)!
  const realm = getRealm(xp)
  const items: { id: Page; label: string; icon: typeof LayoutDashboard }[] = [
    { id: 'overview', label: 'Đạo Cung', icon: LayoutDashboard },
    { id: 'quests', label: 'Nhiệm Vụ Các', icon: ListTodo },
    { id: 'realm', label: 'Cảnh Giới', icon: Compass },
    { id: 'shop', label: 'Tàng Bảo Các', icon: ShoppingBag },
  ]
  return <aside className="sidebar">
    <div className="brand-lockup"><div className="brand-seal">天</div><div><strong>THIÊN ĐẠO</strong><span>TIÊN CUNG <i>✦</i></span></div></div>
    <div className="sidebar-caption">TU TIÊN LỘ TRÌNH</div>
    <nav className="side-nav">{items.map(({ id, label, icon: Icon }) => <button key={id} className={`nav-item ${page === id ? 'active' : ''}`} onClick={() => onChange(id)}><Icon size={18} strokeWidth={1.7} /><span>{label}</span>{page === id && <motion.i layoutId="nav-indicator" />}</button>)}</nav>
    <div className="sidebar-divider" />
    <button className="focus-nav-card" onClick={onFocus}><div className="focus-nav-icon"><Wind size={17} /></div><div><b>Bế Quan Tu Luyện</b><small>25 phút · Tập trung</small></div><ChevronRight size={15} /></button>
    <div className="sidebar-bottom">
      <div className="sidebar-realm"><div className="realm-mini-icon">✧</div><div><small>CẢNH GIỚI HIỆN TẠI</small><b>{realm.name}</b><div className="mini-progress"><i style={{ width: `${realm.progress * 100}%` }} /></div></div></div>
      <div className="sidebar-currency"><span><Gem size={14} /> {stones.toLocaleString('vi-VN')}</span><span><Zap size={14} /> {xp.toLocaleString('vi-VN')}</span></div>
      <button className={`profile-strip ${page === 'settings' ? 'active' : ''}`} onClick={() => onChange('settings')}><div className="avatar-orb" style={{ '--avatar-color': root.color } as React.CSSProperties}>{root.symbol}</div><div className="profile-copy"><b>{profile.name}</b><small>{root.name}</small></div><MoreHorizontal size={17} /></button>
    </div>
  </aside>
}

function UrgentClock({ dueAt }: { dueAt: string }) {
  const [now, setNow] = useState(Date.now())
  useEffect(() => { const timer = window.setInterval(() => setNow(Date.now()), 1000); return () => window.clearInterval(timer) }, [])
  const remaining = new Date(dueAt).getTime() - now
  if (!dueAt || Number.isNaN(remaining)) return <span className="countdown expired"><ShieldAlert size={12} /> Chưa đặt hạn</span>
  if (remaining <= 0) return <span className="countdown expired"><ShieldAlert size={12} /> Đã quá hạn</span>
  const hours = Math.floor(remaining / 3600000)
  const minutes = Math.floor((remaining % 3600000) / 60000)
  const seconds = Math.floor((remaining % 60000) / 1000)
  const days = Math.floor(hours / 24)
  return <span className="countdown"><Bell size={12} /> Còn {days ? `${days} ngày ` : ''}{hours % 24}g {minutes}p {seconds}s</span>
}

function TaskCard({ task, onToggle, onEdit, onDelete, onDragStart, onDrop }: {
  task: Task; onToggle: (task: Task) => void; onEdit: (task: Task) => void; onDelete: (task: Task) => void
  onDragStart: (id: string) => void; onDrop: (id: string) => void
}) {
  const [menuOpen, setMenuOpen] = useState(false)
  const overdue = isOverdue(task)
  const meta = GRADES[task.grade]
  return <motion.article layout initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, x: -16 }} transition={{ duration: 0.22 }} className={`task-card ${task.completed ? 'completed' : ''} ${task.grade === 'urgent' ? 'task-urgent' : ''}`} draggable onDragStart={() => onDragStart(task.id)} onDragOver={(event) => event.preventDefault()} onDrop={() => onDrop(task.id)}>
    <button className={`task-check ${task.completed ? 'checked' : ''}`} onClick={() => onToggle(task)} aria-label={task.completed ? 'Đánh dấu chưa hoàn thành' : 'Hoàn thành nhiệm vụ'}>{task.completed && <Check size={14} />}</button>
    <div className="task-main"><div className="task-title-line"><h3>{task.title}</h3><span className={`grade-tag grade-${task.grade}`}>{meta.label}</span></div>{task.note && <p className="task-note">{task.note}</p>}<div className="task-meta"><span className="category-chip">{task.category}</span>{task.dueAt && <span className={`due-chip ${overdue ? 'overdue' : ''}`}><CalendarDays size={12} /> {formatDue(task.dueAt)}</span>}{task.recurrence === 'daily' && <span className="daily-chip">↻ Hằng ngày</span>}{task.grade === 'urgent' && !task.completed && <UrgentClock dueAt={task.dueAt} />}</div></div>
    <div className="task-reward"><b>+{meta.xp}</b><small>Tu Vi</small></div>
    <div className="task-menu-wrap"><button className="task-menu" onClick={() => setMenuOpen((value) => !value)} aria-label="Tùy chọn nhiệm vụ"><MoreHorizontal size={18} /></button>{menuOpen && <><button className="menu-dismiss" onClick={() => setMenuOpen(false)} aria-label="Đóng menu" /><div className="task-menu-pop"><button onClick={() => { onEdit(task); setMenuOpen(false) }}><Pencil size={14} /> Chỉnh sửa</button><button className="danger-action" onClick={() => { onDelete(task); setMenuOpen(false) }}><Trash2 size={14} /> Xóa nhiệm vụ</button></div></>}</div>
  </motion.article>
}

function TaskList({ tasks, onToggle, onEdit, onDelete }: { tasks: Task[]; onToggle: (task: Task) => void; onEdit: (task: Task) => void; onDelete: (task: Task) => void }) {
  const reorderTasks = useDaoStore((state) => state.reorderTasks)
  const dragged = useRef<string | null>(null)
  if (!tasks.length) return <div className="empty-state"><div className="empty-seal">☯</div><h3>Tiên đồ đang chờ khai mở</h3><p>Chưa có nhiệm vụ nào trong mục này. Hãy lập nhiệm vụ đầu tiên để bắt đầu tích lũy tu vi.</p></div>
  return <div className="task-list">{tasks.map((task) => <TaskCard key={task.id} task={task} onToggle={onToggle} onEdit={onEdit} onDelete={onDelete} onDragStart={(id) => { dragged.current = id }} onDrop={(id) => { if (dragged.current) reorderTasks(dragged.current, id); dragged.current = null }} />)}</div>
}

function RewardModal({ onClose, realmName }: { onClose: () => void; realmName: string }) {
  return <AnimatePresence><motion.div className="modal-backdrop breakthrough-backdrop" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}><motion.div className="breakthrough-card glass-panel" initial={{ opacity: 0, scale: 0.78, y: 30 }} animate={{ opacity: 1, scale: 1, y: 0 }} transition={{ type: 'spring', damping: 17 }}><div className="lightning-mark">⚡</div><div className="eyebrow">天 道 認 可 · THIÊN ĐẠO CHỨNG GIÁM</div><h2>Đột Phá Thành Công</h2><p>Linh lực viên mãn, bình cảnh đã phá. Đạo hữu chính thức bước vào cảnh giới mới.</p><div className="new-realm-seal"><span>境</span><b>{realmName}</b></div><div className="breakthrough-stars">✦　✧　✦</div><button className="primary-button" onClick={onClose}>Tiếp tục tu hành <ArrowUpRight size={16} /></button></motion.div></motion.div></AnimatePresence>
}

export default function App() {
  const profile = useDaoStore((state) => state.profile)
  const xp = useDaoStore((state) => state.xp)
  const stones = useDaoStore((state) => state.stones)
  const tasks = useDaoStore((state) => state.tasks)
  const inventory = useDaoStore((state) => state.inventory)
  const equippedTheme = useDaoStore((state) => state.equippedTheme)
  const doubleXpUntil = useDaoStore((state) => state.doubleXpUntil)
  const penaltyMode = useDaoStore((state) => state.penaltyMode)
  const soundEnabled = useDaoStore((state) => state.soundEnabled)
  const toggleTask = useDaoStore((state) => state.toggleTask)
  const deleteTask = useDaoStore((state) => state.deleteTask)
  const setPenaltyMode = useDaoStore((state) => state.setPenaltyMode)
  const setSoundEnabled = useDaoStore((state) => state.setSoundEnabled)
  const applyExpiredPenalties = useDaoStore((state) => state.applyExpiredPenalties)
  const updateTask = useDaoStore((state) => state.updateTask)
  const useDoubleXp = useDaoStore((state) => state.useDoubleXp)
  const useElixir = useDaoStore((state) => state.useElixir)
  const buyItem = useDaoStore((state) => state.buyItem)
  const equipTheme = useDaoStore((state) => state.equipTheme)
  const [page, setPage] = useState<Page>('overview')
  const [filter, setFilter] = useState<TaskFilter>('all')
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editingTask, setEditingTask] = useState<Task | null>(null)
  const [focusOpen, setFocusOpen] = useState(false)
  const [breakthrough, setBreakthrough] = useState(false)
  const [toast, setToast] = useState('')
  const [toastKey, setToastKey] = useState(0)
  const [impairment, setImpairment] = useState(false)
  const previousDate = useRef(todayKey())
  const realm = getRealm(xp)
  const root = ROOTS.find((item) => item.id === profile?.root) ?? ROOTS[5]
  const todayTasks = tasks.filter((task) => localDateKey(task.createdAt) === todayKey() || task.recurrence === 'daily' || Boolean(task.dueAt && localDateKey(task.dueAt) === todayKey()))
  const completedToday = todayTasks.filter((task) => task.completed && task.completedAt && localDateKey(task.completedAt) === todayKey()).length
  const activeCount = tasks.filter((task) => !task.completed).length
  const overdueCount = tasks.filter((task) => isOverdue(task)).length
  const visibleTasks = useMemo(() => tasks.filter((task) => filter === 'all' || (filter === 'active' ? !task.completed : task.completed)), [tasks, filter])
  const todaysProgress = todayTasks.length ? Math.min(100, Math.round(completedToday / todayTasks.length * 100)) : 0
  const doubleXpActive = Boolean(doubleXpUntil && new Date(doubleXpUntil) > new Date())

  useEffect(() => {
    const resetDaily = () => {
      const current = todayKey()
      const dateChanged = current !== previousDate.current
      useDaoStore.getState().tasks.filter((task) => task.recurrence === 'daily').forEach((task) => {
        const completedOnPreviousDay = task.completed && (!task.completedAt || localDateKey(task.completedAt) !== current)
        const dueOnPreviousDay = Boolean(task.dueAt && localDateKey(task.dueAt) !== current)
        if (dateChanged || completedOnPreviousDay || dueOnPreviousDay) {
          const dueAt = task.dueAt ? (() => {
            const due = new Date(task.dueAt)
            const today = new Date()
            due.setFullYear(today.getFullYear(), today.getMonth(), today.getDate())
            return due.toISOString()
          })() : ''
          updateTask(task.id, { completed: false, completedAt: null, dueAt, penaltyApplied: false, penaltyLoss: 0 })
        }
      })
      previousDate.current = current
    }
    const interval = window.setInterval(resetDaily, 30000)
    resetDaily()
    return () => window.clearInterval(interval)
  }, [updateTask])

  useEffect(() => {
    const check = () => {
      const count = applyExpiredPenalties()
      if (count) {
        setImpairment(true)
        setToast(`Tẩu Hỏa Nhập Ma · ${count} nhiệm vụ quá hạn`)
        window.setTimeout(() => setImpairment(false), 7000)
      }
    }
    check()
    const timer = window.setInterval(check, 30000)
    return () => window.clearInterval(timer)
  }, [applyExpiredPenalties])

  useEffect(() => {
    if (!toast) return
    const timer = window.setTimeout(() => setToast(''), 3000)
    return () => window.clearTimeout(timer)
  }, [toast, toastKey])

  const notify = (message: string) => { setToast(message); setToastKey((value) => value + 1) }
  const openCreate = () => { setEditingTask(null); setDialogOpen(true) }
  const openEdit = (task: Task) => { setEditingTask(task); setDialogOpen(true) }
  const handleToggle = (task: Task) => {
    const result = toggleTask(task.id)
    if (!result) return
    if (result.xp <= 0) {
      if (!task.completed) notify('Nhiệm vụ này đã nhận thưởng trước đó. Tiến độ đã được cập nhật.')
      return
    }
    if (soundEnabled) playReward()
    notify(`+${result.xp} Tu Vi  ·  +${result.stones} Linh Thạch`)
    if (result.rankUp) setBreakthrough(true)
  }
  const handleDelete = (task: Task) => { if (window.confirm(`Xóa nhiệm vụ “${task.title}”?`)) { deleteTask(task.id); notify('Nhiệm vụ đã được xóa khỏi tiên đồ.') } }
  const handleBuy = (item: typeof SHOP_ITEMS[number]) => {
    if (inventory.includes(item.id) && item.kind === 'theme') { equipTheme(item.id); notify(`Đã thay đạo bào: ${item.name}`); return }
    if (stones < item.cost) { notify('Linh Thạch chưa đủ. Hãy hoàn thành thêm nhiệm vụ!'); return }
    if (buyItem(item.id, item.cost)) {
      if (item.kind === 'theme') equipTheme(item.id)
      notify(`Đã thỉnh ${item.name} về tiên phủ.`)
    }
  }
  const handleUseDoubleXp = () => { if (useDoubleXp()) notify('Tụ Linh Trận đã khai mở · x2 Tu Vi trong 24 giờ!') }
  const handleUseElixir = () => {
    const target = tasks.filter((task) => task.grade === 'urgent' && isOverdue(task)).sort((left, right) => new Date(left.dueAt).getTime() - new Date(right.dueAt).getTime())[0]
    if (!target) { notify('Hiện không có Sinh Tử Kiếp quá hạn cần hóa giải.'); return }
    if (useElixir(target.id)) notify(`Thanh Tâm Đan đã xóa nhiệm vụ quá hạn: ${target.title}`)
  }

  if (!profile) return <SetupScreen />
  const themeClass = equippedTheme === 'theme-jade' ? 'theme-jade' : equippedTheme === 'theme-crimson' ? 'theme-crimson' : ''

  return <div className={`app-shell ${themeClass} ${impairment ? 'impaired' : ''}`} data-root={profile.root} style={{ '--root-color': root.color, '--root-glow': root.glow } as React.CSSProperties}>
    <Sidebar page={page} onChange={setPage} profile={profile} xp={xp} stones={stones} onFocus={() => setFocusOpen(true)} />
    <main className="main-area">
      <header className="topbar"><div className="breadcrumb"><span>TIÊN ĐỒ</span><ChevronRight size={13} /><b>{page === 'overview' ? 'ĐẠO CUNG' : page === 'quests' ? 'NHIỆM VỤ CÁC' : page === 'realm' ? 'CẢNH GIỚI' : page === 'shop' ? 'TÀNG BẢO CÁC' : 'THIẾT LẬP'}</b></div><div className="topbar-right"><div className="date-display"><CalendarDays size={14} /> {new Intl.DateTimeFormat('vi-VN', { weekday: 'long', day: '2-digit', month: 'long' }).format(new Date())}</div><div className="topbar-stones"><Gem size={15} /> {stones.toLocaleString('vi-VN')}</div><button className="top-icon" onClick={() => setPage('settings')} aria-label="Cài đặt"><Settings2 size={17} /></button></div></header>
      <div className="page-content">
        {page === 'overview' && <>
          <section className="welcome-row"><div><p className="eyebrow">{greeting()} · ĐẠO HỮU {profile.name.toLocaleUpperCase('vi-VN')}</p><h1>Con đường tu tiên <em>bắt đầu từ hôm nay.</em></h1><p className="welcome-sub">Tâm có định, đạo tự thành. Mỗi nhiệm vụ hoàn thành là một bước gần hơn đến trường sinh.</p></div><div className="welcome-seal"><div>{root.symbol}</div><span>{root.name}</span></div></section>
          <section className="hero-panel glass-panel"><div className="hero-orbit orbit-one" /><div className="hero-orbit orbit-two" /><div className="hero-copy"><span className="hero-label"><Sparkles size={13} /> HÀNH TRÌNH TU LUYỆN</span><h2>{realm.name}</h2><p>{realm.description} · Tiếp tục tích lũy để phá cảnh giới tiếp theo.</p><div className="hero-xp-line"><span>TIẾN ĐỘ ĐỘT PHÁ</span><b>{xp.toLocaleString('vi-VN')} <small>Tu Vi</small></b></div><div className="xp-track"><motion.i initial={{ width: 0 }} animate={{ width: `${realm.progress * 100}%` }} transition={{ duration: 0.8 }} /></div><div className="xp-foot"><span>{realm.next ? `${Math.max(0, realm.next.threshold - xp).toLocaleString('vi-VN')} Tu Vi nữa để đạt ${realm.next.name}` : 'Đã đạt cảnh giới tối cao'}</span><b>{Math.round(realm.progress * 100)}%</b></div></div><div className="hero-art"><div className="mountain mountain-back" /><div className="mountain mountain-mid" /><div className="mountain mountain-front" /><div className="moon-disc">天</div><div className="hero-art-caption">天 道<br /><small>HEAVENLY DAO</small></div></div><div className="hero-corner">✧</div></section>
          <section className="stats-grid"><div className="stat-card glass-panel"><div className="stat-icon stat-xp"><Zap size={18} /></div><div><span>TỔNG TU VI</span><strong>{xp.toLocaleString('vi-VN')}</strong><small>Điểm công đức tích lũy</small></div><ArrowUpRight className="stat-trend" size={16} /></div><div className="stat-card glass-panel"><div className="stat-icon stat-stone"><Gem size={18} /></div><div><span>LINH THẠCH</span><strong>{stones.toLocaleString('vi-VN')}</strong><small>Dùng tại Tàng Bảo Các</small></div><ArrowUpRight className="stat-trend" size={16} /></div><div className="stat-card glass-panel"><div className="stat-icon stat-quest"><CheckCheck size={18} /></div><div><span>ĐÃ HOÀN THÀNH HÔM NAY</span><strong>{completedToday}<small> / {todayTasks.length}</small></strong><small>{todaysProgress}% đạo nghiệp viên thành</small></div><div className="stat-ring" style={{ '--progress': `${todaysProgress}%` } as React.CSSProperties}><span>{todaysProgress}%</span></div></div></section>
          <section className="dashboard-lower"><div className="section-panel glass-panel"><div className="section-heading"><div><p className="eyebrow">THIÊN ĐẠO NHIỆM VỤ</p><h2>Đạo nghiệp hôm nay</h2></div><button className="text-link" onClick={() => setPage('quests')}>Tất cả nhiệm vụ <ChevronRight size={14} /></button></div><div className="quick-task-list"><TaskList tasks={tasks.filter((task) => !task.completed).slice(0, 4)} onToggle={handleToggle} onEdit={openEdit} onDelete={handleDelete} /></div><button className="add-task-inline" onClick={openCreate}><Plus size={15} /> Khai mở nhiệm vụ mới</button></div><div className="right-rail"><div className="daily-panel glass-panel"><div className="daily-panel-top"><span className="eyebrow">ĐẠO TÂM KIÊN ĐỊNH</span><span className="daily-spark">✦</span></div><h3>Mỗi ngày tiến một bước.</h3><p>Không cần phi thăng trong một đêm. Chỉ cần hôm nay tốt hơn hôm qua.</p><div className="daily-progress-row"><span>Đạo nghiệp hoàn thành</span><b>{completedToday}/{todayTasks.length}</b></div><div className="daily-progress"><i style={{ width: `${todaysProgress}%` }} /></div><div className="daily-foot"><span>✧ Tích tiểu thành đại</span><span>{todaysProgress}%</span></div></div><button className="focus-banner" onClick={() => setFocusOpen(true)}><div className="focus-banner-icon"><Wind size={21} /></div><div><b>Vào trạng thái Bế Quan</b><small>Gác tạp niệm · Tập trung 25 phút</small></div><ArrowUpRight size={17} /></button>{doubleXpActive && <div className="boost-banner"><Zap size={15} /> Tụ Linh Trận đang hoạt động · x2 Tu Vi</div>}</div></section>
        </>}

        {page === 'quests' && <section className="content-page"><div className="page-heading"><div><p className="eyebrow">THIÊN ĐẠO · QUẢN LÝ ĐẠO NGHIỆP</p><h1>Nhiệm Vụ <em>Các</em></h1><p>Theo dõi từng thử thách, tích lũy công đức và hoàn thành đại đạo.</p></div><button className="primary-button" onClick={openCreate}><Plus size={17} /> Lập nhiệm vụ</button></div><div className="quest-overview-strip"><div><span>TỔNG NHIỆM VỤ</span><b>{tasks.length}</b></div><div><span>ĐANG TIẾN HÀNH</span><b>{activeCount}</b></div><div><span>ĐÃ PHI THĂNG</span><b>{tasks.filter((task) => task.completed).length}</b></div><div><span>SINH TỬ KIẾP QUÁ HẠN</span><b className={overdueCount ? 'danger-text' : ''}>{overdueCount}</b></div></div><div className="quest-toolbar"><div className="filter-tabs">{([{ id: 'all', label: 'Tất cả' }, { id: 'active', label: 'Đang bế quan' }, { id: 'completed', label: 'Đã phi thăng' }] as { id: TaskFilter; label: string }[]).map((item) => <button key={item.id} className={filter === item.id ? 'active' : ''} onClick={() => setFilter(item.id)}>{item.label}{item.id === 'active' && <small>{activeCount}</small>}</button>)}</div><span className="drag-hint">⠿ Kéo thả để sắp xếp thứ tự</span></div><TaskList tasks={visibleTasks} onToggle={handleToggle} onEdit={openEdit} onDelete={handleDelete} /></section>}

        {page === 'realm' && <section className="content-page realm-page"><div className="page-heading"><div><p className="eyebrow">TU VI · PHÁ CẢNH · PHI THĂNG</p><h1>Con Đường <em>Cảnh Giới</em></h1><p>Tu hành tích lũy, mỗi lần đột phá là một lần tái sinh.</p></div><div className="realm-current-badge"><Sparkles size={15} /> {realm.name}</div></div><div className="realm-feature glass-panel"><div className="realm-feature-left"><div className="realm-emblem">境</div><span className="eyebrow">CẢNH GIỚI HIỆN TẠI</span><h2>{realm.name}</h2><p>{realm.description}</p><div className="realm-total-xp"><Zap size={17} /> {xp.toLocaleString('vi-VN')} <span>Tu Vi</span></div><div className="realm-feature-track"><i style={{ width: `${realm.progress * 100}%` }} /></div><div className="realm-feature-foot"><span>{realm.next ? `Mục tiêu: ${realm.next.threshold.toLocaleString('vi-VN')} Tu Vi` : 'Đạo pháp vô biên'}</span><b>{Math.round(realm.progress * 100)}%</b></div></div><div className="realm-feature-art"><div className="realm-sun" /><div className="realm-peak peak-a" /><div className="realm-peak peak-b" /><div className="realm-peak peak-c" /><span>修 道</span></div></div><div className="realm-timeline-heading"><div><p className="eyebrow">BÁT ĐẠI CẢNH GIỚI</p><h2>Tiên lộ trường sinh</h2></div><span>{realm.index + 1} / 8 cảnh giới</span></div><div className="realm-timeline">{['Phàm Nhân','Luyện Khí Kỳ','Trúc Cơ Kỳ','Kim Đan Kỳ','Nguyên Anh Kỳ','Hóa Thần Kỳ','Đại Thừa Kỳ','Độ Kiếp Phi Thăng'].map((name, index) => { const unlocked = index <= realm.index; const item = getRealm([0,500,1500,3000,5000,8000,12000,17000][index]); return <div className={`realm-step ${unlocked ? 'unlocked' : ''} ${index === realm.index ? 'current' : ''}`} key={name}><div className="realm-step-dot">{unlocked ? '✦' : <LockKeyhole size={13} />}</div><div className="realm-step-copy"><small>ĐỆ {['NHẤT','NHỊ','TAM','TỨ','NGŨ','LỤC','THẤT','BÁT'][index]} CẢNH</small><b>{name}</b><span>{item.threshold.toLocaleString('vi-VN')} Tu Vi</span></div>{index === realm.index && <span className="current-pill">Hiện tại</span>}{index < realm.index && <Check size={15} className="realm-done-icon" />}</div> })}</div><div className="realm-tip"><Sparkles size={16} /><span>Hoàn thành nhiệm vụ phẩm cấp cao để nhận nhiều Tu Vi hơn. Khi thanh tiến độ đạt 100%, Thiên Đạo sẽ tự động chứng giám đột phá.</span></div></section>}

        {page === 'shop' && <section className="content-page"><div className="page-heading"><div><p className="eyebrow">TIÊN DUYÊN · PHÁP BẢO · ĐẠO BÀO</p><h1>Tàng Bảo <em>Các</em></h1><p>Dùng Linh Thạch đổi lấy pháp bảo trợ lực trên con đường tu luyện.</p></div><div className="shop-wallet"><Gem size={18} /><div><small>TÚI LINH THẠCH</small><b>{stones.toLocaleString('vi-VN')}</b></div></div></div><div className="shop-feature glass-panel"><div className="shop-feature-art">✧<span>靈</span><i>✦</i></div><div><span className="eyebrow">TIÊN PHỦ · KHO BÁU THIÊN ĐỊA</span><h2>Vật phẩm hữu duyên, người có đạo tâm.</h2><p>Pháp bảo chỉ là ngoại lực. Tâm kiên định mới là căn cơ của trường sinh.</p></div><div className="shop-feature-stats"><span>VẬT PHẨM</span><b>04</b><small>đang mở bán</small></div></div><div className="shop-section-title"><div><p className="eyebrow">KHO BÁU HIỆN THẾ</p><h2>Pháp bảo & đạo bào</h2></div><span>04 BẢO VẬT</span></div><div className="shop-grid">{SHOP_ITEMS.map((item, index) => { const owned = inventory.includes(item.id); const equipped = equippedTheme === item.id; return <motion.div className={`shop-item glass-panel shop-item-${index}`} key={item.id} whileHover={{ y: -4 }}><div className="shop-item-art"><span>{item.icon}</span><small>{item.kind === 'theme' ? '道 · Y PHỤC' : '丹 · PHÁP BẢO'}</small></div><div className="shop-item-body"><h3>{item.name}</h3><p>{item.description}</p><div className="shop-item-bottom"><span><Gem size={14} /> {item.cost}</span><button className={equipped ? 'equipped-button' : 'buy-button'} onClick={() => handleBuy(item)}>{equipped ? 'Đang trang bị' : owned && item.kind === 'theme' ? 'Trang bị' : owned ? 'Đã sở hữu' : 'Thỉnh bảo'}</button></div></div></motion.div> })}</div><div className="inventory-panel glass-panel"><div className="section-heading"><div><p className="eyebrow">TÚI CÀN KHÔN</p><h2>Vật phẩm đã sở hữu</h2></div><span>{inventory.length} vật phẩm</span></div>{inventory.length === 0 ? <p className="inventory-empty">Túi Càn Khôn còn trống. Thỉnh một món bảo vật để bắt đầu.</p> : <div className="inventory-actions">{inventory.filter((id) => id === 'formation' || id === 'elixir').map((id, index) => <div className="inventory-item" key={`${id}-${index}`}><span>{id === 'formation' ? '✧' : '◈'}</span><div><b>{id === 'formation' ? 'Tụ Linh Trận' : 'Thanh Tâm Đan'}</b><small>{id === 'formation' ? 'Kích hoạt x2 Tu Vi trong 24 giờ' : 'Xóa một nhiệm vụ quá hạn và hoàn Tu Vi đã mất'}</small></div><button onClick={id === 'formation' ? handleUseDoubleXp : handleUseElixir}>Sử dụng</button></div>)}</div>}</div></section>}

        {page === 'settings' && <section className="content-page settings-page"><div className="page-heading"><div><p className="eyebrow">THIÊN ĐẠO · CÁ NHÂN HÓA</p><h1>Thiết Lập <em>Tiên Phủ</em></h1><p>Điều chỉnh trải nghiệm tu luyện theo đạo tâm của ngươi.</p></div></div><div className="settings-layout"><div className="settings-main"><div className="settings-card glass-panel"><div className="settings-card-heading"><div className="settings-card-icon"><Compass size={18} /></div><div><h2>Thông tin đạo hữu</h2><p>Thân phận và linh căn hiện tại.</p></div></div><div className="identity-row"><div className="identity-orb" style={{ color: root.color }}>{root.symbol}</div><div><b>{profile.name}</b><span>{root.name} · {realm.name}</span></div><span className="identity-tag">ĐẠO HỮU</span></div></div><div className="settings-card glass-panel"><div className="settings-card-heading"><div className="settings-card-icon"><ShieldAlert size={18} /></div><div><h2>Thiên Đạo hình phạt</h2><p>Chọn mức xử lý khi Sinh Tử Kiếp quá hạn.</p></div></div><div className="penalty-options">{([{ id: 'gentle', title: 'Từ bi', detail: 'Chỉ nhắc nhở, không trừ Tu Vi' }, { id: 'balanced', title: 'Cân bằng', detail: 'Trừ 25 Tu Vi cho mỗi nhiệm vụ' }, { id: 'strict', title: 'Nghiêm khắc', detail: 'Trừ 60 Tu Vi cho mỗi nhiệm vụ' }] as const).map((option) => <button key={option.id} className={`penalty-option ${penaltyMode === option.id ? 'selected' : ''}`} onClick={() => setPenaltyMode(option.id)}><span className="radio-dot" /><span><b>{option.title}</b><small>{option.detail}</small></span>{penaltyMode === option.id && <Check size={16} />}</button>)}</div><p className="settings-note"><CircleHelp size={14} /> Hình phạt chỉ áp dụng cho nhiệm vụ Sinh Tử Kiếp chưa hoàn thành sau thời hạn.</p></div><div className="settings-card glass-panel"><div className="settings-card-heading"><div className="settings-card-icon"><Volume2 size={18} /></div><div><h2>Âm thanh linh lực</h2><p>Hiệu ứng chuông khi hoàn thành nhiệm vụ hoặc đột phá.</p></div></div><button className={`switch-row ${soundEnabled ? 'enabled' : ''}`} onClick={() => setSoundEnabled(!soundEnabled)}><span>{soundEnabled ? <Volume2 size={17} /> : <VolumeX size={17} />} Âm thanh tương tác</span><i><b /></i></button></div></div><div className="settings-side"><div className="data-card glass-panel"><span className="eyebrow">DỮ LIỆU TU LUYỆN</span><div className="data-icon"><LockKeyhole size={23} /></div><h3>An toàn trên thiết bị</h3><p>Dữ liệu được tự động lưu trong trình duyệt bằng LocalStorage. Không cần tài khoản hoặc kết nối máy chủ.</p><div className="data-row"><span>Tổng nhiệm vụ</span><b>{tasks.length}</b></div><div className="data-row"><span>Tu Vi tích lũy</span><b>{xp.toLocaleString('vi-VN')}</b></div><div className="data-row"><span>Phiên Bế Quan</span><b>{useDaoStore.getState().focusSessions}</b></div></div><div className="settings-reset"><p>Muốn đổi Linh Căn hoặc bắt đầu lại tiên đồ?</p><button onClick={() => { if (window.confirm('Xóa hồ sơ và toàn bộ dữ liệu tu luyện trên thiết bị này? Hành động này không thể hoàn tác.')) { localStorage.removeItem('thien-dao-tien-cung-v1'); window.location.reload() } }}>Tái lập tiên đồ</button></div></div></div></section>}
      </div>
      <footer className="app-footer"><span>✧ THIÊN ĐẠO VÔ THƯỜNG · TU TÂM TÍCH ĐỨC ✧</span><span>HEAVENLY DAO KARMA ENGINE <i>·</i> V1.0</span></footer>
    </main>
    <TaskDialog open={dialogOpen} onClose={() => setDialogOpen(false)} task={editingTask} />
    <FocusOverlay open={focusOpen} onClose={() => setFocusOpen(false)} />
    {breakthrough && <RewardModal realmName={realm.name} onClose={() => setBreakthrough(false)} />}
    <AnimatePresence>{toast && <motion.div className="toast-message" key={toastKey} initial={{ opacity: 0, y: 18, scale: 0.96 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 12 }}><Sparkles size={16} /> {toast}</motion.div>}</AnimatePresence>
  </div>
}
