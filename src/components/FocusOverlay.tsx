import { AnimatePresence, motion } from 'framer-motion'
import { ArrowLeft, Check, Pause, Play, RotateCcw, Volume2, VolumeX } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { useDaoStore } from '../store'

interface Props { open: boolean; onClose: () => void }
const playBell = () => {
  const AudioCtor = window.AudioContext || (window as typeof window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
  if (!AudioCtor) return
  const context = new AudioCtor()
  const oscillator = context.createOscillator()
  const gain = context.createGain()
  oscillator.type = 'sine'
  oscillator.frequency.setValueAtTime(660, context.currentTime)
  oscillator.frequency.exponentialRampToValueAtTime(440, context.currentTime + 1.1)
  gain.gain.setValueAtTime(0.0001, context.currentTime)
  gain.gain.exponentialRampToValueAtTime(0.12, context.currentTime + 0.04)
  gain.gain.exponentialRampToValueAtTime(0.0001, context.currentTime + 1.2)
  oscillator.connect(gain); gain.connect(context.destination); oscillator.start(); oscillator.stop(context.currentTime + 1.25)
  oscillator.onended = () => void context.close()
}

export default function FocusOverlay({ open, onClose }: Props) {
  const [seconds, setSeconds] = useState(25 * 60)
  const [running, setRunning] = useState(false)
  const [mode, setMode] = useState<'focus' | 'rest'>('focus')
  const [ambient, setAmbient] = useState(false)
  const soundEnabled = useDaoStore((state) => state.soundEnabled)
  const addFocusSession = useDaoStore((state) => state.addFocusSession)
  const total = mode === 'focus' ? 25 * 60 : 5 * 60
  const time = useMemo(() => `${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`, [seconds])

  useEffect(() => {
    if (!open || !ambient || !soundEnabled) return
    const AudioCtor = window.AudioContext || (window as typeof window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
    if (!AudioCtor) return

    const context = new AudioCtor()
    const buffer = context.createBuffer(1, context.sampleRate * 3, context.sampleRate)
    const samples = buffer.getChannelData(0)
    let filteredSample = 0
    for (let index = 0; index < samples.length; index += 1) {
      const whiteNoise = Math.random() * 2 - 1
      filteredSample = (filteredSample + 0.025 * whiteNoise) / 1.025
      samples[index] = filteredSample * 3.2
    }

    const source = context.createBufferSource()
    const highPass = context.createBiquadFilter()
    const lowPass = context.createBiquadFilter()
    const gain = context.createGain()
    source.buffer = buffer
    source.loop = true
    highPass.type = 'highpass'
    highPass.frequency.value = 160
    lowPass.type = 'lowpass'
    lowPass.frequency.value = 1250
    gain.gain.value = 0.035
    source.connect(highPass).connect(lowPass).connect(gain).connect(context.destination)
    source.start()
    void context.resume()

    return () => {
      try { source.stop() } catch { /* The source may already have stopped during teardown. */ }
      void context.close()
    }
  }, [open, ambient, soundEnabled])

  useEffect(() => {
    if (!open || !running) return
    const timer = window.setInterval(() => setSeconds((value) => {
      if (value <= 1) {
        window.clearInterval(timer)
        setRunning(false)
        if (mode === 'focus') addFocusSession()
        if (soundEnabled) playBell()
        return 0
      }
      return value - 1
    }), 1000)
    return () => window.clearInterval(timer)
  }, [open, running, mode, soundEnabled, addFocusSession])

  const changeMode = (next: 'focus' | 'rest') => { setMode(next); setSeconds(next === 'focus' ? 25 * 60 : 5 * 60); setRunning(false) }
  return <AnimatePresence>{open && <motion.div className="focus-overlay" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
    <div className="focus-ambient" />
    <button className="focus-back" onClick={onClose}><ArrowLeft size={17} /> Rời bế quan</button>
    <div className="focus-topline"><span className="eyebrow">LUYỆN CÔNG CÁC</span><span className="focus-session-tag">✦ TÂM VÔ TẠP NIỆM</span></div>
    <motion.div className="incense-wrap" animate={{ y: [0, -7, 0] }} transition={{ duration: 5, repeat: Infinity, ease: 'easeInOut' }}>
      <div className="smoke smoke-one" /><div className="smoke smoke-two" /><div className="smoke smoke-three" />
      <div className="incense-flame" /><div className="incense-bowl"><span>禪</span></div>
    </motion.div>
    <p className="focus-kicker">{mode === 'focus' ? 'TÂM TĨNH · KHÍ TỤ' : 'ĐIỀU TỨC · DƯỠNG THẦN'}</p>
    <h1>{mode === 'focus' ? 'Nhất niệm thành đạo' : 'Tạm nghỉ dưỡng khí'}</h1>
    <div className="focus-tabs"><button className={mode === 'focus' ? 'active' : ''} onClick={() => changeMode('focus')}>Bế quan 25 phút</button><button className={mode === 'rest' ? 'active' : ''} onClick={() => changeMode('rest')}>Điều tức 5 phút</button></div>
    <div className="timer-face"><svg viewBox="0 0 220 220" aria-hidden="true"><circle cx="110" cy="110" r="99" className="timer-track" /><circle cx="110" cy="110" r="99" className="timer-progress" style={{ strokeDashoffset: `${622 * (1 - seconds / total)}` }} /></svg><div><strong>{time}</strong><span>{running ? 'ĐANG TĨNH TU' : seconds === 0 ? 'CÔNG ĐỨC VIÊN MÃN' : 'SẴN SÀNG NHẬP ĐỊNH'}</span></div></div>
    <div className="focus-controls"><button className="focus-reset" onClick={() => { setRunning(false); setSeconds(total) }} aria-label="Đặt lại"><RotateCcw size={18} /></button><button className="focus-play" onClick={() => setRunning((value) => !value)}>{running ? <Pause size={20} fill="currentColor" /> : <Play size={20} fill="currentColor" />}{running ? 'Tạm dừng' : 'Bắt đầu'}</button><button className={`focus-reset ${ambient ? 'active' : ''}`} onClick={() => setAmbient((value) => !value)} aria-label="Âm thanh nền" aria-pressed={ambient}>{ambient && soundEnabled ? <Volume2 size={18} /> : <VolumeX size={18} />}</button></div>
    {ambient && <p className="ambient-note">{soundEnabled ? 'Âm mưa thiền định đang vang nhẹ · hãy giữ tâm trí an nhiên.' : 'Hãy bật âm thanh tương tác trong Thiết Lập để nghe âm nền.'}</p>}
    <div className="focus-quote"><span>「 靜 能 生 慧 」</span><small>Tĩnh lặng sinh trí tuệ</small></div>
    {seconds === 0 && <button className="focus-done" onClick={() => changeMode(mode === 'focus' ? 'rest' : 'focus')}><Check size={16} /> {mode === 'focus' ? 'Bắt đầu thời gian nghỉ' : 'Trở lại tu luyện'}</button>}
  </motion.div>}</AnimatePresence>
}
