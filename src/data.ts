import type { Grade, RootElement } from './types'

export const ROOTS: { id: RootElement; name: string; subtitle: string; color: string; glow: string; symbol: string }[] = [
  { id: 'metal', name: 'Kim Linh Căn', subtitle: 'Sắc bén · Kiên định', color: '#c6d0df', glow: '198, 210, 231', symbol: '✧' },
  { id: 'wood', name: 'Mộc Linh Căn', subtitle: 'Sinh trưởng · Bền bỉ', color: '#69b58b', glow: '105, 181, 139', symbol: '❋' },
  { id: 'water', name: 'Thủy Linh Căn', subtitle: 'Tĩnh lặng · Uyển chuyển', color: '#68bce8', glow: '104, 188, 232', symbol: '〰' },
  { id: 'fire', name: 'Hỏa Linh Căn', subtitle: 'Nhiệt huyết · Bứt phá', color: '#ef765f', glow: '239, 118, 95', symbol: '✹' },
  { id: 'earth', name: 'Thổ Linh Căn', subtitle: 'Vững chãi · Tích lũy', color: '#d6a45e', glow: '214, 164, 94', symbol: '⬡' },
  { id: 'heaven', name: 'Thiên Linh Căn', subtitle: 'Biến dị · Vạn pháp quy tông', color: '#b39af7', glow: '179, 154, 247', symbol: '☼' },
]

export const REALMS = [
  { name: 'Phàm Nhân', threshold: 0, description: 'Phàm tâm sơ khai' },
  { name: 'Luyện Khí Kỳ', threshold: 500, description: 'Dẫn khí nhập thể' },
  { name: 'Trúc Cơ Kỳ', threshold: 1500, description: 'Đạo cơ sơ thành' },
  { name: 'Kim Đan Kỳ', threshold: 3000, description: 'Kim đan ngưng tụ' },
  { name: 'Nguyên Anh Kỳ', threshold: 5000, description: 'Nguyên anh xuất khiếu' },
  { name: 'Hóa Thần Kỳ', threshold: 8000, description: 'Thần thức đại thành' },
  { name: 'Đại Thừa Kỳ', threshold: 12000, description: 'Đại đạo viên mãn' },
  { name: 'Độ Kiếp Phi Thăng', threshold: 17000, description: 'Một bước thành tiên' },
]

export const GRADES: Record<Grade, { label: string; sub: string; xp: number; stones: number }> = {
  low: { label: 'Hạ phẩm', sub: 'Thường nhật', xp: 40, stones: 8 },
  mid: { label: 'Trung phẩm', sub: 'Quan trọng', xp: 100, stones: 20 },
  high: { label: 'Thượng phẩm', sub: 'Đại sự cốt lõi', xp: 200, stones: 45 },
  urgent: { label: 'Sinh tử kiếp', sub: 'Deadline cấp bách', xp: 350, stones: 80 },
}

export const SHOP_ITEMS = [
  { id: 'formation', name: 'Tụ Linh Trận', kind: 'consumable', cost: 180, description: 'Nhân đôi Tu Vi từ nhiệm vụ trong 24 giờ.', icon: '✧' },
  { id: 'elixir', name: 'Thanh Tâm Đan', kind: 'consumable', cost: 120, description: 'Xóa một nhiệm vụ Sinh Tử Kiếp quá hạn, hoàn lại Tu Vi đã mất.', icon: '◈' },
  { id: 'theme-jade', name: 'Ngọc Bích Tiên Y', kind: 'theme', cost: 300, description: 'Mở khóa sắc xanh ngọc cổ điển.', icon: '❋' },
  { id: 'theme-crimson', name: 'Xích Viêm Đạo Bào', kind: 'theme', cost: 300, description: 'Mở khóa sắc đỏ hỏa diễm.', icon: '✹' },
]

export const gradeLabel = (grade: Grade) => GRADES[grade].label
