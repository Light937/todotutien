export type RootElement = 'metal' | 'wood' | 'water' | 'fire' | 'earth' | 'heaven'
export type Grade = 'low' | 'mid' | 'high' | 'urgent'
export type TaskFilter = 'all' | 'active' | 'completed'
export type PenaltyMode = 'gentle' | 'balanced' | 'strict'

export interface Task {
  id: string
  title: string
  note: string
  grade: Grade
  category: string
  dueAt: string
  recurrence: 'none' | 'daily'
  completed: boolean
  createdAt: string
  completedAt: string | null
  rewardedAt: string | null
  penaltyApplied: boolean
  penaltyLoss: number
}

export interface Profile {
  name: string
  root: RootElement
}

export interface DaoState {
  profile: Profile | null
  xp: number
  stones: number
  tasks: Task[]
  inventory: string[]
  equippedTheme: string
  doubleXpUntil: string | null
  penaltyMode: PenaltyMode
  soundEnabled: boolean
  focusSessions: number
  setProfile: (profile: Profile) => void
  addTask: (task: Omit<Task, 'id' | 'createdAt' | 'completed' | 'completedAt' | 'rewardedAt' | 'penaltyApplied' | 'penaltyLoss'>) => void
  updateTask: (id: string, patch: Partial<Omit<Task, 'id' | 'createdAt'>>) => void
  deleteTask: (id: string) => void
  toggleTask: (id: string) => { xp: number; stones: number; rankUp: boolean } | null
  reorderTasks: (activeId: string, overId: string) => void
  buyItem: (id: string, cost: number) => boolean
  equipTheme: (id: string) => void
  useDoubleXp: () => boolean
  useElixir: (taskId: string) => boolean
  applyExpiredPenalties: () => number
  setPenaltyMode: (mode: PenaltyMode) => void
  setSoundEnabled: (enabled: boolean) => void
  addFocusSession: () => void
}
