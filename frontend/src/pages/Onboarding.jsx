import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import {
  profileAPI,
  inbodyAPI,
  goalsAPI,
  trainingAPI,
  nutritionAPI,
} from '../api/client';
import {
  User,
  FileText,
  Activity,
  Target,
  Dumbbell,
  UtensilsCrossed,
  Sparkles,
  ArrowRight,
  ArrowLeft,
  CheckCircle2,
  AlertCircle,
  Zap,
  Check,
  Calendar,
  Layers
} from 'lucide-react';

const STEPS = [
  { id: 1, name: 'Profile' },
  { id: 2, name: 'Metrics' },
  { id: 3, name: 'Analysis' },
  { id: 4, name: 'Goal' },
  { id: 5, name: 'Schedule' },
  { id: 6, name: 'Nutrition' },
  { id: 7, name: 'Preview' },
  { id: 8, name: 'Complete' },
];

export const Onboarding = () => {
  const { user, onboardingStep, updateOnboardingStatus, refreshUser, logout } = useAuth();
  const navigate = useNavigate();

  const [step, setStep] = useState(onboardingStep || 1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleResetToStep1 = async () => {
    try {
      await updateOnboardingStatus(1, false);
      setStep(1);
    } catch (e) {
      setStep(1);
    }
  };

  const handleSignOut = async () => {
    await logout();
    navigate('/login');
  };

  // Step 1: Profile State
  const [profileData, setProfileData] = useState({
    full_name: user?.full_name || '',
    age: 25,
    height: 175.0,
    weight: 75.0,
    sex: 'male',
    activity_level: 'moderate',
  });

  // Step 2 & 3: Metrics State
  const [inbodyParsed, setInbodyParsed] = useState({
    height: 175.0,
    weight: 75.0,
    bmi: 24.5,
    skeletal_muscle_mass: 34.0,
    body_fat_mass: 15.0,
    percent_body_fat: 20.0,
    visceral_fat_level: 6,
    basal_metabolic_rate: 1720,
  });

  // Step 4: Goal State
  const [selectedGoal, setSelectedGoal] = useState('recomposition');

  // Step 5: 6-Day Workout Split Choice (3 Types)
  const [splitChoice, setSplitChoice] = useState('ppl'); // 'ppl' | 'double_muscle' | 'single_muscle'
  const [experience, setExperience] = useState('intermediate');

  // Step 6: Nutrition Profile State
  const [nutritionData, setNutritionData] = useState({
    diet_type: 'non_vegetarian',
    target_calories: 2350,
    protein_g: 160,
  });

  // Step 7: Generated Plan
  const [generatedPlan, setGeneratedPlan] = useState(null);

  useEffect(() => {
    const init = async () => {
      try {
        const res = await profileAPI.getProfile();
        if (res.data) {
          setProfileData(prev => ({
            ...prev,
            age: res.data.age || prev.age,
            height: res.data.height || prev.height,
            weight: res.data.weight || prev.weight,
            sex: res.data.sex || prev.sex,
            activity_level: res.data.activity_level || prev.activity_level,
          }));
          if (res.data.onboarding_step) {
            setStep(res.data.onboarding_step);
          }
        }
      } catch (err) {
        // fallback
      }
    };
    init();
  }, []);

  const goToStep = async (nextStep) => {
    setError('');
    setStep(nextStep);
    await updateOnboardingStatus(nextStep, nextStep === 8);
  };

  // Step 1 Submission
  const handleSaveProfile = async () => {
    setLoading(true);
    try {
      await profileAPI.updateProfile(profileData);
      setInbodyParsed(prev => ({
        ...prev,
        weight: profileData.weight,
        height: profileData.height,
        bmi: +(profileData.weight / Math.pow(profileData.height / 100, 2)).toFixed(1),
      }));
      goToStep(2);
    } catch (err) {
      setError('Check profile entries.');
    } finally {
      setLoading(false);
    }
  };

  // Step 2 Submission (Metrics)
  const handleSaveMetrics = async () => {
    if (loading) return;
    setLoading(true);
    try {
      await inbodyAPI.saveManual({
        weight: parseFloat(inbodyParsed.weight) || 75.0,
        height: parseFloat(inbodyParsed.height) || 175.0,
        bmi: parseFloat(inbodyParsed.bmi) || 24.5,
        skeletal_muscle_mass: parseFloat(inbodyParsed.skeletal_muscle_mass) || 34.0,
        body_fat_mass: parseFloat(inbodyParsed.body_fat_mass) || 15.0,
        percent_body_fat: parseFloat(inbodyParsed.percent_body_fat) || 20.0,
        visceral_fat_level: parseInt(inbodyParsed.visceral_fat_level) || 6,
        basal_metabolic_rate: parseInt(inbodyParsed.basal_metabolic_rate) || 1720,
      });
    } catch (err) {
      console.warn('InBody save notice:', err);
    } finally {
      setLoading(false);
      goToStep(3);
    }
  };

  // Step 3 Submission (Analysis Review)
  const handleConfirmAnalysis = async () => {
    goToStep(4);
  };

  // Step 4 Submission (Goal)
  const handleSaveGoal = async () => {
    if (loading) return;
    setLoading(true);
    try {
      await goalsAPI.selectGoal({
        goal_type: selectedGoal,
      });
      goToStep(5);
    } catch (err) {
      console.warn('Goal selection auto-advancing:', err);
      goToStep(5);
    } finally {
      setLoading(false);
    }
  };

  // Step 5 Submission (6-Day Split Selection)
  const handleSaveTrainingSplit = async () => {
    setLoading(true);
    try {
      await trainingAPI.updateProfile({
        split_type: splitChoice,
        available_days: 6,
        experience: experience,
      });
      goToStep(6);
    } catch (err) {
      goToStep(6);
    } finally {
      setLoading(false);
    }
  };

  // Step 6 Submission (Nutrition) & Generation
  const handleSaveNutrition = async () => {
    setLoading(true);
    try {
      await nutritionAPI.updateProfile({
        diet_type: nutritionData.diet_type,
      });
      
      // Generate 6-Day Plan based on split choice
      const planRes = await trainingAPI.generatePlan({
        split_type: splitChoice,
        week_number: 1,
      });
      setGeneratedPlan(planRes.data);
      goToStep(7);
    } catch (err) {
      setError('Generation failed. Retrying...');
      goToStep(7);
    } finally {
      setLoading(false);
    }
  };

  // Step 7 Submission (Preview Confirmation)
  const handleConfirmPlan = async () => {
    goToStep(8);
  };

  // Step 8: Enter Command Center
  const handleFinishOnboarding = async () => {
    setLoading(true);
    try {
      await updateOnboardingStatus(8, true);
      await refreshUser();
      navigate('/');
    } catch (err) {
      navigate('/');
    }
  };

  return (
    <div className="min-h-screen bg-[#fbfaf8] text-[#171513] flex flex-col justify-between p-4 md:p-8 font-sans">
      {/* Top Header & Minimalist Linear Progress */}
      <div className="max-w-2xl mx-auto w-full mb-6">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <span className="text-xs uppercase tracking-widest text-[#171513] font-extrabold">
              Initialization
            </span>
            <span className="text-[#a8a29e]">/</span>
            <span className="text-xs text-[#70685e] font-bold">Step {step} of 8</span>
          </div>
          <div className="flex items-center gap-3">
            {step > 1 && (
              <button
                type="button"
                onClick={handleResetToStep1}
                className="text-[11px] font-bold text-[#70685e] hover:text-[#171513] underline cursor-pointer"
              >
                Restart from Step 1
              </button>
            )}
            <button
              type="button"
              onClick={handleSignOut}
              className="text-[11px] font-bold text-[#991b1b] hover:text-[#7f1d1d] cursor-pointer"
            >
              Sign Out
            </button>
            <span className="text-xs font-bold text-[#c29d59] uppercase tracking-wider">
              {STEPS[step - 1]?.name}
            </span>
          </div>
        </div>

        {/* 8-Step Clean Progress Strip */}
        <div className="grid grid-cols-8 gap-1.5">
          {STEPS.map((s) => {
            const isCompleted = s.id < step;
            const isCurrent = s.id === step;
            return (
              <div key={s.id} className="flex flex-col gap-1">
                <div
                  className={`h-1.5 rounded-full transition-all duration-300 ${
                    isCompleted
                      ? 'bg-[#171513]'
                      : isCurrent
                      ? 'bg-[#c29d59]'
                      : 'bg-[#e6dfd3]'
                  }`}
                />
                <span className={`text-[9px] text-center font-bold truncate ${
                  isCurrent ? 'text-[#171513]' : 'text-[#a8a29e]'
                }`}>
                  {s.name}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Main Content Card */}
      <div className="max-w-2xl mx-auto w-full flex-1 flex flex-col justify-center">
        {error && (
          <div className="mb-4 p-3 rounded-xl bg-[#fef2f2] border border-[#fecaca] text-[#991b1b] text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* STEP 1: PERSONAL PROFILE */}
        {step === 1 && (
          <div className="bg-[#ffffff] border border-[#e6dfd3] rounded-2xl p-6 md:p-8 shadow-xs">
            <div className="mb-6">
              <h1 className="text-lg font-extrabold text-[#171513]">Personal Baseline</h1>
              <p className="text-xs text-[#70685e] italic">Enter physical dimensions.</p>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-[#70685e] mb-1">
                  Full Name
                </label>
                <input
                  type="text"
                  value={profileData.full_name}
                  onChange={(e) => setProfileData({ ...profileData, full_name: e.target.value })}
                  placeholder="Athlete Name"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#fbfaf8] border border-[#e6dfd3] text-sm font-medium focus:outline-none focus:border-[#171513]"
                />
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-[#70685e] mb-1">
                    Age
                  </label>
                  <input
                    type="number"
                    value={profileData.age}
                    onChange={(e) => setProfileData({ ...profileData, age: parseInt(e.target.value) || 20 })}
                    className="w-full px-3 py-2.5 rounded-xl bg-[#fbfaf8] border border-[#e6dfd3] text-sm font-medium focus:outline-none focus:border-[#171513]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-[#70685e] mb-1">
                    Height (cm)
                  </label>
                  <input
                    type="number"
                    value={profileData.height}
                    onChange={(e) => setProfileData({ ...profileData, height: parseFloat(e.target.value) || 170 })}
                    className="w-full px-3 py-2.5 rounded-xl bg-[#fbfaf8] border border-[#e6dfd3] text-sm font-medium focus:outline-none focus:border-[#171513]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-[#70685e] mb-1">
                    Weight (kg)
                  </label>
                  <input
                    type="number"
                    value={profileData.weight}
                    onChange={(e) => setProfileData({ ...profileData, weight: parseFloat(e.target.value) || 70 })}
                    className="w-full px-3 py-2.5 rounded-xl bg-[#fbfaf8] border border-[#e6dfd3] text-sm font-medium focus:outline-none focus:border-[#171513]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 pt-2">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-[#70685e] mb-1">
                    Biological Sex
                  </label>
                  <select
                    value={profileData.sex}
                    onChange={(e) => setProfileData({ ...profileData, sex: e.target.value })}
                    className="w-full px-3 py-2.5 rounded-xl bg-[#fbfaf8] border border-[#e6dfd3] text-sm font-medium focus:outline-none focus:border-[#171513]"
                  >
                    <option value="male">Male</option>
                    <option value="female">Female</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-[#70685e] mb-1">
                    Activity Factor
                  </label>
                  <select
                    value={profileData.activity_level}
                    onChange={(e) => setProfileData({ ...profileData, activity_level: e.target.value })}
                    className="w-full px-3 py-2.5 rounded-xl bg-[#fbfaf8] border border-[#e6dfd3] text-sm font-medium focus:outline-none focus:border-[#171513]"
                  >
                    <option value="moderate">Moderate (3-5 days/wk)</option>
                    <option value="very_active">High (6-7 days/wk)</option>
                    <option value="light">Light (1-2 days/wk)</option>
                  </select>
                </div>
              </div>
            </div>

            <div className="mt-8 flex justify-end">
              <button
                type="button"
                disabled={loading}
                onClick={handleSaveProfile}
                className="py-2.5 px-6 rounded-xl bg-[#171513] hover:bg-[#2b2724] text-[#fbfaf8] font-bold text-sm flex items-center gap-2 cursor-pointer transition-all"
              >
                <span>Continue</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {/* STEP 2: BODY METRICS */}
        {step === 2 && (
          <div className="bg-[#ffffff] border border-[#e6dfd3] rounded-2xl p-6 md:p-8 shadow-xs">
            <div className="mb-6">
              <h1 className="text-lg font-extrabold text-[#171513]">Body Metrics</h1>
              <p className="text-xs text-[#70685e] italic">Diagnostic body composition.</p>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold uppercase text-[#70685e] mb-1">Skeletal Muscle Mass (kg)</label>
                <input
                  type="number"
                  step="0.1"
                  value={inbodyParsed.skeletal_muscle_mass}
                  onChange={(e) => setInbodyParsed({ ...inbodyParsed, skeletal_muscle_mass: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#fbfaf8] border border-[#e6dfd3] text-sm font-medium focus:outline-none focus:border-[#171513]"
                />
              </div>
              <div>
                <label className="block text-xs font-bold uppercase text-[#70685e] mb-1">Body Fat Percentage (%)</label>
                <input
                  type="number"
                  step="0.1"
                  value={inbodyParsed.percent_body_fat}
                  onChange={(e) => setInbodyParsed({ ...inbodyParsed, percent_body_fat: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#fbfaf8] border border-[#e6dfd3] text-sm font-medium focus:outline-none focus:border-[#171513]"
                />
              </div>
              <div>
                <label className="block text-xs font-bold uppercase text-[#70685e] mb-1">Visceral Fat Level</label>
                <input
                  type="number"
                  value={inbodyParsed.visceral_fat_level}
                  onChange={(e) => setInbodyParsed({ ...inbodyParsed, visceral_fat_level: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#fbfaf8] border border-[#e6dfd3] text-sm font-medium focus:outline-none focus:border-[#171513]"
                />
              </div>
              <div>
                <label className="block text-xs font-bold uppercase text-[#70685e] mb-1">Basal Metabolic Rate (kcal)</label>
                <input
                  type="number"
                  value={inbodyParsed.basal_metabolic_rate}
                  onChange={(e) => setInbodyParsed({ ...inbodyParsed, basal_metabolic_rate: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#fbfaf8] border border-[#e6dfd3] text-sm font-medium focus:outline-none focus:border-[#171513]"
                />
              </div>
            </div>

            <div className="mt-8 flex items-center justify-between">
              <button
                type="button"
                onClick={() => goToStep(1)}
                className="py-2.5 px-4 rounded-xl text-[#70685e] hover:text-[#171513] font-bold text-sm flex items-center gap-1.5 cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Back</span>
              </button>
              <button
                type="button"
                disabled={loading}
                onClick={handleSaveMetrics}
                className="py-2.5 px-6 rounded-xl bg-[#171513] hover:bg-[#2b2724] active:scale-[0.98] text-[#fbfaf8] font-bold text-sm flex items-center gap-2 cursor-pointer transition-all disabled:opacity-50"
              >
                {loading ? (
                  <>
                    <span className="w-4 h-4 border-2 border-[#fbfaf8] border-t-transparent rounded-full animate-spin" />
                    <span>Saving...</span>
                  </>
                ) : (
                  <>
                    <span>Save Metrics</span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </div>
          </div>
        )}

        {/* STEP 3: BODY ANALYSIS REPORT */}
        {step === 3 && (
          <div className="bg-[#ffffff] border border-[#e6dfd3] rounded-2xl p-6 md:p-8 shadow-xs">
            <div className="mb-6">
              <h1 className="text-lg font-extrabold text-[#171513]">Analysis Summary</h1>
              <p className="text-xs text-[#70685e] italic">Current metabolic status.</p>
            </div>

            <div className="grid grid-cols-3 gap-3 mb-6">
              <div className="p-4 rounded-xl bg-[#fbfaf8] border border-[#e6dfd3] text-center">
                <span className="block text-[10px] font-bold uppercase text-[#70685e]">Calculated BMI</span>
                <span className="text-xl font-extrabold text-[#171513] mt-1 block">{inbodyParsed.bmi}</span>
                <span className="text-[10px] text-emerald-700 font-bold">Standard</span>
              </div>
              <div className="p-4 rounded-xl bg-[#fbfaf8] border border-[#e6dfd3] text-center">
                <span className="block text-[10px] font-bold uppercase text-[#70685e]">Muscle Mass</span>
                <span className="text-xl font-extrabold text-[#171513] mt-1 block">{inbodyParsed.skeletal_muscle_mass} kg</span>
                <span className="text-[10px] text-[#c29d59] font-bold">Hypertrophy Baseline</span>
              </div>
              <div className="p-4 rounded-xl bg-[#fbfaf8] border border-[#e6dfd3] text-center">
                <span className="block text-[10px] font-bold uppercase text-[#70685e]">Body Fat %</span>
                <span className="text-xl font-extrabold text-[#171513] mt-1 block">{inbodyParsed.percent_body_fat}%</span>
                <span className="text-[10px] text-[#70685e] font-bold">Athletic Range</span>
              </div>
            </div>

            <div className="p-3.5 rounded-xl bg-[#f5f0e6] border border-[#e6dfd3] text-xs text-[#70685e] leading-relaxed italic mb-6">
              "Biometric data ready. Proceeding to target goal and 6-day split formulation."
            </div>

            <div className="flex items-center justify-between">
              <button
                type="button"
                onClick={() => goToStep(2)}
                className="py-2.5 px-4 rounded-xl text-[#70685e] hover:text-[#171513] font-bold text-sm flex items-center gap-1.5 cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Back</span>
              </button>
              <button
                type="button"
                onClick={handleConfirmAnalysis}
                className="py-2.5 px-6 rounded-xl bg-[#171513] hover:bg-[#2b2724] text-[#fbfaf8] font-bold text-sm flex items-center gap-2 cursor-pointer"
              >
                <span>Select Goal</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {/* STEP 4: FITNESS GOAL */}
        {step === 4 && (
          <div className="bg-[#ffffff] border border-[#e6dfd3] rounded-2xl p-6 md:p-8 shadow-xs">
            <div className="mb-6">
              <h1 className="text-lg font-extrabold text-[#171513]">Primary Goal</h1>
              <p className="text-xs text-[#70685e] italic">Select training objective.</p>
            </div>

            <div className="space-y-3 mb-6">
              {[
                { id: 'recomposition', label: 'Body Recomposition', desc: 'Simultaneous muscle gain and fat minimization.' },
                { id: 'bulk', label: 'Hypertrophy / Lean Bulk', desc: 'Focus on progressive overload and maximal muscle hypertrophy.' },
                { id: 'cut', label: 'Fat Loss / Cutting', desc: 'Accelerate fat loss while maintaining strength and lean mass.' },
                { id: 'maintain', label: 'Functional Strength', desc: 'Power, mobility, and conditioning.' },
              ].map((g) => (
                <div
                  key={g.id}
                  onClick={() => setSelectedGoal(g.id)}
                  className={`p-4 rounded-xl border cursor-pointer transition-all ${
                    selectedGoal === g.id
                      ? 'bg-[#f5f0e6] border-[#171513] shadow-xs'
                      : 'bg-[#fbfaf8] border-[#e6dfd3] hover:border-[#171513]'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-sm text-[#171513]">{g.label}</span>
                    {selectedGoal === g.id && <Check className="w-4 h-4 text-[#c29d59]" />}
                  </div>
                  <p className="text-xs text-[#70685e] mt-1 italic">{g.desc}</p>
                </div>
              ))}
            </div>

            <div className="flex items-center justify-between">
              <button
                type="button"
                onClick={() => goToStep(3)}
                className="py-2.5 px-4 rounded-xl text-[#70685e] hover:text-[#171513] font-bold text-sm flex items-center gap-1.5 cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Back</span>
              </button>
              <button
                type="button"
                disabled={loading}
                onClick={handleSaveGoal}
                className="py-2.5 px-6 rounded-xl bg-[#171513] hover:bg-[#2b2724] active:scale-[0.98] text-[#fbfaf8] font-bold text-sm flex items-center gap-2 cursor-pointer transition-all disabled:opacity-50"
              >
                {loading ? (
                  <>
                    <span className="w-4 h-4 border-2 border-[#fbfaf8] border-t-transparent rounded-full animate-spin" />
                    <span>Saving Goal...</span>
                  </>
                ) : (
                  <>
                    <span>Choose Schedule</span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </div>
          </div>
        )}

        {/* STEP 5: 6-DAY WORKOUT SPLIT (3 Specific Choices) */}
        {step === 5 && (
          <div className="bg-[#ffffff] border border-[#e6dfd3] rounded-2xl p-6 md:p-8 shadow-xs">
            <div className="mb-6">
              <div className="flex items-center gap-2 mb-1">
                <span className="text-[10px] font-extrabold uppercase px-2 py-0.5 rounded bg-[#f5f0e6] text-[#c29d59] border border-[#e6dfd3]">
                  6-Day Schedule
                </span>
              </div>
              <h1 className="text-lg font-extrabold text-[#171513]">Select Workout Split</h1>
              <p className="text-xs text-[#70685e] italic">6 scheduled days with adaptive weekly rotation.</p>
            </div>

            <div className="space-y-3.5 mb-6">
              {[
                {
                  id: 'ppl',
                  title: 'Push, Pull & Legs (PPL)',
                  subtitle: 'Push A, Pull A, Legs A, Push B, Pull B, Legs B',
                  detail: 'Optimal frequency hitting each muscle group twice weekly with compound progression.',
                },
                {
                  id: 'double_muscle',
                  title: 'Two Muscles Per Day (Double Split)',
                  subtitle: 'Chest & Tri, Back & Bi, Shoulders & Abs, Quads & Calves',
                  detail: 'Classic antagonistic and complementary muscle pairings for balanced hypertrophy.',
                },
                {
                  id: 'single_muscle',
                  title: 'Single Muscle Per Day (Bro Split)',
                  subtitle: 'Chest Day, Back Day, Shoulders Day, Arms Day, Legs Day, Core',
                  detail: 'Maximum volume and focused intensity targeting one dedicated muscle per session.',
                },
              ].map((split) => (
                <div
                  key={split.id}
                  onClick={() => setSplitChoice(split.id)}
                  className={`p-4 rounded-xl border cursor-pointer transition-all ${
                    splitChoice === split.id
                      ? 'bg-[#f5f0e6] border-[#171513] shadow-xs'
                      : 'bg-[#fbfaf8] border-[#e6dfd3] hover:border-[#171513]'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-extrabold text-sm text-[#171513]">{split.title}</span>
                    {splitChoice === split.id && <Check className="w-4 h-4 text-[#c29d59]" />}
                  </div>
                  <span className="block text-xs font-bold text-[#c29d59] mt-0.5">{split.subtitle}</span>
                  <p className="text-xs text-[#70685e] mt-1 italic">{split.detail}</p>
                </div>
              ))}
            </div>

            {/* Experience level selection */}
            <div className="mb-6 pt-3 border-t border-[#e6dfd3]">
              <label className="block text-xs font-bold uppercase text-[#70685e] mb-1.5">Experience Level</label>
              <div className="grid grid-cols-3 gap-2">
                {['beginner', 'intermediate', 'advanced'].map((lvl) => (
                  <button
                    key={lvl}
                    type="button"
                    onClick={() => setExperience(lvl)}
                    className={`py-2 rounded-xl text-xs font-bold capitalize cursor-pointer transition-colors border ${
                      experience === lvl
                        ? 'bg-[#171513] text-[#fbfaf8] border-[#171513]'
                        : 'bg-[#fbfaf8] text-[#70685e] border-[#e6dfd3] hover:text-[#171513]'
                    }`}
                  >
                    {lvl}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center justify-between">
              <button
                type="button"
                onClick={() => goToStep(4)}
                className="py-2.5 px-4 rounded-xl text-[#70685e] hover:text-[#171513] font-bold text-sm flex items-center gap-1.5 cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Back</span>
              </button>
              <button
                type="button"
                onClick={handleSaveTrainingSplit}
                className="py-2.5 px-6 rounded-xl bg-[#171513] hover:bg-[#2b2724] text-[#fbfaf8] font-bold text-sm flex items-center gap-2 cursor-pointer"
              >
                <span>Configure Fuel</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {/* STEP 6: NUTRITION STRATEGY */}
        {step === 6 && (
          <div className="bg-[#ffffff] border border-[#e6dfd3] rounded-2xl p-6 md:p-8 shadow-xs">
            <div className="mb-6">
              <h1 className="text-lg font-extrabold text-[#171513]">Nutrition Calibration</h1>
              <p className="text-xs text-[#70685e] italic">Target intake to support the 6-day split.</p>
            </div>

            <div className="space-y-4 mb-6">
              <div>
                <label className="block text-xs font-bold uppercase text-[#70685e] mb-1.5">Dietary Preference</label>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {[
                    { id: 'non_vegetarian', label: 'Non-Veg' },
                    { id: 'eggetarian', label: 'Eggetarian' },
                    { id: 'vegetarian', label: 'Vegetarian' },
                    { id: 'vegan', label: 'Vegan' },
                  ].map((d) => (
                    <button
                      key={d.id}
                      type="button"
                      onClick={() => setNutritionData({ ...nutritionData, diet_type: d.id })}
                      className={`py-2 rounded-xl text-xs font-bold cursor-pointer transition-colors border ${
                        nutritionData.diet_type === d.id
                          ? 'bg-[#171513] text-[#fbfaf8] border-[#171513]'
                          : 'bg-[#fbfaf8] text-[#70685e] border-[#e6dfd3] hover:text-[#171513]'
                      }`}
                    >
                      {d.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 pt-2">
                <div>
                  <label className="block text-xs font-bold uppercase text-[#70685e] mb-1">Target Calories</label>
                  <input
                    type="number"
                    value={nutritionData.target_calories}
                    onChange={(e) => setNutritionData({ ...nutritionData, target_calories: parseInt(e.target.value) || 2000 })}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#fbfaf8] border border-[#e6dfd3] text-sm font-medium"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase text-[#70685e] mb-1">Target Protein (g)</label>
                  <input
                    type="number"
                    value={nutritionData.protein_g}
                    onChange={(e) => setNutritionData({ ...nutritionData, protein_g: parseInt(e.target.value) || 150 })}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#fbfaf8] border border-[#e6dfd3] text-sm font-medium"
                  />
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between">
              <button
                type="button"
                onClick={() => goToStep(5)}
                className="py-2.5 px-4 rounded-xl text-[#70685e] hover:text-[#171513] font-bold text-sm flex items-center gap-1.5 cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Back</span>
              </button>
              <button
                type="button"
                disabled={loading}
                onClick={handleSaveNutrition}
                className="py-2.5 px-6 rounded-xl bg-[#171513] hover:bg-[#2b2724] text-[#fbfaf8] font-bold text-sm flex items-center gap-2 cursor-pointer"
              >
                {loading ? (
                  <span className="animate-spin w-4 h-4 border-2 border-white border-t-transparent rounded-full" />
                ) : (
                  <>
                    <span>Generate 6-Day Plan</span>
                    <Sparkles className="w-4 h-4 text-[#c29d59]" />
                  </>
                )}
              </button>
            </div>
          </div>
        )}

        {/* STEP 7: 6-DAY PLAN PREVIEW */}
        {step === 7 && (
          <div className="bg-[#ffffff] border border-[#e6dfd3] rounded-2xl p-6 md:p-8 shadow-xs">
            <div className="mb-6 flex items-center justify-between">
              <div>
                <h1 className="text-lg font-extrabold text-[#171513]">6-Day Schedule Generated</h1>
                <p className="text-xs text-[#70685e] italic">Week 1 routine ready to execute.</p>
              </div>
              <span className="text-[10px] font-extrabold uppercase px-2.5 py-1 rounded-full bg-[#f5f0e6] text-[#c29d59] border border-[#e6dfd3]">
                {splitChoice.toUpperCase()}
              </span>
            </div>

            <div className="space-y-2 mb-6 max-h-72 overflow-y-auto pr-1">
              {(generatedPlan?.days || [
                { day_number: 1, day_name: 'Push A (Chest Dominant)', target_focus: 'Chest, Shoulders, Triceps' },
                { day_number: 2, day_name: 'Pull A (Lat Dominant)', target_focus: 'Back, Biceps, Rear Delts' },
                { day_number: 3, day_name: 'Legs A (Quad Dominant)', target_focus: 'Quads, Calves, Core' },
                { day_number: 4, day_name: 'Push B (Shoulder Focus)', target_focus: 'Shoulders, Chest, Triceps' },
                { day_number: 5, day_name: 'Pull B (Back Thickness)', target_focus: 'Back, Biceps, Core' },
                { day_number: 6, day_name: 'Legs B (Hamstring Focus)', target_focus: 'Hamstrings, Glutes, Calves' },
                { day_number: 7, day_name: 'Rest & Restoration', target_focus: 'Active Recovery' },
              ]).map((day) => (
                <div key={day.day_number} className="p-3 rounded-xl bg-[#fbfaf8] border border-[#e6dfd3] flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <span className="w-6 h-6 rounded-lg bg-[#f5f0e6] text-[#171513] font-bold text-xs flex items-center justify-center">
                      {day.day_number}
                    </span>
                    <div>
                      <span className="font-bold text-xs text-[#171513] block">{day.day_name}</span>
                      <span className="text-[11px] text-[#70685e] italic">{day.target_focus}</span>
                    </div>
                  </div>
                  <CheckCircle2 className="w-4 h-4 text-[#c29d59]" />
                </div>
              ))}
            </div>

            <div className="flex items-center justify-between">
              <button
                type="button"
                onClick={() => goToStep(6)}
                className="py-2.5 px-4 rounded-xl text-[#70685e] hover:text-[#171513] font-bold text-sm flex items-center gap-1.5 cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Back</span>
              </button>
              <button
                type="button"
                onClick={handleConfirmPlan}
                className="py-2.5 px-6 rounded-xl bg-[#171513] hover:bg-[#2b2724] text-[#fbfaf8] font-bold text-sm flex items-center gap-2 cursor-pointer"
              >
                <span>Proceed to Launch</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {/* STEP 8: COMPLETE */}
        {step === 8 && (
          <div className="bg-[#ffffff] border border-[#e6dfd3] rounded-2xl p-6 md:p-8 shadow-xs text-center">
            <div className="w-14 h-14 rounded-2xl bg-[#171513] flex items-center justify-center mx-auto mb-4 text-[#fbfaf8] shadow-sm">
              <Zap className="w-7 h-7 text-[#c29d59]" />
            </div>

            <h1 className="text-xl font-extrabold text-[#171513] mb-1">Ready for Action</h1>
            <p className="text-xs text-[#70685e] max-w-sm mx-auto mb-6 italic">
              Profile, diagnostics, and 6-day split are active. Workouts rotate weekly to maximize muscle gains.
            </p>

            <button
              type="button"
              disabled={loading}
              onClick={handleFinishOnboarding}
              className="py-3 px-8 rounded-xl bg-[#171513] hover:bg-[#2b2724] text-[#fbfaf8] font-bold text-sm shadow-xs inline-flex items-center gap-2 cursor-pointer transition-all"
            >
              <span>Enter Command Center</span>
              <ArrowRight className="w-4 h-4 text-[#c29d59]" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
