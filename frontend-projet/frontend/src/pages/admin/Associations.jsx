import React, { useState, useEffect, useCallback } from 'react'
import { associationsApi, matieresApi, promosApi } from '../../services/adminApi'

const AVATAR_COLORS = ['#6c5ce7', '#5b8dee', '#4dabf7', '#38d9a9', '#845ef7']

export default function Associations() {
  // Charger directement les matières et promos (sans passer par EtabContext)
  const [matieres, setMatieres] = useState([])
  const [promos,   setPromos]   = useState([])
  const [teachers, setTeachers] = useState([])
  const [loading,  setLoading]  = useState(true)
  const [selected, setSelected] = useState(null)
  const [localAssoc, setLocalAssoc] = useState({})
  const [saving,   setSaving]   = useState(false)
  const [alertMsg, setAlertMsg] = useState('')

  // Charger tout en parallèle
  const loadAll = useCallback(async () => {
    try {
      setLoading(true)
      const [assocData, matData, promoData] = await Promise.all([
        associationsApi.list(),
        matieresApi.list(),
        promosApi.list(),
      ])

      setTeachers(assocData)
      setMatieres(Array.isArray(matData) ? matData : [])
      setPromos(Array.isArray(promoData) ? promoData : [])

      const init = {}
      assocData.forEach(t => {
        init[t.id] = {
          matieres: Array.isArray(t.matieres) ? [...t.matieres] : [],
          promos:   Array.isArray(t.promos)   ? [...t.promos]   : [],
        }
      })
      setLocalAssoc(init)
      if (assocData.length > 0 && !selected) setSelected(assocData[0].id)
    } catch (err) {
      console.error('Associations load error:', err)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { loadAll() }, [loadAll])

  const teacher     = teachers.find(t => t.id === selected)
  const teacherAssoc = selected ? localAssoc[selected] : null

  function toggleMatiere(nom) {
    if (!selected) return
    setLocalAssoc(prev => {
      const curr = prev[selected]?.matieres ?? []
      return {
        ...prev,
        [selected]: {
          ...prev[selected],
          matieres: curr.includes(nom) ? curr.filter(m => m !== nom) : [...curr, nom],
        },
      }
    })
  }

  function togglePromo(nom) {
    if (!selected) return
    setLocalAssoc(prev => {
      const curr = prev[selected]?.promos ?? []
      return {
        ...prev,
        [selected]: {
          ...prev[selected],
          promos: curr.includes(nom) ? curr.filter(p => p !== nom) : [...curr, nom],
        },
      }
    })
  }

  async function handleSave() {
    if (!selected || !teacherAssoc) return
    setSaving(true)
    try {
      await associationsApi.save(selected, teacherAssoc.matieres, teacherAssoc.promos)
      setAlertMsg('Associations enregistrées avec succès !')
      setTimeout(() => setAlertMsg(''), 3000)
      loadAll()
    } catch (err) {
      setAlertMsg(err instanceof Error ? err.message : 'Erreur lors de la sauvegarde')
    } finally {
      setSaving(false)
    }
  }

  // Noms des matières disponibles
  const matiereNoms = matieres.map(m => m.nom ?? m)
  // Noms des promos disponibles
  const promoNoms   = promos.map(p => p.nom ?? p)

  return (
    <div>
      <div className="page-header">
        <div>
          <div className="page-title">Associations</div>
          <div className="page-subtitle">Associer les enseignants à leurs matières et promotions</div>
        </div>
        <button className="btn btn-primary" onClick={handleSave} disabled={saving || !selected}>
          {saving ? 'Enregistrement...' : '💾 Enregistrer les modifications'}
        </button>
      </div>

      {alertMsg && (
        <div className={`alert ${alertMsg.includes('succès') ? 'alert-success' : 'alert-error'}`}>
          {alertMsg}
        </div>
      )}

      {loading ? (
        <div style={{ textAlign: 'center', padding: 40, color: '#8888aa' }}>Chargement...</div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: '260px 1fr', gap: 20 }}>

          {/* ── Liste enseignants ── */}
          <div className="card" style={{ padding: 12 }}>
            <div style={{ fontSize: 11, color: '#9090b0', marginBottom: 10, padding: '0 4px', textTransform: 'uppercase', letterSpacing: 1, fontWeight: 600 }}>
              Enseignants ({teachers.length})
            </div>
            {teachers.length === 0 ? (
              <div style={{ padding: '20px 8px', textAlign: 'center', color: '#9090b0', fontSize: 13 }}>
                Aucun enseignant.
              </div>
            ) : teachers.map((t, i) => (
              <div
                key={t.id}
                onClick={() => setSelected(t.id)}
                style={{
                  display: 'flex', alignItems: 'center', gap: 10,
                  padding: '10px 12px', borderRadius: 8, cursor: 'pointer',
                  background: selected === t.id ? '#f5f3ff' : 'transparent',
                  borderLeft: `3px solid ${selected === t.id ? '#6c5ce7' : 'transparent'}`,
                  marginBottom: 4, transition: 'all 0.15s',
                }}
              >
                <div className="avatar" style={{
                  background: AVATAR_COLORS[i % AVATAR_COLORS.length],
                  width: 34, height: 34, fontSize: 12, flexShrink: 0,
                  borderRadius: '50%', display: 'flex', alignItems: 'center',
                  justifyContent: 'center', color: '#fff', fontWeight: 700,
                }}>
                  {(t.prenom || '')[0]}{(t.nom || '')[0]}
                </div>
                <div style={{ flex: 1, overflow: 'hidden' }}>
                  <div style={{
                    fontSize: 13, fontWeight: 500,
                    color: selected === t.id ? '#6c5ce7' : '#1a1a2e',
                    whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis',
                  }}>
                    {t.prenom} {t.nom}
                  </div>
                  <div style={{ fontSize: 11, color: '#9090b0' }}>
                    {localAssoc[t.id]?.matieres.length ?? 0} mat. · {localAssoc[t.id]?.promos.length ?? 0} promo.
                  </div>
                </div>
                {/* Icône modification */}
                <span
                  title="Modifier les associations"
                  style={{
                    fontSize: 14, cursor: 'pointer',
                    color: selected === t.id ? '#6c5ce7' : '#ccc',
                    transition: 'color 0.2s',
                  }}
                >
                  ✏️
                </span>
              </div>
            ))}
          </div>

          {/* ── Panneau associations ── */}
          {teacher && teacherAssoc ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>

              {/* En-tête enseignant */}
              <div className="card" style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                <div style={{
                  width: 48, height: 48, borderRadius: '50%', flexShrink: 0,
                  background: 'linear-gradient(135deg,#6c5ce7,#4a90e2)',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  color: '#fff', fontWeight: 800, fontSize: 16,
                }}>
                  {(teacher.prenom || '')[0]}{(teacher.nom || '')[0]}
                </div>
                <div style={{ flex: 1 }}>
                  <div style={{ fontWeight: 700, fontSize: 16, color: '#1a1a2e' }}>
                    {teacher.prenom} {teacher.nom}
                  </div>
                  <div style={{ fontSize: 12, color: '#9090b0', marginTop: 2 }}>{teacher.email}</div>
                </div>
                <div style={{ display: 'flex', gap: 10 }}>
                  <div style={{ textAlign: 'center', padding: '8px 16px', background: '#f5f3ff', borderRadius: 8 }}>
                    <div style={{ fontSize: 20, fontWeight: 800, color: '#6c5ce7' }}>
                      {teacherAssoc.matieres.length}
                    </div>
                    <div style={{ fontSize: 11, color: '#9090b0' }}>Matières</div>
                  </div>
                  <div style={{ textAlign: 'center', padding: '8px 16px', background: '#e8f2ff', borderRadius: 8 }}>
                    <div style={{ fontSize: 20, fontWeight: 800, color: '#4a90e2' }}>
                      {teacherAssoc.promos.length}
                    </div>
                    <div style={{ fontSize: 11, color: '#9090b0' }}>Promotions</div>
                  </div>
                </div>
              </div>

              {/* Listes matières + promos */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>

                {/* Matières */}
                <div className="card">
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                    <div style={{ fontWeight: 700, fontSize: 14 }}>Matières</div>
                    <span style={{
                      background: '#f5f3ff', color: '#6c5ce7',
                      padding: '2px 10px', borderRadius: 20, fontSize: 11, fontWeight: 700,
                    }}>
                      {teacherAssoc.matieres.length}
                    </span>
                  </div>

                  {matiereNoms.length === 0 ? (
                    <div style={{ padding: '16px 0', textAlign: 'center', color: '#D97706', fontSize: 13 }}>
                      ⚠ Aucune matière — créez-en depuis la page <strong>Matières</strong>
                    </div>
                  ) : (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 5, maxHeight: 360, overflowY: 'auto' }}>
                      {matiereNoms.map(nom => {
                        const checked = teacherAssoc.matieres.includes(nom)
                        return (
                          <label key={nom} style={{
                            display: 'flex', alignItems: 'center', gap: 10,
                            padding: '8px 10px', borderRadius: 8, cursor: 'pointer',
                            background: checked ? '#f5f3ff' : '#fafbff',
                            border: `1px solid ${checked ? 'rgba(108,92,231,0.3)' : '#f0f2f8'}`,
                            transition: 'all 0.15s',
                          }}>
                            <input
                              type="checkbox" checked={checked}
                              onChange={() => toggleMatiere(nom)}
                              style={{ accentColor: '#6c5ce7', width: 14, height: 14, flexShrink: 0 }}
                            />
                            <span style={{
                              fontSize: 13, flex: 1,
                              color: checked ? '#6c5ce7' : '#1a1a2e',
                              fontWeight: checked ? 600 : 400,
                            }}>
                              {nom}
                            </span>
                            {checked && <span style={{ color: '#6c5ce7', fontSize: 13, fontWeight: 700 }}>✓</span>}
                          </label>
                        )
                      })}
                    </div>
                  )}
                </div>

                {/* Promotions */}
                <div className="card">
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                    <div style={{ fontWeight: 700, fontSize: 14 }}>Promotions</div>
                    <span style={{
                      background: '#e8f2ff', color: '#4a90e2',
                      padding: '2px 10px', borderRadius: 20, fontSize: 11, fontWeight: 700,
                    }}>
                      {teacherAssoc.promos.length}
                    </span>
                  </div>

                  {promoNoms.length === 0 ? (
                    <div style={{ padding: '16px 0', textAlign: 'center', color: '#D97706', fontSize: 13 }}>
                      ⚠ Aucune promotion — créez-en depuis la page <strong>Promotions</strong>
                    </div>
                  ) : (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 5, maxHeight: 360, overflowY: 'auto' }}>
                      {promoNoms.map(nom => {
                        const checked = teacherAssoc.promos.includes(nom)
                        return (
                          <label key={nom} style={{
                            display: 'flex', alignItems: 'center', gap: 10,
                            padding: '8px 10px', borderRadius: 8, cursor: 'pointer',
                            background: checked ? '#e8f2ff' : '#fafbff',
                            border: `1px solid ${checked ? 'rgba(74,144,226,0.3)' : '#f0f2f8'}`,
                            transition: 'all 0.15s',
                          }}>
                            <input
                              type="checkbox" checked={checked}
                              onChange={() => togglePromo(nom)}
                              style={{ accentColor: '#4a90e2', width: 14, height: 14, flexShrink: 0 }}
                            />
                            <span style={{
                              fontSize: 13, flex: 1,
                              color: checked ? '#4a90e2' : '#1a1a2e',
                              fontWeight: checked ? 600 : 400,
                            }}>
                              {nom}
                            </span>
                            {checked && <span style={{ color: '#4a90e2', fontSize: 13, fontWeight: 700 }}>✓</span>}
                          </label>
                        )
                      })}
                    </div>
                  )}
                </div>

              </div>
            </div>
          ) : (
            <div className="card">
              <div className="empty-state">
                <div style={{ fontWeight: 800, fontSize: 22, color: '#6c5ce7', opacity: 0.3, marginBottom: 12 }}>
                  ASSOC
                </div>
                <div style={{ fontWeight: 600, color: '#4a4a6a' }}>Sélectionnez un enseignant</div>
                <p>Cliquez sur un enseignant pour gérer ses associations</p>
              </div>
            </div>
          )}

        </div>
      )}
    </div>
  )
}
