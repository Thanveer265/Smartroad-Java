import { useState, useEffect } from 'react';
import PageWrapper from '../components/layout/PageWrapper';
import GlassCard from '../components/common/GlassCard';
import { dashboardService } from '../services/dashboardService';
import { Award, ShieldAlert, CheckCircle2, TrendingUp } from 'lucide-react';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  ArcElement,
  Title,
  Tooltip,
  Legend,
} from 'chart.js';
import { Line, Doughnut, Bar } from 'react-chartjs-2';

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  ArcElement,
  Title,
  Tooltip,
  Legend
);

export default function Analytics() {
  const [summary, setSummary] = useState(null);
  const [monthlyTrend, setMonthlyTrend] = useState([]);
  const [severityDist, setSeverityDist] = useState([]);
  const [wardComp, setWardComp] = useState([]);
  const [leaderboard, setLeaderboard] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      try {
        const [sum, trend, severity, ward, top] = await Promise.all([
          dashboardService.getAnalyticsSummary(),
          dashboardService.getAnalyticsMonthly(12),
          dashboardService.getSeverityDistribution(),
          dashboardService.getWardComparison(),
          dashboardService.getTopCitizens(5),
        ]);
        setSummary(sum);
        setMonthlyTrend(trend);
        setSeverityDist(severity);
        setWardComp(ward);
        setLeaderboard(top);
      } catch (error) {
        console.error('Failed to load analytics:', error);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  // 1. Monthly Trend Data Setup
  const trendData = {
    labels: monthlyTrend.map((d) => d.label),
    datasets: [
      {
        label: 'Incidents Logged',
        data: monthlyTrend.map((d) => d.value),
        borderColor: '#8CB066',
        backgroundColor: 'rgba(140, 176, 102, 0.1)',
        tension: 0.4,
        fill: true,
      },
    ],
  };

  // 2. Severity Doughnut Setup
  const severityColors = {
    Critical: '#ECD6AD',
    Moderate: '#62823F',
    Minor: '#8CB066',
    CRITICAL: '#ECD6AD',
    MODERATE: '#62823F',
    MINOR: '#8CB066',
  };
  const doughnutData = {
    labels: severityDist.map((d) => d.label),
    datasets: [
      {
        data: severityDist.map((d) => d.value),
        backgroundColor: severityDist.map((d) => severityColors[d.label] || '#62823F'),
        borderColor: 'rgba(22, 27, 39, 0.8)',
        borderWidth: 2,
      },
    ],
  };

  // 3. Ward Comparison Setup
  const barData = {
    labels: wardComp.map((d) => d.label),
    datasets: [
      {
        label: 'Incident Volume',
        data: wardComp.map((d) => d.value),
        backgroundColor: 'rgba(98, 130, 63, 0.75)',
        borderColor: '#62823F',
        borderWidth: 1,
        borderRadius: 6,
      },
    ],
  };

  // General Chart Options matching Dark Glassmorphic Design
  const chartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        labels: { color: '#A9B8A5', font: { family: 'Inter', size: 11 } },
      },
    },
    scales: {
      x: {
        grid: { color: 'rgba(255, 255, 255, 0.03)' },
        ticks: { color: '#A9B8A5', font: { family: 'Inter', size: 10 } },
      },
      y: {
        grid: { color: 'rgba(255, 255, 255, 0.03)' },
        ticks: { color: '#A9B8A5', font: { family: 'Inter', size: 10 } },
      },
    },
  };

  if (loading) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '80vh' }}>
        <div style={{
          width: 48,
          height: 48,
          border: '3px solid rgba(140, 176, 102, 0.2)',
          borderTopColor: '#8CB066',
          borderRadius: '50%',
          animation: 'spin 1s linear infinite'
        }} />
      </div>
    );
  }

  return (
    <PageWrapper title="System Analytics">
      <div className="page-header">
        <div>
          <h1 className="page-title">Analytics Dashboard</h1>
          <p className="page-subtitle">Aggregate data metrics and gamification scores.</p>
        </div>
      </div>

      {/* Analytics Summary Row */}
      <div className="grid grid-3" style={{ marginBottom: 24 }}>
        <GlassCard style={{ display: 'flex', alignItems: 'center', gap: 20 }}>
          <div style={{ padding: 12, borderRadius: 12, background: 'rgba(140, 176, 102, 0.1)', color: '#8CB066' }}>
            <CheckCircle2 size={24} aria-hidden="true" />
          </div>
          <div>
            <div style={{ fontSize: 13, color: '#A9B8A5' }}>Resolution Success Rate</div>
            <div style={{ fontSize: 24, fontWeight: 800, color: '#8CB066' }}>{summary?.successRate}%</div>
            <div style={{ fontSize: 11, color: '#738370' }}>
              {summary?.totalRepaired} of {summary?.totalReports} resolved
            </div>
          </div>
        </GlassCard>

        <GlassCard style={{ display: 'flex', alignItems: 'center', gap: 20 }}>
          <div style={{ padding: 12, borderRadius: 12, background: 'rgba(236, 214, 173, 0.1)', color: '#ECD6AD' }}>
            <ShieldAlert size={24} aria-hidden="true" />
          </div>
          <div>
            <div style={{ fontSize: 13, color: '#A9B8A5' }}>Highest Incident Zone</div>
            <div style={{ fontSize: 20, fontWeight: 800, color: '#ECD6AD' }} className="truncate">
              {summary?.worstWard}
            </div>
            <div style={{ fontSize: 11, color: '#738370' }}>Requires resource redirection</div>
          </div>
        </GlassCard>

        <GlassCard style={{ display: 'flex', alignItems: 'center', gap: 20 }}>
          <div style={{ padding: 12, borderRadius: 12, background: 'rgba(98, 130, 63, 0.1)', color: '#62823F' }}>
            <Award size={24} aria-hidden="true" />
          </div>
          <div>
            <div style={{ fontSize: 13, color: '#A9B8A5' }}>Top Active Citizen</div>
            <div style={{ fontSize: 20, fontWeight: 800, color: '#62823F' }} className="truncate">
              {summary?.mostActiveCitizen}
            </div>
            <div style={{ fontSize: 11, color: '#738370' }}>Max citizen points earned</div>
          </div>
        </GlassCard>
      </div>

      {/* Row 2: Charts */}
      <div className="grid grid-2" style={{ marginBottom: 24 }}>
        {/* Monthly Trend */}
        <GlassCard style={{ height: 320, display: 'flex', flexDirection: 'column' }}>
          <h3 style={{ fontSize: 15, fontWeight: 700, marginBottom: 16 }}>Monthly Incident Load</h3>
          <div style={{ flex: 1, position: 'relative' }}>
            <Line data={trendData} options={chartOptions} />
          </div>
        </GlassCard>

        {/* Severity Doughnut */}
        <GlassCard style={{ height: 320, display: 'flex', flexDirection: 'column' }}>
          <h3 style={{ fontSize: 15, fontWeight: 700, marginBottom: 16 }}>Severity Classification Share</h3>
          <div style={{ flex: 1, position: 'relative' }}>
            <Doughnut
              data={doughnutData}
              options={{
                ...chartOptions,
                plugins: {
                  ...chartOptions.plugins,
                  legend: {
                    position: 'right',
                    labels: { color: '#A9B8A5', boxWidth: 12, font: { family: 'Inter' } },
                  },
                },
              }}
            />
          </div>
        </GlassCard>
      </div>

      {/* Row 3: Wards vs Leaderboard */}
      <div className="grid grid-60-40">
        {/* Ward incident volumes */}
        <GlassCard style={{ height: 340, display: 'flex', flexDirection: 'column' }}>
          <h3 style={{ fontSize: 15, fontWeight: 700, marginBottom: 16 }}>Incident Volumes across Municipal Wards</h3>
          <div style={{ flex: 1, position: 'relative' }}>
            <Bar data={barData} options={chartOptions} />
          </div>
        </GlassCard>

        {/* Citizen Leaderboard */}
        <GlassCard style={{ height: 340, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
          <h3 style={{ fontSize: 15, fontWeight: 700, marginBottom: 16, display: 'flex', alignItems: 'center', gap: 8 }}>
            <Award size={18} color="#ECD6AD" aria-hidden="true" /> Citizen Leaderboard
          </h3>
          <div style={{ flex: 1, overflowY: 'auto' }}>
            <table className="data-table">
              <thead>
                <tr>
                  <th>Rank</th>
                  <th>Name</th>
                  <th>Submitted</th>
                  <th>Points</th>
                </tr>
              </thead>
              <tbody>
                {leaderboard.map((c) => (
                  <tr key={c.rank}>
                    <td style={{ fontWeight: 700, color: c.rank === 1 ? '#ECD6AD' : c.rank === 2 ? '#8CB066' : '#62823F' }}>
                      #{c.rank}
                    </td>
                    <td style={{ fontWeight: 600 }}>{c.name}</td>
                    <td>{c.reportsSubmitted} Potholes</td>
                    <td style={{ fontWeight: 700, color: '#8CB066' }}>{c.points} XP</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </GlassCard>
      </div>
    </PageWrapper>
  );
}
