import { useState, useRef } from 'react'
import { supabase } from './lib/supabase'
import './index.css'

const MAX_PHOTO_MB = 2
const MAX_BYTES    = MAX_PHOTO_MB * 1024 * 1024

// ── Theme ────────────────────────────────────────────────────────────────────
const C = {
  cream:      '#fdf6e3',
  creamDark:  '#f5eacc',
  navy:       '#1a3550',
  navyLight:  '#2a4f72',
  orange:     '#e07b00',
  orangeLight:'#f59e0b',
  text:       '#1a2e44',
  textMid:    '#4a6080',
  textLight:  '#7a9ab8',
  border:     '#d4c4a0',
  borderLight:'#e8dfc8',
  white:      '#ffffff',
  error:      '#c0392b',
  errorBg:    '#fdf0ee',
}

const inp = {
  background:   C.white,
  border:       `1.5px solid ${C.border}`,
  borderRadius:  10,
  padding:       '11px 14px',
  color:         C.text,
  fontSize:      15,
  fontWeight:    600,
  width:         '100%',
  fontFamily:    'Inter, sans-serif',
}

const lbl = {
  fontSize:    11,
  color:       C.navyLight,
  letterSpacing: 1.2,
  fontWeight:  700,
  textTransform: 'uppercase',
  marginBottom: 6,
  display:     'block',
}

const sectionTitle = {
  fontFamily:   "'Teko', sans-serif",
  fontSize:      17,
  letterSpacing: 1.5,
  color:         C.navy,
  borderBottom:  `2px solid ${C.orange}`,
  paddingBottom:  6,
  marginBottom:   18,
}

// ── Info constants ────────────────────────────────────────────────────────────
const INFO = {
  fees:     '$30 per player',
  contact1: { name: 'Het Patel', phone: '+1 (519) 982-4792' },
  contact2: { name: 'Nirmal Patel', phone: '+1 (647) 687-7565' },
}

const RULES = [
  'Your registration is only confirmed once you pay the fees.',
  'Age: 15+ only.',
  'Register only if you are fully available.',
  'Fees are non-refundable.',
  'No reserve day.',
]

const ROLES = ['Batter', 'Bowler', 'All-rounder', 'Wicket-keeper']

