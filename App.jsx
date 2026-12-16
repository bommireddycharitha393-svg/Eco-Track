import React, { useEffect, useState } from 'react';
import {
  Leaf,
  Car,
  Utensils,
  Zap,
  Sparkles,
  Award,
  Flame,
  Trash2,
  Settings,
  PlusCircle,
  BarChart3,
} from 'lucide-react';
import { api } from './api';

const CATEGORY_META = {
  transportation: { label: 'Transportation', icon: Car, color: 'bg-sky-500' },
  food: { label: 'Food', icon: Utensils, color: 'bg-amber-500' },
  energy: { label: 'Household Energy', icon: Zap, color: 'bg-emerald-500' },
};

export default function App() {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [dashboard, setDashboard] = useState(null);
  const [activities, setActivities] = useState({});
  const [logs, setLogs] = useState([]);
  const [recs, setRecs] = useState({ source: '', recommendations: [] });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Habit logger form state
  const [category, setCategory] = useState('transportation');
  const [activityType, setActivityType] = useState('car_petrol');
  const [amount, setAmount] = useState('');
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [submitting, setSubmitting] = useState(false);

  // Profile form state
  const [profileName, setProfileName] = useState('');
  const [budgetInput, setBudgetInput] = useState('15');
  const [profileMsg, setProfileMsg] = useState('');

  async function loadAll() {
    try {
      setError('');
      const [dashData, actData, logsData, recData] = await Promise.all([
        api.getDashboard(),
        api.getActivities(),
        api.getLogs(),
        api.getRecommendations(),
      ]);
      setDashboard(dashData);
      setActivities(actData);
      setLogs(logsData.logs || []);
      setRecs(recData);
      setProfileName(dashData.profile?.name || 'Eco Explorer');
      setBudgetInput(String(dashData.profile?.daily_budget_kg ?? 15));
    } catch (err) {
      setError(err.message || 'Failed to connect to EcoTrack backend.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadAll();
  }, []);

  useEffect(() => {
    const list = activities[category];
    if (list && list.length > 0) {
      setActivityType(list[0].id);
    }
  }, [category, activities]);

  async function handleLogSubmit(e) {
    e.preventDefault();
    if (!amount || Number(amount) <= 0) return;
    setSubmitting(true);
    try {
      await api.createLog({
        category,
        activity_type: activityType,
        amount: Number(amount),
        date,
      });
      setAmount('');
      await loadAll();
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDeleteLog(id) {
    try {
      await api.deleteLog(id);
      await loadAll();
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleProfileSave(e) {
    e.preventDefault();
    setProfileMsg('');
    try {
      await api.updateProfile({
        name: profileName,
        daily_budget_kg: Number(budgetInput),
      });
      setProfileMsg('Profile saved!');
      await loadAll();
    } catch (err) {
      setError(err.message);
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="text-center">
          <Leaf className="w-10 h-10 text-emerald-600 animate-bounce mx-auto mb-2" />
          <p className="text-slate-600 font-medium">Loading EcoTrack...</p>
        </div>
      </div>
    );
  }

  const budget = dashboard?.profile?.daily_budget_kg || 15;
  const todayCo2 = dashboard?.today_co2_kg || 0;
  const budgetPct = Math.min(100, Math.round((todayCo2 / budget) * 100));
  const overBudget = todayCo2 > budget;
  const totalCo2 = dashboard?.total_co2_kg || 0;

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Top Navigation */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-10">
        <div className="max-w-6xl mx-auto px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <div className="p-2 bg-emerald-100 rounded-xl">
              <Leaf className="w-6 h-6 text-emerald-600" />
            </div>
            <div>
              <h1 className="text-lg font-bold text-slate-900 leading-tight">EcoTrack</h1>
              <p className="text-xs text-slate-500">AI Carbon Footprint Monitor</p>
            </div>
          </div>

          <nav className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl">
            {[
              { id: 'dashboard', label: 'Dashboard', icon: BarChart3 },
              { id: 'log', label: 'Log Habit', icon: PlusCircle },
              { id: 'badges', label: 'Achievements', icon: Award },
              { id: 'settings', label: 'Settings', icon: Settings },
            ].map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium transition ${
                    active
                      ? 'bg-white text-emerald-700 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  <span className="hidden sm:inline">{tab.label}</span>
                </button>
              );
            })}
          </nav>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 py-6 space-y-6">
        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-xl text-sm">
            {error}
          </div>
        )}

        {/* DASHBOARD TAB */}
        {activeTab === 'dashboard' && (
          <>
            {/* Top Summary Cards */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {/* Daily Budget Gauge */}
              <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
                <div className="flex justify-between items-center mb-2">
                  <span className="text-sm font-medium text-slate-500">Today&apos;s Footprint</span>
                  <span
                    className={`text-xs font-semibold px-2 py-0.5 rounded-full ${
                      overBudget ? 'bg-red-100 text-red-700' : 'bg-emerald-100 text-emerald-700'
                    }`}
                  >
                    {overBudget ? 'Over Budget' : 'On Track'}
                  </span>
                </div>
                <div className="text-3xl font-bold text-slate-900">
                  {todayCo2} <span className="text-base font-normal text-slate-500">kg CO₂e</span>
                </div>
                <div className="mt-3 w-full bg-slate-100 rounded-full h-2.5 overflow-hidden">
                  <div
                    className={`h-2.5 rounded-full transition-all ${
                      overBudget ? 'bg-red-500' : 'bg-emerald-500'
                    }`}
                    style={{ width: `${budgetPct}%` }}
                  />
                </div>
                <p className="text-xs text-slate-500 mt-2">
                  Daily budget: {budget} kg CO₂e ({budgetPct}% used)
                </p>
              </div>

              {/* Total & Streak */}
              <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex flex-col justify-between">
                <div>
                  <span className="text-sm font-medium text-slate-500">Total Tracked</span>
                  <div className="text-3xl font-bold text-slate-900 mt-1">
                    {totalCo2} <span className="text-base font-normal text-slate-500">kg CO₂e</span>
                  </div>
                </div>
                <div className="flex items-center gap-2 mt-4 pt-3 border-t border-slate-100">
                  <Flame className="w-5 h-5 text-orange-500" />
                  <span className="text-sm font-semibold text-slate-800">
                    {dashboard?.streak || 0}-day logging streak
                  </span>
                </div>
              </div>

              {/* Category Breakdown */}
              <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
                <span className="text-sm font-medium text-slate-500">By Category</span>
                <div className="mt-3 space-y-2.5">
                  {Object.entries(CATEGORY_META).map(([key, meta]) => {
                    const val = dashboard?.by_category?.[key] || 0;
                    const pct = totalCo2 > 0 ? Math.round((val / totalCo2) * 100) : 0;
                    return (
                      <div key={key}>
                        <div className="flex justify-between text-xs font-medium text-slate-700 mb-1">
                          <span>{meta.label}</span>
                          <span>{val} kg ({pct}%)</span>
                        </div>
                        <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
                          <div className={`${meta.color} h-2 rounded-full`} style={{ width: `${pct}%` }} />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Historical Trend */}
            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
              <h2 className="text-base font-semibold text-slate-900 mb-3">Historical Emission Trend</h2>
              {dashboard?.history?.length > 0 ? (
                <div className="flex items-end gap-2 h-36 pt-4 overflow-x-auto">
                  {dashboard.history.map((item) => {
                    const maxVal = Math.max(...dashboard.history.map((h) => h.co2_kg), budget, 1);
                    const heightPct = Math.max(8, Math.round((item.co2_kg / maxVal) * 100));
                    return (
                      <div key={item.date} className="flex flex-col items-center min-w-[48px] flex-1">
                        <span className="text-[10px] text-slate-500 mb-1">{item.co2_kg}</span>
                        <div
                          className={`w-full max-w-[32px] rounded-t-md ${
                            item.co2_kg > budget ? 'bg-red-400' : 'bg-emerald-500'
                          }`}
                          style={{ height: `${heightPct}%` }}
                        />
                        <span className="text-[10px] text-slate-500 mt-1">{item.date.slice(5)}</span>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <p className="text-sm text-slate-500">Log your first activity to see emission trends.</p>
              )}
            </div>

            {/* AI Recommendations */}
            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <Sparkles className="w-5 h-5 text-emerald-600" />
                  <h2 className="text-base font-semibold text-slate-900">AI Eco Recommendations</h2>
                </div>
                <span className="text-xs text-slate-400">
                  Source: {recs.source === 'groq_llm' ? 'Groq LLM' : 'Smart Coach'}
                </span>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {(recs.recommendations || []).map((rec, idx) => (
                  <div key={idx} className="p-4 rounded-xl bg-emerald-50/60 border border-emerald-100">
                    <div className="flex justify-between items-start gap-2 mb-1">
                      <span className="text-xs font-semibold uppercase tracking-wide text-emerald-700">
                        {rec.category}
                      </span>
                      <span className="text-xs font-bold text-emerald-800 bg-emerald-100 px-2 py-0.5 rounded-full">
                        -{rec.impact_kg} kg
                      </span>
                    </div>
                    <h3 className="font-semibold text-slate-900 text-sm mb-1">{rec.title}</h3>
                    <p className="text-xs text-slate-600">{rec.tip}</p>
                  </div>
                ))}
              </div>
            </div>
          </>
        )}

        {/* LOG HABIT TAB */}
        {activeTab === 'log' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <form
              onSubmit={handleLogSubmit}
              className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4"
            >
              <h2 className="text-lg font-semibold text-slate-900">Log Daily Activity</h2>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Category</label>
                <div className="grid grid-cols-3 gap-2">
                  {Object.entries(CATEGORY_META).map(([key, meta]) => {
                    const Icon = meta.icon;
                    return (
                      <button
                        type="button"
                        key={key}
                        onClick={() => setCategory(key)}
                        className={`flex flex-col items-center gap-1 p-3 rounded-xl border text-xs font-medium transition ${
                          category === key
                            ? 'border-emerald-500 bg-emerald-50 text-emerald-700'
                            : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                        }`}
                      >
                        <Icon className="w-5 h-5" />
                        {meta.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Activity</label>
                <select
                  value={activityType}
                  onChange={(e) => setActivityType(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                >
                  {(activities[category] || []).map((act) => (
                    <option key={act.id} value={act.id}>
                      {act.label} ({act.unit})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Amount</label>
                  <input
                    type="number"
                    step="0.1"
                    min="0.1"
                    required
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    placeholder="e.g. 12"
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Date</label>
                  <input
                    type="date"
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-semibold py-2.5 rounded-xl transition disabled:opacity-50"
              >
                {submitting ? 'Calculating & Saving...' : 'Add Activity Log'}
              </button>
            </form>

            {/* Recent Logs */}
            <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
              <h2 className="text-lg font-semibold text-slate-900 mb-4">Recent Activity Logs</h2>
              {logs.length === 0 ? (
                <p className="text-sm text-slate-500">No activities logged yet.</p>
              ) : (
                <div className="space-y-2.5 max-h-96 overflow-y-auto pr-1">
                  {logs.map((log) => (
                    <div
                      key={log.id}
                      className="flex items-center justify-between p-3 rounded-xl bg-slate-50 border border-slate-100"
                    >
                      <div>
                        <p className="text-sm font-medium text-slate-800 capitalize">
                          {log.category} · {log.activity_type.replace('_', ' ')}
                        </p>
                        <p className="text-xs text-slate-500">
                          {log.date} · Amount: {log.amount}
                        </p>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="text-sm font-bold text-slate-900">{log.co2_kg} kg</span>
                        <button
                          onClick={() => handleDeleteLog(log.id)}
                          className="text-slate-400 hover:text-red-600 transition"
                          title="Delete log"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* ACHIEVEMENTS TAB */}
        {activeTab === 'badges' && (
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
            <h2 className="text-lg font-semibold text-slate-900 mb-4">Sustainability Badges</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
              {(dashboard?.badges || []).map((badge) => (
                <div
                  key={badge.id}
                  className={`p-4 rounded-xl border transition ${
                    badge.unlocked
                      ? 'bg-emerald-50 border-emerald-200'
                      : 'bg-slate-50 border-slate-200 opacity-60'
                  }`}
                >
                  <div className="text-3xl mb-2">{badge.icon}</div>
                  <h3 className="font-semibold text-slate-900 text-sm">{badge.name}</h3>
                  <p className="text-xs text-slate-600 mt-1">{badge.description}</p>
                  <span
                    className={`inline-block mt-3 text-[11px] font-semibold px-2 py-0.5 rounded-full ${
                      badge.unlocked
                        ? 'bg-emerald-200 text-emerald-800'
                        : 'bg-slate-200 text-slate-600'
                    }`}
                  >
                    {badge.unlocked ? 'Unlocked' : 'Locked'}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* SETTINGS TAB */}
        {activeTab === 'settings' && (
          <form
            onSubmit={handleProfileSave}
            className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm max-w-lg space-y-4"
          >
            <h2 className="text-lg font-semibold text-slate-900">Profile & Carbon Budget</h2>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Display Name</label>
              <input
                type="text"
                value={profileName}
                onChange={(e) => setProfileName(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Daily Carbon Budget (kg CO₂e)
              </label>
              <input
                type="number"
                step="0.5"
                min="1"
                value={budgetInput}
                onChange={(e) => setBudgetInput(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            {profileMsg && <p className="text-sm text-emerald-600 font-medium">{profileMsg}</p>}
            <button
              type="submit"
              className="bg-emerald-600 hover:bg-emerald-700 text-white font-semibold px-5 py-2.5 rounded-xl transition"
            >
              Save Settings
            </button>
          </form>
        )}
      </main>
    </div>
  );
}
