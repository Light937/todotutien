import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { GRADES, REALMS } from './data'
import type { DaoState, Task } from './types'

const rankFor = (xp: number) => REALMS.reduce((rank, realm, index) => xp >= realm.threshold ? index : rank, 0)
const localDateKey = (date: Date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
const todayEnd = () => {
  const date = new Date()
  date.setHours(23, 59, 59, 999)
  return date.toISOString()
}

export const useDaoStore = create<DaoState>()(persist((set, get) => ({
  profile: null,
  xp: 0,
  stones: 120,
  tasks: [],
  inventory: [],
  equippedTheme: 'default',
  doubleXpUntil: null,
  penaltyMode: 'balanced',
  soundEnabled: true,
  focusSessions: 0,
  setProfile: (profile) => set({ profile }),
  addTask: (task) => set((state) => ({ tasks: [{ ...task, id: crypto.randomUUID(), createdAt: new Date().toISOString(), completed: false, completedAt: null, rewardedAt: null, penaltyApplied: false, penaltyLoss: 0 }, ...state.tasks] })),
  updateTask: (id, patch) => set((state) => ({ tasks: state.tasks.map((task) => {
    if (task.id !== id) return task
    const updated = { ...task, ...patch }
    if (patch.dueAt !== undefined && patch.dueAt !== task.dueAt) {
      updated.penaltyApplied = false
      updated.penaltyLoss = 0
    }
    return updated
  }) })),
  deleteTask: (id) => set((state) => ({ tasks: state.tasks.filter((task) => task.id !== id) })),
  toggleTask: (id) => {
    const task = get().tasks.find((item) => item.id === id)
    if (!task) return null
    if (task.completed) {
      set((state) => ({ tasks: state.tasks.map((item) => item.id === id ? { ...item, completed: false, completedAt: null } : item) }))
      return { xp: 0, stones: 0, rankUp: false }
    }
    const now = new Date()
    const alreadyRewarded = task.rewardedAt
      ? task.recurrence === 'daily'
        ? localDateKey(new Date(task.rewardedAt)) === localDateKey(now)
        : true
      : false
    const reward = GRADES[task.grade]
    const doubled = Boolean(get().doubleXpUntil && new Date(get().doubleXpUntil!) > now)
    const earnedXp = alreadyRewarded ? 0 : reward.xp * (doubled ? 2 : 1)
    const earnedStones = alreadyRewarded ? 0 : reward.stones
    const before = rankFor(get().xp)
    const completedAt = now.toISOString()
    set((state) => ({
      xp: state.xp + earnedXp,
      stones: state.stones + earnedStones,
      tasks: state.tasks.map((item) => item.id === id ? { ...item, completed: true, completedAt, rewardedAt: alreadyRewarded ? item.rewardedAt : completedAt } : item),
    }))
    return { xp: earnedXp, stones: earnedStones, rankUp: earnedXp > 0 && rankFor(get().xp) > before }
  },
  reorderTasks: (activeId, overId) => set((state) => {
    const from = state.tasks.findIndex((task) => task.id === activeId)
    const to = state.tasks.findIndex((task) => task.id === overId)
    if (from < 0 || to < 0 || from === to) return state
    const tasks = [...state.tasks]
    const [moved] = tasks.splice(from, 1)
    tasks.splice(to, 0, moved)
    return { tasks }
  }),
  buyItem: (id, cost) => {
    const state = get()
    if (state.stones < cost) return false
    set({ stones: state.stones - cost, inventory: [...state.inventory, id] })
    return true
  },
  equipTheme: (id) => set({ equippedTheme: id }),
  useDoubleXp: () => {
    if (!get().inventory.includes('formation')) return false
    const inventory = [...get().inventory]
    inventory.splice(inventory.indexOf('formation'), 1)
    set({ inventory, doubleXpUntil: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString() })
    return true
  },
  useElixir: (taskId) => {
    const state = get()
    if (!state.inventory.includes('elixir')) return false
    const target = state.tasks.find((task) => task.id === taskId)
    if (!target || target.grade !== 'urgent' || target.completed || !target.dueAt || new Date(target.dueAt).getTime() >= Date.now()) return false
    const inventory = [...state.inventory]
    inventory.splice(inventory.indexOf('elixir'), 1)
    const restoredXp = target.penaltyApplied ? target.penaltyLoss : 0
    set({
      inventory,
      xp: state.xp + restoredXp,
      tasks: state.tasks.filter((task) => task.id !== taskId),
    })
    return true
  },
  applyExpiredPenalties: () => {
    const state = get()
    const now = Date.now()
    const penalty = state.penaltyMode === 'gentle' ? 0 : state.penaltyMode === 'balanced' ? 25 : 60
    let count = 0
    const tasks = state.tasks.map((task) => {
      if (task.grade === 'urgent' && !task.completed && !task.penaltyApplied && task.dueAt && new Date(task.dueAt).getTime() < now) {
        count += 1
        return { ...task, penaltyApplied: true, penaltyLoss: penalty }
      }
      return task
    })
    if (count) set({ tasks, xp: Math.max(0, state.xp - penalty * count) })
    return count
  },
  setPenaltyMode: (penaltyMode) => set({ penaltyMode }),
  setSoundEnabled: (soundEnabled) => set({ soundEnabled }),
  addFocusSession: () => set((state) => ({ focusSessions: state.focusSessions + 1 })),
}), {
  name: 'thien-dao-tien-cung-v1',
  version: 2,
  migrate: (persistedState, version) => {
    const state = persistedState as Partial<DaoState>
    if (version < 2 && Array.isArray(state.tasks)) {
      return {
        ...state,
        tasks: state.tasks.map((task) => ({
          ...task,
          rewardedAt: task.rewardedAt ?? task.completedAt ?? null,
          penaltyLoss: task.penaltyLoss ?? 0,
        })),
      } as DaoState
    }
    return state as DaoState
  },
}))

export const getRealm = (xp: number) => {
  const index = rankFor(xp)
  return { ...REALMS[index], index, next: REALMS[index + 1] ?? null, progress: REALMS[index + 1] ? (xp - REALMS[index].threshold) / (REALMS[index + 1].threshold - REALMS[index].threshold) : 1 }
}

export const formatDue = (iso: string) => {
  if (!iso) return 'Chưa đặt hạn'
  return new Intl.DateTimeFormat('vi-VN', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }).format(new Date(iso))
}

export const isOverdue = (task: Task) => Boolean(task.dueAt && !task.completed && new Date(task.dueAt).getTime() < Date.now())
export const endOfTodayIso = todayEnd
