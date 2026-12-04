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
  Save,
  Check,
  Shield,
  Activity
} from 'lucide-react';

export const ProfileSettings = () => {
  const { user, refreshUser } = useAuth();
  const [activeTab, setActiveTab] = useState('profile'); // 'profile' | 'training' | 'nutrition'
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
      if (refreshUser) await refreshUser();
      setStatusMessage({ text: 'Settings updated successfully.', type: 'success' });
      setTimeout(() => setStatusMessage({ text: '', type: 'success' }), 3500);
    } catch (err) {
      setStatusMessage({ text: 'Failed to update settings. Please retry.', type: 'error' });
    } finally {
      setSaving(false);
    }
  };

  const handleRegeneratePlans = async () => {
    setRegenerating(true);
    setStatusMessage({ text: '', type: 'success' });
    try {
      await Promise.all([
        trainingAPI.generatePlan(),
        nutritionAPI.generateMealPlan(),
        forgeChatAPI.reindex(),
      ]);
      setStatusMessage({
        text: 'Training splits & nutritional baselines regenerated.',
        type: 'success',
      });
      setTimeout(() => setStatusMessage({ text: '', type: 'success' }), 3500);
    } catch (err) {
      setStatusMessage({ text: 'Failed to regenerate plans.', type: 'error' });
    } finally {
      setRegenerating(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-[50vh] flex items-center justify-center font-sans">
        <div className="animate-spin w-6 h-6 border-2 border-[#171513] border-t-transparent rounded-full" />
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-4xl mx-auto font-sans">
      {/* Top Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#e6dfd3]">
        <div>
          <h1 className="text-xl font-extrabold text-[#171513]">Account Settings</h1>
          <p className="text-xs text-[#70685e] italic">
            Configure physiological baselines, split architecture, and dietary targets.
          </p>
        </div>

        <button
          type="button"
          onClick={handleRegeneratePlans}
          disabled={regenerating}
          className="py-2.5 px-4 rounded-xl bg-[#ffffff] border border-[#e6dfd3] hover:border-[#171513] text-[#171513] font-bold text-xs flex items-center justify-center gap-2 cursor-pointer active:scale-[0.98] transition-all duration-150 disabled:opacity-50 shadow-2xs"
        >
          <RefreshCw className={`w-3.5 h-3.5 text-[#c29d59] ${regenerating ? 'animate-spin' : ''}`} />
          <span>Regenerate Splits & Meals</span>
        </button>
      </div>

      {statusMessage.text && (
        <div
          className={`p-3 rounded-xl text-xs font-bold flex items-center gap-2 border ${
            statusMessage.type === 'success'
              ? 'bg-[#f5f0e6] border-[#c29d59] text-[#171513]'
              : 'bg-[#fef2f2] border-[#f87171] text-[#991b1b]'
          }`}
        >
          {statusMessage.type === 'success' ? (
            <CheckCircle2 className="w-4 h-4 text-[#c29d59] shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 text-[#ef4444] shrink-0" />
          )}
          <span>{statusMessage.text}</span>
        </div>
      )}

      {/* Instant Tab Switching Bar */}
      <div className="flex items-center gap-2 p-1.5 rounded-2xl bg-[#f5f0e6] border border-[#e6dfd3]">
        {[
          { id: 'profile', label: 'Personal & Vitals', icon: User },
          { id: 'training', label: 'Training & Splits', icon: Dumbbell },
          { id: 'nutrition', label: 'Diet & Budget', icon: UtensilsCrossed },
        ].map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`flex-1 py-2 px-3 rounded-xl text-xs font-extrabold flex items-center justify-center gap-2 cursor-pointer transition-all duration-150 active:scale-[0.98] ${
                isActive
                  ? 'bg-[#171513] text-[#fbfaf8] shadow-xs'
                  : 'text-[#70685e] hover:text-[#171513]'
              }`}
            >
              <Icon className={`w-3.5 h-3.5 ${isActive ? 'text-[#c29d59]' : ''}`} />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      <form onSubmit={handleSaveAll} className="space-y-6">
        {/* TAB 1: Personal Details */}
        {activeTab === 'profile' && (
          <div className="p-6 rounded-2xl bg-[#ffffff] border border-[#e6dfd3] shadow-xs space-y-4">
            <div>
              <h2 className="text-sm font-extrabold text-[#171513]">Personal Identity & Dimensions</h2>
              <p className="text-[11px] text-[#70685e] italic">Update your metabolic and biometric measurements.</p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
              <div>
                <label className="text-[10px] font-extrabold uppercase text-[#70685e] block mb-1">Full Name</label>
                <input
                  type="text"
                  value={profile?.full_name || ''}
                  onChange={(e) => setProfile({ ...profile, full_name: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-[#fbfaf8] border border-[#e6dfd3] text-xs font-bold text-[#171513] focus:outline-none focus:border-[#171513]"
                />
              </div>

              <div>
                <label className="text-[10px] font-extrabold uppercase text-[#70685e] block mb-1">Age</label>
                <input
                  type="number"
                  value={profile?.age || 25}
                  onChange={(e) => setProfile({ ...profile, age: parseInt(e.target.value) || 20 })}
                  className="w-full px-3 py-2 rounded-xl bg-[#fbfaf8] border border-[#e6dfd3] text-xs font-bold text-[#171513] focus:outline-none focus:border-[#171513]"
                />
              </div>

              <div>
                <label className="text-[10px] font-extrabold uppercase text-[#70685e] block mb-1">Biological Sex</label>
                <select
                  value={profile?.sex || 'male'}
                  onChange={(e) => setProfile({ ...profile, sex: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-[#fbfaf8] border border-[#e6dfd3] text-xs font-bold text-[#171513] focus:outline-none focus:border-[#171513]"
                >
                  <option value="male">Male</option>
                  <option value="female">Female</option>
                  <option value="other">Other</option>
                </select>
              </div>

              <div>
                <label className="text-[10px] font-extrabold uppercase text-[#70685e] block mb-1">Height (cm)</label>
                <input
                  type="number"
                  step="0.5"
                  value={profile?.height || 175}
                  onChange={(e) => setProfile({ ...profile, height: parseFloat(e.target.value) || 170 })}
                  className="w-full px-3 py-2 rounded-xl bg-[#fbfaf8] border border-[#e6dfd3] text-xs font-bold text-[#171513] focus:outline-none focus:border-[#171513]"
                />
              </div>

              <div>
                <label className="text-[10px] font-extrabold uppercase text-[#70685e] block mb-1">Weight (kg)</label>
                <input
                  type="number"
                  step="0.1"
                  value={profile?.weight || 75}
                  onChange={(e) => setProfile({ ...profile, weight: parseFloat(e.target.value) || 70 })}
                  className="w-full px-3 py-2 rounded-xl bg-[#fbfaf8] border border-[#e6dfd3] text-xs font-bold text-[#171513] focus:outline-none focus:border-[#171513]"
                />
              </div>

              <div>
                <label className="text-[10px] font-extrabold uppercase text-[#70685e] block mb-1">Activity Level</label>
                <select
                  value={profile?.activity_level || 'moderate'}
                  onChange={(e) => setProfile({ ...profile, activity_level: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-[#fbfaf8] border border-[#e6dfd3] text-xs font-bold text-[#171513] focus:outline-none focus:border-[#171513]"
                >
                  <option value="sedentary">Sedentary (desk job)</option>
                  <option value="light">Lightly Active (1-2x/wk)</option>
                  <option value="moderate">Moderately Active (3-5x/wk)</option>
                  <option value="very_active">Very Active (6-7x/wk)</option>
                  <option value="extra_active">Extremely Active (Athletic)</option>
                </select>
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: Training Parameters */}
        {activeTab === 'training' && (
          <div className="p-6 rounded-2xl bg-[#ffffff] border border-[#e6dfd3] shadow-xs space-y-4">
            <div>
              <h2 className="text-sm font-extrabold text-[#171513]">Training Schedule & Restrictions</h2>
              <p className="text-[11px] text-[#70685e] italic">Configure weekly frequency, session duration, and limitations.</p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
              <div>
                <label className="text-[10px] font-extrabold uppercase text-[#70685e] block mb-1">Split Architecture</label>
                <select
                  value={trainingProfile?.split_type || 'ppl'}
                  onChange={(e) => setTrainingProfile({ ...trainingProfile, split_type: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-[#fbfaf8] border border-[#e6dfd3] text-xs font-bold text-[#171513] focus:outline-none focus:border-[#171513]"
                >
                  <option value="ppl">Push / Pull / Legs (PPL)</option>
                  <option value="double_muscle">Two Muscles / Day (Chest & Tri, Back & Bi)</option>
                  <option value="single_muscle">Single Muscle / Day (Bro Split)</option>
                </select>
              </div>

              <div>
                <label className="text-[10px] font-extrabold uppercase text-[#70685e] block mb-1">Days Per Week</label>
                <select
                  value={trainingProfile?.available_days || 6}
                  onChange={(e) => setTrainingProfile({ ...trainingProfile, available_days: parseInt(e.target.value) })}
                  className="w-full px-3 py-2 rounded-xl bg-[#fbfaf8] border border-[#e6dfd3] text-xs font-bold text-[#171513] focus:outline-none focus:border-[#171513]"
                >
                  <option value="6">6 Days (Recommended Split)</option>
                  <option value="5">5 Days</option>
                  <option value="4">4 Days</option>
                  <option value="3">3 Days</option>
                </select>
              </div>

              <div>
                <label className="text-[10px] font-extrabold uppercase text-[#70685e] block mb-1">Session Target (min)</label>
                <select
                  value={trainingProfile?.workout_duration || 60}
                  onChange={(e) => setTrainingProfile({ ...trainingProfile, workout_duration: parseInt(e.target.value) })}
                  className="w-full px-3 py-2 rounded-xl bg-[#fbfaf8] border border-[#e6dfd3] text-xs font-bold text-[#171513] focus:outline-none focus:border-[#171513]"
                >
                  <option value="45">45 minutes</option>
                  <option value="60">60 minutes</option>
                  <option value="75">75 minutes</option>
                  <option value="90">90 minutes</option>
                </select>
              </div>

              <div>
                <label className="text-[10px] font-extrabold uppercase text-[#70685e] block mb-1">Experience</label>
                <select
                  value={trainingProfile?.experience || 'intermediate'}
                  onChange={(e) => setTrainingProfile({ ...trainingProfile, experience: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-[#fbfaf8] border border-[#e6dfd3] text-xs font-bold text-[#171513] focus:outline-none focus:border-[#171513]"
                >
                  <option value="beginner">Beginner (&lt; 1 yr)</option>
                  <option value="intermediate">Intermediate (1-3 yrs)</option>
                  <option value="advanced">Advanced (3+ yrs)</option>
                </select>
              </div>

              <div className="sm:col-span-3">
                <label className="text-[10px] font-extrabold uppercase text-[#70685e] block mb-1">Injuries & Limitations</label>
                <input
                  type="text"
                  placeholder="e.g. Lower back stiffness, left shoulder impingement (or leave blank)"
                  value={trainingProfile?.injuries_limitations || ''}
                  onChange={(e) => setTrainingProfile({ ...trainingProfile, injuries_limitations: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-[#fbfaf8] border border-[#e6dfd3] text-xs font-bold text-[#171513] focus:outline-none focus:border-[#171513]"
                />
              </div>
            </div>
          </div>
        )}

        {/* TAB 3: Nutrition Parameters */}
        {activeTab === 'nutrition' && (
          <div className="p-6 rounded-2xl bg-[#ffffff] border border-[#e6dfd3] shadow-xs space-y-4">
            <div>
              <h2 className="text-sm font-extrabold text-[#171513]">Dietary Approach & Budget</h2>
              <p className="text-[11px] text-[#70685e] italic">Specify meal preferences and daily grocery targets.</p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
              <div>
                <label className="text-[10px] font-extrabold uppercase text-[#70685e] block mb-1">Diet Type</label>
                <select
                  value={nutritionProfile?.diet_type || 'non_vegetarian'}
                  onChange={(e) => setNutritionProfile({ ...nutritionProfile, diet_type: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-[#fbfaf8] border border-[#e6dfd3] text-xs font-bold text-[#171513] focus:outline-none focus:border-[#171513]"
                >
                  <option value="non_vegetarian">Non-Vegetarian</option>
                  <option value="eggetarian">Eggetarian</option>
                  <option value="vegetarian">Vegetarian</option>
                  <option value="vegan">Vegan</option>
                </select>
              </div>

              <div>
                <label className="text-[10px] font-extrabold uppercase text-[#70685e] block mb-1">Daily Budget (₹ / $)</label>
                <input
                  type="number"
                  value={nutritionProfile?.budget_amount || 350}
                  onChange={(e) => setNutritionProfile({ ...nutritionProfile, budget_amount: parseFloat(e.target.value) || 300 })}
                  className="w-full px-3 py-2 rounded-xl bg-[#fbfaf8] border border-[#e6dfd3] text-xs font-bold text-[#171513] focus:outline-none focus:border-[#171513]"
                />
              </div>

              <div>
                <label className="text-[10px] font-extrabold uppercase text-[#70685e] block mb-1">Meals Per Day</label>
                <select
                  value={nutritionProfile?.meals_per_day || 4}
                  onChange={(e) => setNutritionProfile({ ...nutritionProfile, meals_per_day: parseInt(e.target.value) })}
                  className="w-full px-3 py-2 rounded-xl bg-[#fbfaf8] border border-[#e6dfd3] text-xs font-bold text-[#171513] focus:outline-none focus:border-[#171513]"
                >
                  <option value="3">3 Meals</option>
                  <option value="4">4 Meals</option>
                  <option value="5">5 Meals</option>
                </select>
              </div>
            </div>
          </div>
        )}

        {/* Save Bar */}
        <div className="flex items-center justify-end gap-3 pt-2">
          <button
            type="submit"
            disabled={saving}
            className="py-3 px-8 rounded-xl bg-[#171513] hover:bg-[#2b2724] text-[#fbfaf8] font-bold text-xs flex items-center gap-2 cursor-pointer active:scale-[0.98] transition-all duration-150 disabled:opacity-50 shadow-xs"
          >
            {saving ? (
              <span className="animate-spin w-4 h-4 border-2 border-[#fbfaf8] border-t-transparent rounded-full" />
            ) : (
              <>
                <Save className="w-3.5 h-3.5 text-[#c29d59]" />
                <span>Save Settings</span>
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
};
