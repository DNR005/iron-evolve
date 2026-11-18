import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { profileAPI, trainingAPI, nutritionAPI, forgeChatAPI } from '../api/client';
import {
  Settings,
  User,
  Dumbbell,
  UtensilsCrossed,
  RefreshCw,
  CheckCircle2,
  AlertCircle,
  Database,
  Shield,
  Save
} from 'lucide-react';

export const ProfileSettings = () => {
  const { user, refreshUser } = useAuth();
  const [profile, setProfile] = useState(null);
  const [trainingProfile, setTrainingProfile] = useState(null);
  const [nutritionProfile, setNutritionProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [regenerating, setRegenerating] = useState(false);
  const [statusMessage, setStatusMessage] = useState({ text: '', type: 'success' });

  const loadAll = async () => {
    try {
      setLoading(true);
      const [pRes, tpRes, npRes] = await Promise.all([
        profileAPI.getProfile(),
        trainingAPI.getProfile(),
        nutritionAPI.getProfile(),
      ]);
      setProfile(pRes.data);
      setTrainingProfile(tpRes.data);
      setNutritionProfile(npRes.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const handleSaveAll = async (e) => {
    e.preventDefault();
    setSaving(true);
    setStatusMessage({ text: '', type: 'success' });
    try {
      await Promise.all([
        profileAPI.updateProfile(profile),
        trainingAPI.updateProfile(trainingProfile),
        nutritionAPI.updateProfile(nutritionProfile),
      ]);
      await refreshUser();
      setStatusMessage({ text: 'All settings and profiles saved successfully!', type: 'success' });
    } catch (err) {
      setStatusMessage({ text: 'Failed to update profile settings.', type: 'error' });
    } finally {
      setSaving(false);
    }
  };

  const handleRegeneratePlans = async () => {
    setRegenerating(true);
    setStatusMessage({ text: '', type: 'success' });
    try {
      await trainingAPI.generatePlan();
      await nutritionAPI.generateMealPlan();
      await forgeChatAPI.reindex();
      setStatusMessage({
        text: 'Workout split and nutrition targets regenerated to reflect updated preferences!',
        type: 'success',
      });
    } catch (err) {
      setStatusMessage({ text: 'Failed to regenerate plans.', type: 'error' });
    } finally {
      setRegenerating(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <div className="w-10 h-10 border-3 border-red-500 border-t-transparent rounded-full animate-spin" />
          <span className="text-xs font-mono uppercase tracking-wider text-zinc-400">Loading Settings...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      {/* Banner */}
      <div className="p-6 rounded-2xl bg-gradient-to-r from-[#121622] via-[#0f131d] to-[#0a0d15] border border-[#1e2638] flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-lg">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <Settings className="w-4 h-4 text-red-500" />
            <span className="text-xs font-mono uppercase tracking-wider text-red-400 font-bold">
              Account Architecture
            </span>
          </div>
          <h1 className="text-2xl font-bold font-mono text-white">Profile &amp; Settings</h1>
          <p className="text-xs text-zinc-400 mt-1">Configure your physiological parameters, training splits, and grocery budgets</p>
        </div>

        <button
          onClick={handleRegeneratePlans}
          disabled={regenerating}
          className="py-2.5 px-4 rounded-xl bg-purple-600 hover:bg-purple-500 text-white font-semibold text-xs flex items-center gap-2 shadow-lg shadow-purple-950/40 cursor-pointer disabled:opacity-50"
        >
          <RefreshCw className={`w-4 h-4 ${regenerating ? 'animate-spin' : ''}`} />
          <span>Regenerate Active Plans</span>
        </button>
      </div>

      {statusMessage.text && (
        <div className={`p-4 rounded-xl text-xs font-mono flex items-center gap-2.5 border ${
          statusMessage.type === 'success'
            ? 'bg-emerald-950/40 border-emerald-500/40 text-emerald-300'
            : 'bg-red-950/40 border-red-800/60 text-red-300'
        }`}>
          {statusMessage.type === 'success' ? <CheckCircle2 className="w-4 h-4" /> : <AlertCircle className="w-4 h-4" />}
          <span>{statusMessage.text}</span>
        </div>
      )}

      <form onSubmit={handleSaveAll} className="space-y-6">
        {/* Personal Details */}
        <div className="p-6 rounded-2xl bg-[#0e131d] border border-[#1e2638] shadow-lg">
          <h2 className="text-base font-bold font-mono text-white flex items-center gap-2 mb-4">
            <User className="w-4 h-4 text-red-500" /> Personal Identity
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="text-[11px] font-mono text-zinc-400 uppercase block mb-1">Full Name</label>
              <input
                type="text"
                value={profile?.full_name || ''}
                onChange={(e) => setProfile({ ...profile, full_name: e.target.value })}
                className="w-full px-3 py-2 rounded-lg bg-[#141a27] border border-[#232c42] text-white text-xs font-mono"
              />
            </div>
            <div>
              <label className="text-[11px] font-mono text-zinc-400 uppercase block mb-1">Age (Years)</label>
              <input
                type="number"
                value={profile?.age || 25}
                onChange={(e) => setProfile({ ...profile, age: parseInt(e.target.value) || 20 })}
                className="w-full px-3 py-2 rounded-lg bg-[#141a27] border border-[#232c42] text-white text-xs font-mono"
              />
            </div>
            <div>
              <label className="text-[11px] font-mono text-zinc-400 uppercase block mb-1">Biological Sex</label>
              <select
                value={profile?.sex || 'male'}
                onChange={(e) => setProfile({ ...profile, sex: e.target.value })}
                className="w-full px-3 py-2 rounded-lg bg-[#141a27] border border-[#232c42] text-white text-xs font-mono"
              >
                <option value="male">Male</option>
                <option value="female">Female</option>
                <option value="other">Other</option>
              </select>
            </div>
            <div>
              <label className="text-[11px] font-mono text-zinc-400 uppercase block mb-1">Height (cm)</label>
              <input
                type="number"
                step="0.5"
                value={profile?.height || 175}
                onChange={(e) => setProfile({ ...profile, height: parseFloat(e.target.value) || 170 })}
                className="w-full px-3 py-2 rounded-lg bg-[#141a27] border border-[#232c42] text-white text-xs font-mono"
              />
            </div>
            <div>
              <label className="text-[11px] font-mono text-zinc-400 uppercase block mb-1">Weight (kg)</label>
              <input
                type="number"
                step="0.1"
                value={profile?.weight || 75}
                onChange={(e) => setProfile({ ...profile, weight: parseFloat(e.target.value) || 70 })}
                className="w-full px-3 py-2 rounded-lg bg-[#141a27] border border-[#232c42] text-white text-xs font-mono"
              />
            </div>
            <div>
              <label className="text-[11px] font-mono text-zinc-400 uppercase block mb-1">Activity Level</label>
              <select
                value={profile?.activity_level || 'moderate'}
                onChange={(e) => setProfile({ ...profile, activity_level: e.target.value })}
                className="w-full px-3 py-2 rounded-lg bg-[#141a27] border border-[#232c42] text-white text-xs font-mono"
              >
                <option value="sedentary">Sedentary</option>
                <option value="light">Lightly Active</option>
                <option value="moderate">Moderately Active</option>
                <option value="very_active">Very Active</option>
                <option value="extra_active">Extremely Active</option>
              </select>
            </div>
          </div>
        </div>

        {/* Training Parameters */}
        <div className="p-6 rounded-2xl bg-[#0e131d] border border-[#1e2638] shadow-lg">
          <h2 className="text-base font-bold font-mono text-white flex items-center gap-2 mb-4">
            <Dumbbell className="w-4 h-4 text-red-500" /> Training Availability
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="text-[11px] font-mono text-zinc-400 uppercase block mb-1">Days Per Week</label>
              <select
                value={trainingProfile?.available_days || 4}
                onChange={(e) => setTrainingProfile({ ...trainingProfile, available_days: parseInt(e.target.value) })}
                className="w-full px-3 py-2 rounded-lg bg-[#141a27] border border-[#232c42] text-white text-xs font-mono"
              >
                <option value="2">2 Days (Full Body A/B)</option>
                <option value="3">3 Days (Full Body 3x)</option>
                <option value="4">4 Days (Upper / Lower)</option>
                <option value="5">5 Days (U/L + PPL)</option>
                <option value="6">6 Days (PPL x2)</option>
              </select>
            </div>
            <div>
              <label className="text-[11px] font-mono text-zinc-400 uppercase block mb-1">Target Duration (min)</label>
              <select
                value={trainingProfile?.workout_duration || 60}
                onChange={(e) => setTrainingProfile({ ...trainingProfile, workout_duration: parseInt(e.target.value) })}
                className="w-full px-3 py-2 rounded-lg bg-[#141a27] border border-[#232c42] text-white text-xs font-mono"
              >
                <option value="30">30 minutes</option>
                <option value="45">45 minutes</option>
                <option value="60">60 minutes</option>
                <option value="75">75 minutes</option>
                <option value="90">90 minutes</option>
              </select>
            </div>
            <div>
              <label className="text-[11px] font-mono text-zinc-400 uppercase block mb-1">Lifting Experience</label>
              <select
                value={trainingProfile?.experience || 'intermediate'}
                onChange={(e) => setTrainingProfile({ ...trainingProfile, experience: e.target.value })}
                className="w-full px-3 py-2 rounded-lg bg-[#141a27] border border-[#232c42] text-white text-xs font-mono"
              >
                <option value="beginner">Beginner</option>
                <option value="intermediate">Intermediate</option>
                <option value="advanced">Advanced</option>
              </select>
            </div>
            <div className="col-span-full">
              <label className="text-[11px] font-mono text-zinc-400 uppercase block mb-1">Injuries &amp; Limitations</label>
              <input
                type="text"
                placeholder="e.g. Lower back pain, shoulder impingement (leave blank if none)"
                value={trainingProfile?.injuries_limitations || ''}
                onChange={(e) => setTrainingProfile({ ...trainingProfile, injuries_limitations: e.target.value })}
                className="w-full px-3 py-2 rounded-lg bg-[#141a27] border border-[#232c42] text-white text-xs font-mono"
              />
            </div>
          </div>
        </div>

        {/* Nutrition Parameters */}
        <div className="p-6 rounded-2xl bg-[#0e131d] border border-[#1e2638] shadow-lg">
          <h2 className="text-base font-bold font-mono text-white flex items-center gap-2 mb-4">
            <UtensilsCrossed className="w-4 h-4 text-emerald-500" /> Dietary Preferences &amp; Budget
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="text-[11px] font-mono text-zinc-400 uppercase block mb-1">Diet Type</label>
              <select
                value={nutritionProfile?.diet_type || 'non_vegetarian'}
                onChange={(e) => setNutritionProfile({ ...nutritionProfile, diet_type: e.target.value })}
                className="w-full px-3 py-2 rounded-lg bg-[#141a27] border border-[#232c42] text-white text-xs font-mono"
              >
                <option value="non_vegetarian">Non-Vegetarian</option>
                <option value="eggetarian">Eggetarian</option>
                <option value="vegetarian">Vegetarian</option>
                <option value="vegan">Vegan</option>
              </select>
            </div>
            <div>
              <label className="text-[11px] font-mono text-zinc-400 uppercase block mb-1">Daily Budget (Amount)</label>
              <input
                type="number"
                value={nutritionProfile?.budget_amount || 350}
                onChange={(e) => setNutritionProfile({ ...nutritionProfile, budget_amount: parseFloat(e.target.value) || 300 })}
                className="w-full px-3 py-2 rounded-lg bg-[#141a27] border border-[#232c42] text-white text-xs font-mono"
              />
            </div>
            <div>
              <label className="text-[11px] font-mono text-zinc-400 uppercase block mb-1">Meals Per Day</label>
              <select
                value={nutritionProfile?.meals_per_day || 4}
                onChange={(e) => setNutritionProfile({ ...nutritionProfile, meals_per_day: parseInt(e.target.value) })}
                className="w-full px-3 py-2 rounded-lg bg-[#141a27] border border-[#232c42] text-white text-xs font-mono"
              >
                <option value="3">3 Meals</option>
                <option value="4">4 Meals</option>
                <option value="5">5 Meals</option>
              </select>
            </div>
          </div>
        </div>

        {/* Submit Button */}
        <div className="flex justify-end gap-3 pt-2">
          <button
            type="submit"
            disabled={saving}
            className="py-3 px-8 rounded-xl bg-red-600 hover:bg-red-500 text-white font-semibold text-xs flex items-center gap-2 shadow-lg shadow-red-950/40 cursor-pointer disabled:opacity-50"
          >
            {saving ? (
              <span className="animate-spin w-4 h-4 border-2 border-white border-t-transparent rounded-full" />
            ) : (
              <>
                <Save className="w-4 h-4" />
                <span>Save All Settings</span>
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
};
