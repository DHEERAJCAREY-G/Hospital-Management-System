export function StatCard({ label, value, hint, icon: Icon, iconBg = '#f0fdfa', iconColor = '#0f766e' }) {
  return (
    <div className="stat-card">
      <div>
        <div className="stat-label">{label}</div>
        <div className="stat-value">{value}</div>
        {hint && <div className="stat-hint">{hint}</div>}
      </div>
      {Icon && (
        <div className="stat-icon" style={{ background: iconBg, color: iconColor }}>
          <Icon size={21} />
        </div>
      )}
    </div>
  );
}
