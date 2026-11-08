import { motion } from 'framer-motion'
import { ArrowUpRight, Sparkles } from 'lucide-react'
import { useState } from 'react'
import { ROOTS } from '../data'
import { useDaoStore } from '../store'
import type { RootElement } from '../types'

export default function SetupScreen() {
  const [name, setName] = useState('Đạo hữu')
  const [root, setRoot] = useState<RootElement>('heaven')
  const setProfile = useDaoStore((state) => state.setProfile)
  const selected = ROOTS.find((item) => item.id === root)!

  return (
    <main className="setup-screen" style={{ '--root-color': selected.color, '--root-glow': selected.glow } as React.CSSProperties}>
      <div className="setup-stars" />
      <motion.div className="setup-card glass-panel" initial={{ opacity: 0, y: 28 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7 }}>
        <div className="seal-mark"><span>天</span><i /></div>
        <p className="eyebrow">HEAVENLY DAO · KARMA ENGINE</p>
        <h1>Thiên Đạo <em>Tiên Cung</em></h1>
        <p className="setup-intro">Vạn sự khởi đầu nan. Chọn linh căn, lập đạo tâm, bắt đầu hành trình chinh phục thiên mệnh.</p>
        <div className="setup-divider"><span /><Sparkles size={13} /><span /></div>
        <label className="field-label" htmlFor="dao-name">Đạo hiệu của ngươi</label>
        <input id="dao-name" className="text-input name-input" value={name} maxLength={24} onChange={(event) => setName(event.target.value)} placeholder="Nhập đạo hiệu..." />
        <div className="root-heading"><div><span className="field-label">Chọn linh căn</span><small>Mỗi linh căn mang một dòng linh lực riêng</small></div><span className="root-count">06 · ELEMENTS</span></div>
        <div className="root-grid">
          {ROOTS.map((item, index) => (
            <motion.button key={item.id} type="button" className={`root-choice ${root === item.id ? 'selected' : ''}`} onClick={() => setRoot(item.id)} whileHover={{ y: -3 }} whileTap={{ scale: 0.97 }} style={{ '--choice-color': item.color, '--choice-glow': item.glow } as React.CSSProperties}>
              <span className="root-symbol">{item.symbol}</span><span className="root-name">{item.name}</span><span className="root-subtitle">{item.subtitle}</span>
              {root === item.id && <span className="choice-check">✦</span>}
              <span className="choice-index">0{index + 1}</span>
            </motion.button>
          ))}
        </div>
        <motion.button className="primary-button setup-submit" whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }} onClick={() => setProfile({ name: name.trim() || 'Đạo hữu', root })}>
          Khai mở tiên đồ <ArrowUpRight size={17} />
        </motion.button>
        <p className="setup-footnote">Dữ liệu tu luyện được lưu riêng trên thiết bị này.</p>
      </motion.div>
      <div className="setup-corner setup-corner-left">乾</div><div className="setup-corner setup-corner-right">坤</div>
    </main>
  )
}
