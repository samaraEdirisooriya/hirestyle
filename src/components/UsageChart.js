// components/UsageChart.js — Recharts analytics charts
import {
  AreaChart, Area, BarChart, Bar, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer, PieChart, Pie, Cell, Legend,
} from 'recharts';

const GOLD = '#c9a96e';
const BLUE = '#5588e0';
const GREEN = '#55b89a';


// Custom tooltip style
const CustomTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null;
  return (
    <div style={{
      background: '#181830',
      border: '1px solid rgba(255,255,255,0.1)',
      borderRadius: 10,
      padding: '10px 14px',
      fontSize: 13,
    }}>
      <p style={{ color: 'var(--text-muted)', marginBottom: 6 }}>{label}</p>
      {payload.map((p) => (
        <p key={p.name} style={{ color: p.color, fontWeight: 600 }}>
          {p.name}: {p.value}
        </p>
      ))}
    </div>
  );
};

// Sessions per day (last 14 days)
export function SessionsChart({ sessions }) {
  const data = (() => {
    const days = {};
    sessions.forEach((s) => {
      const d = s.timestamp.split('T')[0];
      days[d] = (days[d] || 0) + 1;
    });
    // Last 14 days
    const result = [];
    for (let i = 13; i >= 0; i--) {
      const d = new Date(Date.now() - i * 86400000);
      const key = d.toISOString().split('T')[0];
      const label = d.toLocaleDateString('en', { month: 'short', day: 'numeric' });
      result.push({ date: label, sessions: days[key] || 0 });
    }
    return result;
  })();

  return (
    <div className="chart-card">
      <div className="chart-title">Sessions Over Time (14 Days)</div>
      <ResponsiveContainer width="100%" height={200}>
        <AreaChart data={data} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
          <defs>
            <linearGradient id="sessionGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor={GOLD} stopOpacity={0.3} />
              <stop offset="95%" stopColor={GOLD} stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
          <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#6a6a80' }} />
          <YAxis tick={{ fontSize: 11, fill: '#6a6a80' }} />
          <Tooltip content={<CustomTooltip />} />
          <Area type="monotone" dataKey="sessions" stroke={GOLD} fill="url(#sessionGrad)" strokeWidth={2} name="Sessions" />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

// Duration distribution bar chart
export function DurationChart({ sessions }) {
  const buckets = { '0-5m': 0, '5-10m': 0, '10-15m': 0, '15+m': 0 };
  sessions.forEach((s) => {
    const d = s.duration || 0;
    if (d <= 5) buckets['0-5m']++;
    else if (d <= 10) buckets['5-10m']++;
    else if (d <= 15) buckets['10-15m']++;
    else buckets['15+m']++;
  });
  const data = Object.entries(buckets).map(([k, v]) => ({ range: k, count: v }));

  return (
    <div className="chart-card">
      <div className="chart-title">Session Duration Distribution</div>
      <ResponsiveContainer width="100%" height={200}>
        <BarChart data={data} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
          <XAxis dataKey="range" tick={{ fontSize: 11, fill: '#6a6a80' }} />
          <YAxis tick={{ fontSize: 11, fill: '#6a6a80' }} />
          <Tooltip content={<CustomTooltip />} />
          <Bar dataKey="count" fill={BLUE} radius={[4, 4, 0, 0]} name="Sessions" />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

// Confirm rate pie
export function ConfirmPie({ sessions }) {
  const confirmed = sessions.filter((s) => s.confirmed).length;
  const total = sessions.length || 1;
  const data = [
    { name: 'Confirmed', value: confirmed },
    { name: 'Pending', value: total - confirmed },
  ];
  const COLORS = [GREEN, '#2a2a40'];

  return (
    <div className="chart-card">
      <div className="chart-title">Confirmation Rate</div>
      <ResponsiveContainer width="100%" height={200}>
        <PieChart>
          <Pie
            data={data}
            cx="50%"
            cy="50%"
            innerRadius={55}
            outerRadius={80}
            paddingAngle={4}
            dataKey="value"
          >
            {data.map((_, i) => <Cell key={i} fill={COLORS[i]} />)}
          </Pie>
          <Tooltip content={<CustomTooltip />} />
          <Legend wrapperStyle={{ fontSize: 12, color: 'var(--text-muted)' }} />
        </PieChart>
      </ResponsiveContainer>
    </div>
  );
}
