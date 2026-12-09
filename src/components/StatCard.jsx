import { memo } from 'react'

// memo prevents unrelated dashboard updates from re-rendering unchanged cards.
function StatCard({ icon: Icon, color, label, value, detail }) {
  return (
    <div className="qm-kpi-card">
      <div className={`qm-kpi-card__icon qm-kpi-card__icon--${color}`}>
        <Icon />
      </div>
      <div className="qm-kpi-card__content">
        <span className="qm-kpi-card__label">{label}</span>
        <span className="qm-kpi-card__value">{value}</span>
        <span className="qm-kpi-card__sub">{detail}</span>
      </div>
    </div>
  )
}

export default memo(StatCard)