// ── Main component ────────────────────────────────────────────────────────────
export default function App() {
  const [form, setForm] = useState({
    full_name:         '',
    mobile:            '',
    email:             '',
    dob:               '',
    reference_name:    '',
    role:              '',
    is_keeper:         null,
    batting_rating:    '',
    bowling_rating:    '',
    fielding_rating:   '',
    participated_2025: null,
  })
  const [photo,        setPhoto]        = useState(null)
  const [photoPreview, setPhotoPreview] = useState(null)
  const [photoError,   setPhotoError]   = useState('')
  const [busy,         setBusy]         = useState(false)
  const [done,         setDone]         = useState(false)
  const [error,        setError]        = useState('')
  const fileRef = useRef(null)

  const set = (k, v) => { setForm(p => ({ ...p, [k]: v })); setError('') }

  const handlePhoto = (e) => {
    const file = e.target.files[0]
    if (!file) return
    if (file.size > MAX_BYTES) {
      setPhotoError(`Photo must be under ${MAX_PHOTO_MB}MB. Yours is ${(file.size/1024/1024).toFixed(1)}MB.`)
      return
    }
    setPhotoError('')
    setPhoto(file)
    setPhotoPreview(URL.createObjectURL(file))
  }

  const validate = () => {
    if (!form.full_name.trim())              return 'Full name is required'
    if (!form.mobile.trim())                 return 'Mobile number is required'
    if (!form.email.trim())                  return 'Email is required'
    if (!/\S+@\S+\.\S+/.test(form.email))   return 'Enter a valid email address'
    if (!form.dob)                           return 'Date of birth is required'
    if (!form.role)                          return 'Select your primary role'
    if (form.is_keeper === null)             return 'Please answer the wicket-keeper question'
    if (!form.batting_rating)                return 'Select your batting rating'
    if (!form.bowling_rating)                return 'Select your bowling rating'
    if (!form.fielding_rating)               return 'Select your fielding rating'
    if (form.participated_2025 === null)     return 'Please answer the 2025 tournament question'
    if (!photo)                              return 'Please upload your photo'
    return null
  }

  const submit = async (e) => {
    e.preventDefault()
    const err = validate()
    if (err) { setError(err); window.scrollTo({ top: 9999, behavior: 'smooth' }); return }
    setBusy(true); setError('')

    try {
      // Upload photo
      const ext  = photo.name.split('.').pop()
      const path = `${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`
      const { error: uploadErr } = await supabase.storage
        .from('player-photos').upload(path, photo, { upsert: false })
      if (uploadErr) throw new Error('Photo upload failed: ' + uploadErr.message)
      const { data: urlData } = supabase.storage.from('player-photos').getPublicUrl(path)

      const { error: insertErr } = await supabase.from('registrations').insert({
        full_name:         form.full_name.trim(),
        mobile:            form.mobile.trim(),
        email:             form.email.trim().toLowerCase(),
        dob:               form.dob,
        reference_name:    form.reference_name.trim() || null,
        role:              form.role,
        batting_rating:    Number(form.batting_rating),
        bowling_rating:    Number(form.bowling_rating),
        fielding_rating:   Number(form.fielding_rating),
        participated_2025: form.participated_2025,
        photo_url:         urlData.publicUrl,
      })
      if (insertErr) throw new Error(insertErr.message)
      setDone(true)
      window.scrollTo({ top: 0, behavior: 'smooth' })
    } catch (e) {
      setError(e.message)
    } finally {
      setBusy(false)
    }
  }

  // ── Success ───────────────────────────────────────────────────────────────
  if (done) return (
    <div style={{ minHeight: '100vh', background: C.cream, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 20, padding: 24, textAlign: 'center' }}>
      <img src="/logo.png" alt="logo" style={{ width: 100, height: 100, objectFit: 'contain' }} />
      {photoPreview && (
        <img src={photoPreview} alt="" style={{ width: 88, height: 88, borderRadius: '50%', objectFit: 'cover', border: `4px solid ${C.orange}` }} />
      )}
      <div className="teko" style={{ fontSize: 38, color: C.navy, letterSpacing: 2, lineHeight: 1 }}>
        REGISTRATION RECEIVED!
      </div>
      <div style={{ color: C.textMid, fontSize: 15, fontWeight: 600, maxWidth: 360, lineHeight: 1.7 }}>
        Hey <strong style={{ color: C.navy }}>{form.full_name}</strong>!<br />
        Your registration is submitted. Please pay the fees to confirm your spot.
      </div>
      <div style={{ background: C.creamDark, border: `1px solid ${C.border}`, borderRadius: 12, padding: '14px 24px', fontSize: 13, color: C.textMid, fontWeight: 600 }}>
        📞 Contact {INFO.contact1.name}: <strong>{INFO.contact1.phone}</strong><br />
        📞 Contact {INFO.contact2.name}: <strong>{INFO.contact2.phone}</strong>
      </div>
      <div style={{ color: C.orange, fontSize: 16, fontWeight: 700 }}>See you on the field! 🏏</div>
    </div>
  )

  // ── Form ─────────────────────────────────────────────────────────────────
  return (
    <div style={{ minHeight: '100vh', background: C.cream, padding: '0 0 60px' }}>

      {/* ── Header banner ── */}
      <div style={{ background: C.navy, padding: '28px 20px 24px', textAlign: 'center' }}>
        <img src="/logo.png" alt="HariPrabodham Logo"
          style={{ width: 110, height: 110, objectFit: 'contain', marginBottom: 14 }}
          onError={e => { e.target.style.display = 'none' }} />
        <div className="teko" style={{ fontSize: 34, letterSpacing: 3, color: C.orange, lineHeight: 1 }}>
          HARIPRABODHAM
        </div>
        <div className="teko" style={{ fontSize: 22, letterSpacing: 2, color: C.white, lineHeight: 1.2, marginTop: 4 }}>
          BOX CRICKET TOURNAMENT 2026
        </div>

        {/* Info pills */}
        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: 10, marginTop: 18 }}>
          {[
            { icon: '📅', label: 'May 10, 2026'              },
            { icon: '📍', label: 'CIF - University of Waterloo'    },
            { icon: '💰', label: INFO.fees                   },
          ].map(p => (
            <div key={p.label} style={{ background: 'rgba(255,255,255,0.1)', border: '1px solid rgba(255,255,255,0.2)', borderRadius: 20, padding: '6px 16px', fontSize: 13, color: C.white, fontWeight: 600, display: 'flex', alignItems: 'center', gap: 6 }}>
              {p.icon} {p.label}
            </div>
          ))}
        </div>

        {/* Contacts */}
        <div style={{ marginTop: 16, display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: 14 }}>
          {[INFO.contact1, INFO.contact2].map(c => (
            <div key={c.name} style={{ fontSize: 13, color: C.creamDark, fontWeight: 600 }}>
              📞 <span style={{ color: C.orangeLight }}>{c.name}</span>: {c.phone}
            </div>
          ))}
        </div>
      </div>

      {/* ── Rules highlight ── */}
      <div style={{ maxWidth: 560, margin: '24px auto 0', padding: '0 16px' }}>
        <div style={{ background: '#fff8ed', border: `2px solid ${C.orange}`, borderRadius: 14, padding: '18px 20px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}>
            <span style={{ fontSize: 18 }}>⚠️</span>
            <span className="teko" style={{ fontSize: 18, letterSpacing: 1.5, color: C.orange }}>
              PLEASE READ BEFORE REGISTERING
            </span>
          </div>
          <ul style={{ listStyle: 'none', display: 'flex', flexDirection: 'column', gap: 8 }}>
            {RULES.map((r, i) => (
              <li key={i} style={{ display: 'flex', gap: 10, alignItems: 'flex-start' }}>
                <span style={{ color: C.orange, fontWeight: 800, flexShrink: 0, marginTop: 1 }}>•</span>
                <span style={{ fontSize: 13, color: C.text, fontWeight: 600, lineHeight: 1.5 }}>{r}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* ── Form card ── */}
      <form onSubmit={submit} style={{
        maxWidth:      560,
        margin:        '24px auto 0',
        padding:       '0 16px',
      }}>
        <div style={{
          background:   C.white,
          border:       `1px solid ${C.borderLight}`,
          borderRadius:  18,
          padding:       '28px 24px',
          display:       'flex',
          flexDirection: 'column',
          gap:           20,
          boxShadow:     '0 4px 24px rgba(26,53,80,0.08)',
        }}>

          {/* Section: Personal */}
          <div style={sectionTitle}>PERSONAL DETAILS</div>

          {/* Full Name */}
          <div>
            <label style={lbl}>Full Name <Req /></label>
            <input type="text" placeholder="Enter your full name" value={form.full_name}
              onChange={e => set('full_name', e.target.value)} style={inp} />
          </div>

          {/* Mobile + Email */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
            <div>
              <label style={lbl}>Mobile <Req /></label>
              <input type="tel" placeholder="Phone number" value={form.mobile}
                onChange={e => set('mobile', e.target.value)} style={inp} />
            </div>
            <div>
              <label style={lbl}>Email <Req /></label>
              <input type="email" placeholder="Email address" value={form.email}
                onChange={e => set('email', e.target.value)} style={inp} />
            </div>
          </div>

          {/* DOB + Reference */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
            <div>
              <label style={lbl}>Date of Birth <Req /></label>
              <input type="date" value={form.dob}
                onChange={e => set('dob', e.target.value)}
                style={{ ...inp, colorScheme: 'light' }} />
            </div>
            <div>
              <label style={lbl}>Reference Name <span style={{ color: C.textLight, textTransform: 'none', fontSize: 10 }}>(optional)</span></label>
              <input type="text" placeholder="Who referred you?" value={form.reference_name}
                onChange={e => set('reference_name', e.target.value)} style={inp} />
            </div>
          </div>

          {/* Section: Cricket Info */}
          <div style={{ ...sectionTitle, marginTop: 4 }}>CRICKET DETAILS</div>

          {/* Role + Keeper */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
            <div>
              <label style={lbl}>Primary Role <Req /></label>
              <select value={form.role} onChange={e => set('role', e.target.value)} style={{ ...inp, cursor: 'pointer' }}>
                <option value="">Select role…</option>
                {ROLES.map(r => <option key={r} value={r}>{r}</option>)}
              </select>
            </div>
            <div>
              <label style={lbl}>Are you a Wicket-keeper? <Req /></label>
              <div style={{ display: 'flex', gap: 8, height: 44 }}>
                {[{ val: true, label: 'Yes' }, { val: false, label: 'No' }].map(o => (
                  <button key={String(o.val)} type="button" onClick={() => set('is_keeper', o.val)}
                    style={{
                      flex: 1, borderRadius: 10, fontWeight: 700, fontSize: 14, cursor: 'pointer',
                      fontFamily: 'Inter, sans-serif',
                      background: form.is_keeper === o.val ? (o.val ? '#e8f5ee' : '#fdf0ee') : C.white,
                      border: form.is_keeper === o.val
                        ? `2px solid ${o.val ? '#2ecc71' : C.error}`
                        : `1.5px solid ${C.border}`,
                      color: form.is_keeper === o.val
                        ? (o.val ? '#27ae60' : C.error)
                        : C.textMid,
                    }}>
                    {o.val ? '✅ Yes' : '❌ No'}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Ratings — dropdowns */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 14 }}>
            {[
              { key: 'batting_rating',  label: '🏏 Batting'  },
              { key: 'bowling_rating',  label: '⚾ Bowling'  },
              { key: 'fielding_rating', label: '🏃 Fielding' },
            ].map(r => (
              <div key={r.key}>
                <label style={lbl}>{r.label} <Req /></label>
                <select value={form[r.key]} onChange={e => set(r.key, e.target.value)}
                  style={{ ...inp, cursor: 'pointer' }}>
                  <option value="">Rate…</option>
                  {[1,2,3,4,5,6,7,8,9,10].map(n => (
                    <option key={n} value={n}>{n} — {n<=3?'Beginner':n<=6?'Average':n<=8?'Good':'Expert'}</option>
                  ))}
                </select>
              </div>
            ))}
          </div>

          {/* 2025 Tournament */}
          <div>
            <label style={lbl}>Participated in 2025 Box-Cricket Tournament? <Req /></label>
            <div style={{ display: 'flex', gap: 10 }}>
              {[{ val: true, label: '✅ Yes, I played' }, { val: false, label: '❌ No, first time' }].map(o => (
                <button key={String(o.val)} type="button" onClick={() => set('participated_2025', o.val)}
                  style={{
                    flex: 1, padding: '11px', borderRadius: 10, fontWeight: 700,
                    fontSize: 13, cursor: 'pointer', fontFamily: 'Inter, sans-serif',
                    background: form.participated_2025 === o.val ? (o.val ? '#e8f5ee' : '#fdf0ee') : C.white,
                    border: form.participated_2025 === o.val
                      ? `2px solid ${o.val ? '#2ecc71' : C.error}`
                      : `1.5px solid ${C.border}`,
                    color: form.participated_2025 === o.val
                      ? (o.val ? '#27ae60' : C.error)
                      : C.textMid,
                  }}>
                  {o.label}
                </button>
              ))}
            </div>
          </div>

          {/* Section: Photo */}
          <div style={{ ...sectionTitle, marginTop: 4 }}>PHOTO <Req /></div>

          <div>
            <input ref={fileRef} type="file" accept="image/*" onChange={handlePhoto} style={{ display: 'none' }} />
            {photoPreview ? (
              <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
                <img src={photoPreview} alt="preview"
                  style={{ width: 80, height: 80, borderRadius: '50%', objectFit: 'cover', border: `3px solid ${C.orange}` }} />
                <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                  <span style={{ fontSize: 13, color: '#27ae60', fontWeight: 700 }}>✓ Photo selected</span>
                  <span style={{ fontSize: 12, color: C.textLight, fontWeight: 600 }}>Max {MAX_PHOTO_MB}MB · JPG or PNG</span>
                  <button type="button" onClick={() => { setPhoto(null); setPhotoPreview(null); fileRef.current.value = '' }}
                    style={{ background: 'none', border: `1px solid ${C.error}`, borderRadius: 6, padding: '4px 12px', color: C.error, fontSize: 11, fontWeight: 700, cursor: 'pointer', fontFamily: 'Inter, sans-serif' }}>
                    Remove
                  </button>
                </div>
              </div>
            ) : (
              <button type="button" onClick={() => fileRef.current.click()}
                style={{ background: C.creamDark, border: `2px dashed ${C.border}`, borderRadius: 12, padding: '22px', color: C.navyLight, fontSize: 14, fontWeight: 600, cursor: 'pointer', textAlign: 'center', width: '100%', fontFamily: 'Inter, sans-serif' }}>
                📷 Click to upload your photo
                <div style={{ fontSize: 11, color: C.textLight, marginTop: 4, fontWeight: 600 }}>Max {MAX_PHOTO_MB}MB · JPG or PNG</div>
              </button>
            )}
            {photoError && <div style={{ color: C.error, fontSize: 12, fontWeight: 600, marginTop: 6 }}>⚠ {photoError}</div>}
          </div>

          {/* Error */}
          {error && (
            <div style={{ background: '#fdf0ee', border: `1.5px solid ${C.error}`, borderRadius: 10, padding: '12px 16px', color: C.error, fontSize: 13, fontWeight: 700 }}>
              ⚠ {error}
            </div>
          )}

          {/* Submit */}
          <button type="submit" disabled={busy} style={{
            background:    busy ? '#ccc' : `linear-gradient(135deg,${C.orange},#c06800)`,
            border:        'none', borderRadius: 12, padding: '15px',
            color:         C.white, fontSize: 17,
            fontFamily:    "'Teko', sans-serif", letterSpacing: 2,
            cursor:        busy ? 'not-allowed' : 'pointer', fontWeight: 700,
            boxShadow:     busy ? 'none' : `0 4px 16px rgba(224,123,0,0.35)`,
            marginTop:     4,
          }}>
            {busy ? '⏳ SUBMITTING…' : '🏏 REGISTER NOW'}
          </button>

          <div style={{ textAlign: 'center', fontSize: 11, color: C.textLight, fontWeight: 600 }}>
            Fields marked <span style={{ color: C.error }}>*</span> are required · Your data is stored securely
          </div>
        </div>
      </form>
    </div>
  )
}

function Req() {
  return <span style={{ color: '#c0392b' }}>*</span>
}
