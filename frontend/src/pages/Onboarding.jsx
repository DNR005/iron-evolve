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
import RulerPicker from '../components/RulerPicker';
import MuscleSelector from '../components/MuscleSelector';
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
  Upload,
  CheckCircle2,
  AlertCircle,
  Zap,
  Shield,
  Layers,
  Flame,
  Check
} from 'lucide-react';

const STEPS = [
  { id: 1, name: 'Profile', icon: User },
  { id: 2, name: 'InBody Scan', icon: FileText },
  { id: 3, name: 'Body Analysis', icon: Activity },
  { id: 4, name: 'Fitness Goal', icon: Target },
  { id: 5, name: 'Training', icon: Dumbbell },
  { id: 6, name: 'Nutrition', icon: UtensilsCrossed },
  { id: 7, name: 'Plan Generation', icon: Sparkles },
  { id: 8, name: 'Complete', icon: Zap },
];

export const Onboarding = () => {
  const { user, onboardingStep, updateOnboardingStatus, refreshUser } = useAuth();
  const navigate = useNavigate();

  const [step, setStep] = useState(onboardingStep || 1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Step 1: Profile State
  const [profileData, setProfileData] = useState({
    full_name: user?.full_name || '',
    age: 26,
    height: 175.0,
    weight: 75.0,
    sex: 'male',
    activity_level: 'moderate',
  });

  // Step 2 & 3: InBody State
  const [inbodyMode, setInbodyMode] = useState('upload'); // 'upload' | 'manual'
  const [inbodyFile, setInbodyFile] = useState(null);
  const [inbodyParsed, setInbodyParsed] = useState({
    height: 175.0,
    weight: 75.0,
    bmi: 24.5,
    skeletal_muscle_mass: 34.0,
    body_fat_mass: 15.0,
    percent_body_fat: 20.0,
    visceral_fat_level: 6,
    basal_metabolic_rate: 1720,
    inbody_score: 78,
    segmental_lean: { right_arm: 3.5, left_arm: 3.4, trunk: 28.0, right_leg: 9.5, left_leg: 9.4 },
  });
  const [uploadedReportId, setUploadedReportId] = useState(null);
  const [bodyIntelligence, setBodyIntelligence] = useState(null);

  // Step 4: Goal State
  const [goalRecommendation, setGoalRecommendation] = useState(null);
  const [selectedGoal, setSelectedGoal] = useState('recomposition');

  // Step 5: Training Profile State
  const [trainingData, setTrainingData] = useState({
    experience: 'intermediate',
    available_days: 4,
    preferred_days: ['Monday', 'Tuesday', 'Thursday', 'Friday'],
    workout_duration: 60,
    training_location: 'commercial_gym',
    equipment: ['barbell', 'dumbbell', 'cable', 'machine', 'bodyweight'],
    injuries_limitations: '',
    target_muscles: ['chest', 'back', 'biceps', 'shoulders'],
  });

  // Step 6: Nutrition Profile State
  const [nutritionData, setNutritionData] = useState({
    diet_type: 'non_vegetarian',
    budget_amount: 350,
    budget_period: 'daily',
    meals_per_day: 4,
    allergies: [],
    available_foods: ['eggs', 'chicken', 'rice', 'oats', 'dal'],
  });

  // Step 7: Generated Plan State
  const [generatedPlan, setGeneratedPlan] = useState(null);
  const [generatedMealPlan, setGeneratedMealPlan] = useState(null);

  // Load existing profile on mount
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
        // use defaults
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
      }));
      goToStep(2);
    } catch (err) {
      setError('Failed to update personal profile.');
    } finally {
      setLoading(false);
    }
  };

  // Step 2 Submission (Upload or Manual)
  const handleFileUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setInbodyFile(file);
    setLoading(true);
    setError('');

    const formData = new FormData();
    formData.append('file', file);
    formData.append('scan_date', new Date().toISOString().split('T')[0]);

    try {
      const res = await inbodyAPI.uploadFile(formData);
      setUploadedReportId(res.data.report_id);
      const ext = res.data.extracted_data || {};
      setInbodyParsed(prev => ({
        ...prev,
        ...ext,
        weight: ext.weight || prev.weight,
        height: ext.height || prev.height,
      }));
    } catch (err) {
      setError('File processing failed. Please enter measurements manually.');
      setInbodyMode('manual');
    } finally {
      setLoading(false);
    }
  };

  const handleConfirmInBody = async () => {
    setLoading(true);
    try {
      let res;
      if (uploadedReportId) {
        res = await inbodyAPI.confirmReport(uploadedReportId, inbodyParsed);
      } else {
        res = await inbodyAPI.saveManual(inbodyParsed);
      }
      setBodyIntelligence(res.data.ai_report);

      // Fetch Goal recommendation
      const recRes = await goalsAPI.getRecommendation();
      setGoalRecommendation(recRes.data);
      if (recRes.data?.recommended_goal) {
        setSelectedGoal(recRes.data.recommended_goal);
      }

      goToStep(3);
    } catch (err) {
      setError('Failed to confirm body composition metrics.');
    } finally {
      setLoading(false);
    }
  };

  // Step 4 Goal Save
  const handleSaveGoal = async () => {
    setLoading(true);
    try {
      await goalsAPI.selectGoal({
        goal_type: selectedGoal,
        target_weight: goalRecommendation?.suggested_target_weight,
        target_body_fat: goalRecommendation?.suggested_target_pbf,
      });
      goToStep(5);
    } catch (err) {
      setError('Failed to record fitness goal.');
    } finally {
      setLoading(false);
    }
  };

  // Step 5 Training Profile Save
  const handleSaveTraining = async () => {
    setLoading(true);
    try {
      await trainingAPI.updateProfile(trainingData);
      goToStep(6);
    } catch (err) {
      setError('Failed to update training profile.');
    } finally {
      setLoading(false);
    }
  };

  // Step 6 Nutrition Profile Save & Step 7 Generation
  const handleSaveNutritionAndGenerate = async () => {
    setLoading(true);
    try {
      await nutritionAPI.updateProfile(nutritionData);
      
      // Trigger workout plan generation
      const wRes = await trainingAPI.generatePlan();
      setGeneratedPlan(wRes.data);

      // Trigger meal plan generation
      const mRes = await nutritionAPI.generateMealPlan();
      setGeneratedMealPlan(mRes.data);

      goToStep(7);
    } catch (err) {
      setError('Failed to generate customized fitness plans.');
    } finally {
      setLoading(false);
    }
  };

  // Final Step 8: Enter Command Center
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
    <div className="min-h-screen bg-[#080b11] text-zinc-100 flex flex-col justify-between p-4 md:p-8">
      {/* Top Header */}
      <div className="max-w-4xl mx-auto w-full mb-8">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-2">
            <span className="font-mono text-xs uppercase tracking-widest text-red-500 font-bold">
              Iron Forge Initialization
            </span>
            <span className="text-zinc-600">/</span>
            <span className="text-xs text-zinc-400 font-mono">Step {step} of 8</span>
          </div>
          <span className="text-xs font-mono text-zinc-400">
            {STEPS[step - 1]?.name}
          </span>
        </div>

        {/* Multi-step progress bar */}
        <div className="grid grid-cols-8 gap-2">
          {STEPS.map((s) => {
            const isCompleted = s.id < step;
            const isCurrent = s.id === step;
            return (
              <div key={s.id} className="flex flex-col gap-1.5">
                <div
                  className={`h-1.5 rounded-full transition-all duration-300 ${
                    isCompleted
                      ? 'bg-red-500'
                      : isCurrent
                      ? 'bg-red-500/80 animate-pulse'
                      : 'bg-[#182030]'
                  }`}
                />
                <span className={`text-[10px] font-mono text-center truncate ${isCurrent ? 'text-red-400 font-bold' : 'text-zinc-400'}`}>
                  {s.name}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Main Content Area */}
      <div className="max-w-3xl mx-auto w-full flex-1 flex flex-col justify-center">
        {error && (
          <div className="mb-6 p-4 rounded-xl bg-red-950/40 border border-red-800/60 text-red-300 text-xs flex items-center gap-3">
            <AlertCircle className="w-5 h-5 shrink-0 text-red-400" />
            <span>{error}</span>
          </div>
        )}

        {/* STEP 1: PERSONAL PROFILE */}
        {step === 1 && (
          <div className="bg-[#0e131d] border border-[#1d2638] rounded-2xl p-6 md:p-8 shadow-xl">
            <div className="flex items-center gap-3 mb-6">
              <div className="w-10 h-10 rounded-xl bg-red-500/10 border border-red-500/30 flex items-center justify-center text-red-500">
                <User className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-lg font-bold text-white font-mono">Personal Profile</h2>
                <p className="text-xs text-zinc-400">Interactive body metrics and metabolic baselines</p>
              </div>
            </div>

            {/* Full Name */}
            <div className="mb-6">
              <label className="block text-xs font-mono uppercase text-zinc-400 mb-1.5">Full Name</label>
              <input
                type="text"
                placeholder="Enter your name"
                value={profileData.full_name}
                onChange={(e) => setProfileData({ ...profileData, full_name: e.target.value })}
                className="w-full px-4 py-3 rounded-xl bg-[#141a27] border border-[#232c42] text-white text-sm focus:border-red-500 focus:outline-none transition"
              />
            </div>

            {/* Circular Gender Badges (Image 1 Style) */}
            <div className="mb-8">
              <label className="block text-xs font-mono uppercase text-zinc-400 mb-3 text-center">
                Select Biological Sex
              </label>
              <div className="flex justify-center items-center gap-6 sm:gap-10">
                {/* Male Card */}
                <button
                  type="button"
                  onClick={() => setProfileData({ ...profileData, sex: 'male' })}
                  className={`group flex flex-col items-center cursor-pointer transition-all duration-200 ${
                    profileData.sex === 'male' ? 'scale-105' : 'opacity-70 hover:opacity-100'
                  }`}
                >
                  <div
                    className={`w-20 h-20 sm:w-24 sm:h-24 rounded-full flex items-center justify-center transition-all ${
                      profileData.sex === 'male'
                        ? 'bg-blue-950/40 border-3 border-blue-500 shadow-[0_0_25px_rgba(59,130,246,0.5)] text-blue-400'
                        : 'bg-slate-900 border border-slate-800 text-slate-500 group-hover:border-slate-700'
                    }`}
                  >
                    <span className="text-3xl sm:text-4xl font-black">♂</span>
                  </div>
                  <span
                    className={`mt-2 text-xs font-bold font-mono tracking-wider uppercase ${
                      profileData.sex === 'male' ? 'text-blue-400' : 'text-slate-400'
                    }`}
                  >
                    Male
                  </span>
                </button>

                {/* Female Card */}
                <button
                  type="button"
                  onClick={() => setProfileData({ ...profileData, sex: 'female' })}
                  className={`group flex flex-col items-center cursor-pointer transition-all duration-200 ${
                    profileData.sex === 'female' ? 'scale-105' : 'opacity-70 hover:opacity-100'
                  }`}
                >
                  <div
                    className={`w-20 h-20 sm:w-24 sm:h-24 rounded-full flex items-center justify-center transition-all ${
                      profileData.sex === 'female'
                        ? 'bg-purple-950/40 border-3 border-purple-500 shadow-[0_0_25px_rgba(168,85,247,0.5)] text-purple-400'
                        : 'bg-slate-900 border border-slate-800 text-slate-500 group-hover:border-slate-700'
                    }`}
                  >
                    <span className="text-3xl sm:text-4xl font-black">♀</span>
                  </div>
                  <span
                    className={`mt-2 text-xs font-bold font-mono tracking-wider uppercase ${
                      profileData.sex === 'female' ? 'text-purple-400' : 'text-slate-400'
                    }`}
                  >
                    Female
                  </span>
                </button>
              </div>
            </div>

            {/* Interactive Tickers & Rulers Grid (Image 1 Style) */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8 p-4 sm:p-6 rounded-2xl bg-[#0a0d14]/70 border border-slate-800/80">
              {/* Age Vertical Ticker */}
              <div>
                <RulerPicker
                  label="How Old Are You?"
                  orientation="vertical"
                  value={profileData.age}
                  min={14}
                  max={85}
                  step={1}
                  unit="yrs"
                  onChange={(val) => setProfileData({ ...profileData, age: val })}
                />
              </div>

              {/* Height Vertical Ruler */}
              <div>
                <RulerPicker
                  label="What Is Your Height?"
                  orientation="vertical"
                  value={profileData.height}
                  min={120}
                  max={230}
                  step={1}
                  unit="cm"
                  onChange={(val) => setProfileData({ ...profileData, height: val })}
                />
              </div>

              {/* Weight Horizontal Ruler (Full Width) */}
              <div className="md:col-span-2 pt-4 border-t border-slate-800/60">
                <RulerPicker
                  label="What Is Your Current Weight?"
                  orientation="horizontal"
                  value={Math.round(profileData.weight)}
                  min={35}
                  max={200}
                  step={1}
                  unit="kg"
                  onChange={(val) => setProfileData({ ...profileData, weight: val })}
                />
              </div>
            </div>

            {/* Activity Level Selector */}
            <div className="mb-6">
              <label className="block text-xs font-mono uppercase text-zinc-400 mb-2">
                Physical Activity Level
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                {[
                  { id: 'sedentary', label: 'Beginner', desc: 'Little or no routine exercise' },
                  { id: 'moderate', label: 'Intermediate', desc: 'Active 3-5 days/week' },
                  { id: 'very_active', label: 'Advanced', desc: 'Intense training 6+ days/week' },
                ].map((act) => (
                  <button
                    key={act.id}
                    type="button"
                    onClick={() => setProfileData({ ...profileData, activity_level: act.id })}
                    className={`p-3 rounded-xl border text-left transition ${
                      profileData.activity_level === act.id
                        ? 'bg-red-950/30 border-red-500 shadow-md shadow-red-950/20'
                        : 'bg-[#141a27] border-[#222c42] hover:border-slate-700'
                    }`}
                  >
                    <div className="text-xs font-bold text-white font-mono">{act.label}</div>
                    <div className="text-[11px] text-slate-400 mt-0.5">{act.desc}</div>
                  </button>
                ))}
              </div>
            </div>

            <div className="mt-8 flex justify-end">
              <button
                onClick={handleSaveProfile}
                disabled={loading}
                className="py-3 px-8 rounded-xl bg-red-600 hover:bg-red-500 text-white font-semibold text-sm flex items-center gap-2 cursor-pointer shadow-lg shadow-red-950/40 glow-btn"
              >
                <span>Continue to InBody</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {/* STEP 2: INBODY SCAN UPLOAD / MANUAL ENTRY */}
        {step === 2 && (
          <div className="bg-[#0e131d] border border-[#1d2638] rounded-2xl p-6 md:p-8 shadow-xl">
            <div className="flex items-center justify-between mb-6">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-red-500/10 border border-red-500/30 flex items-center justify-center text-red-500">
                  <FileText className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-lg font-bold text-white font-mono">InBody Scan Report</h2>
                  <p className="text-xs text-zinc-400">Upload your PDF/image scan or enter verified values manually</p>
                </div>
              </div>
              <div className="flex rounded-lg bg-[#141a27] p-1 border border-[#232c42]">
                <button
                  type="button"
                  onClick={() => setInbodyMode('upload')}
                  className={`px-3 py-1 rounded-md text-xs font-mono transition-colors ${
                    inbodyMode === 'upload' ? 'bg-red-600 text-white' : 'text-zinc-400 hover:text-white'
                  }`}
                >
                  Upload File
                </button>
                <button
                  type="button"
                  onClick={() => setInbodyMode('manual')}
                  className={`px-3 py-1 rounded-md text-xs font-mono transition-colors ${
                    inbodyMode === 'manual' ? 'bg-red-600 text-white' : 'text-zinc-400 hover:text-white'
                  }`}
                >
                  Manual Entry
                </button>
              </div>
            </div>

            {inbodyMode === 'upload' ? (
              <div className="space-y-6">
                <div className="border-2 border-dashed border-[#242f47] hover:border-red-500/50 rounded-2xl p-8 text-center bg-[#121724]/50 transition-colors">
                  <Upload className="w-10 h-10 text-zinc-400 mx-auto mb-3" />
                  <p className="text-sm font-medium text-white mb-1">
                    Drag and drop your InBody PDF or Image scan
                  </p>
                  <p className="text-xs text-zinc-400 mb-4">Supports PDF, JPG, JPEG, PNG (InBody 770, 570, 270, 230)</p>
                  <label className="py-2 px-5 rounded-xl bg-[#1d263a] hover:bg-[#25324d] text-zinc-200 text-xs font-mono cursor-pointer border border-[#2b3956] transition-colors inline-block">
                    <span>Browse Device Files</span>
                    <input
                      type="file"
                      accept=".pdf,.jpg,.jpeg,.png"
                      onChange={handleFileUpload}
                      className="hidden"
                    />
                  </label>
                  {inbodyFile && (
                    <div className="mt-3 text-xs text-emerald-400 flex items-center justify-center gap-1.5 font-mono">
                      <CheckCircle2 className="w-4 h-4" />
                      <span>{inbodyFile.name} loaded and parsed</span>
                    </div>
                  )}
                </div>

                <div className="p-4 rounded-xl bg-[#131926] border border-[#212b40] text-xs text-zinc-400 flex items-center gap-2">
                  <Shield className="w-4 h-4 text-amber-400 shrink-0" />
                  <span>
                    Iron Forge extracts measurements with real physiological checks. You will review and confirm all numbers below.
                  </span>
                </div>
              </div>
            ) : null}

            {/* Values Confirmation Form */}
            <div className="mt-6 pt-6 border-t border-[#1d2638]">
              <div className="text-xs font-mono text-red-400 uppercase font-semibold mb-4">
                Confirm InBody Measurements
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div>
                  <label className="block text-[11px] font-mono text-zinc-400 mb-1">Weight (kg)</label>
                  <input
                    type="number"
                    step="0.1"
                    value={inbodyParsed.weight}
                    onChange={(e) => setInbodyParsed({ ...inbodyParsed, weight: parseFloat(e.target.value) || 0 })}
                    className="w-full px-3 py-2 rounded-lg bg-[#141a27] border border-[#232c42] text-white text-xs font-mono"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-mono text-zinc-400 mb-1">SMM (Muscle kg)</label>
                  <input
                    type="number"
                    step="0.1"
                    value={inbodyParsed.skeletal_muscle_mass}
                    onChange={(e) => setInbodyParsed({ ...inbodyParsed, skeletal_muscle_mass: parseFloat(e.target.value) || 0 })}
                    className="w-full px-3 py-2 rounded-lg bg-[#141a27] border border-[#232c42] text-white text-xs font-mono"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-mono text-zinc-400 mb-1">PBF (Body Fat %)</label>
                  <input
                    type="number"
                    step="0.1"
                    value={inbodyParsed.percent_body_fat}
                    onChange={(e) => setInbodyParsed({ ...inbodyParsed, percent_body_fat: parseFloat(e.target.value) || 0 })}
                    className="w-full px-3 py-2 rounded-lg bg-[#141a27] border border-[#232c42] text-white text-xs font-mono"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-mono text-zinc-400 mb-1">Visceral Fat (1-20)</label>
                  <input
                    type="number"
                    value={inbodyParsed.visceral_fat_level}
                    onChange={(e) => setInbodyParsed({ ...inbodyParsed, visceral_fat_level: parseInt(e.target.value) || 5 })}
                    className="w-full px-3 py-2 rounded-lg bg-[#141a27] border border-[#232c42] text-white text-xs font-mono"
                  />
                </div>
              </div>
            </div>

            <div className="mt-8 flex justify-between">
              <button
                onClick={() => goToStep(1)}
                className="py-2.5 px-4 rounded-xl bg-[#141a27] text-zinc-300 text-xs font-medium flex items-center gap-1.5"
              >
                <ArrowLeft className="w-4 h-4" /> Back
              </button>
              <button
                onClick={handleConfirmInBody}
                disabled={loading}
                className="py-2.5 px-6 rounded-xl bg-red-600 hover:bg-red-500 text-white font-semibold text-sm flex items-center gap-2 cursor-pointer shadow-lg shadow-red-950/40"
              >
                <span>Analyze Body Composition</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {/* STEP 3: BODY COMPOSITION INTELLIGENCE REPORT */}
        {step === 3 && bodyIntelligence && (
          <div className="bg-[#0e131d] border border-[#1d2638] rounded-2xl p-6 md:p-8 shadow-xl">
            <div className="flex items-center gap-3 mb-6">
              <div className="w-10 h-10 rounded-xl bg-red-500/10 border border-red-500/30 flex items-center justify-center text-red-500">
                <Activity className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-lg font-bold text-white font-mono">Body Intelligence Report</h2>
                <p className="text-xs text-zinc-400">Physiological analysis derived from confirmed measurements</p>
              </div>
            </div>

            {/* Overview Banner */}
            <div className="p-4 rounded-xl bg-gradient-to-r from-red-950/40 via-[#182030] to-[#121724] border border-red-800/40 mb-6">
              <div className="text-[10px] font-mono tracking-widest text-red-400 uppercase font-semibold">
                Composition Assessment
              </div>
              <div className="text-base font-bold text-white mt-1">{bodyIntelligence.overview}</div>
              <p className="text-xs text-zinc-300 mt-1">{bodyIntelligence.suggested_strategy}</p>
            </div>

            {/* Key Metrics Grid */}
            <div className="grid grid-cols-2 md:grid-cols-3 gap-3 mb-6">
              <div className="p-3.5 rounded-xl bg-[#131826] border border-[#1f283d]">
                <div className="text-[10px] font-mono uppercase text-zinc-400">Muscle Mass</div>
                <div className="text-lg font-bold text-white font-mono mt-0.5">
                  {bodyIntelligence.muscle_mass_analysis?.smm_kg} kg
                </div>
                <div className="text-[11px] text-emerald-400 font-mono">
                  {bodyIntelligence.muscle_mass_analysis?.rating} ({bodyIntelligence.muscle_mass_analysis?.smm_percentage}% of body)
                </div>
              </div>

              <div className="p-3.5 rounded-xl bg-[#131826] border border-[#1f283d]">
                <div className="text-[10px] font-mono uppercase text-zinc-400">Body Fat</div>
                <div className="text-lg font-bold text-white font-mono mt-0.5">
                  {bodyIntelligence.fat_mass_analysis?.pbf_percentage}%
                </div>
                <div className="text-[11px] text-zinc-400 font-mono">
                  {bodyIntelligence.fat_mass_analysis?.bfm_kg} kg ({bodyIntelligence.fat_mass_analysis?.rating})
                </div>
              </div>

              <div className="p-3.5 rounded-xl bg-[#131826] border border-[#1f283d] col-span-2 md:col-span-1">
                <div className="text-[10px] font-mono uppercase text-zinc-400">Metabolic Baseline</div>
                <div className="text-lg font-bold text-white font-mono mt-0.5">
                  ~{inbodyParsed.basal_metabolic_rate || 1700} kcal
                </div>
                <div className="text-[11px] text-amber-400 font-mono">
                  Visceral Fat: Level {bodyIntelligence.fat_mass_analysis?.visceral_level}
                </div>
              </div>
            </div>

            {/* Strengths & Focus Areas */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
              <div className="p-4 rounded-xl bg-[#121824] border border-[#1c2538]">
                <div className="text-xs font-mono text-emerald-400 uppercase font-semibold flex items-center gap-1.5 mb-2">
                  <CheckCircle2 className="w-3.5 h-3.5" /> Identified Strengths
                </div>
                <ul className="space-y-1.5 text-xs text-zinc-300">
                  {bodyIntelligence.strengths?.map((str, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <span className="text-emerald-500 font-bold">•</span>
                      <span>{str}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="p-4 rounded-xl bg-[#121824] border border-[#1c2538]">
                <div className="text-xs font-mono text-red-400 uppercase font-semibold flex items-center gap-1.5 mb-2">
                  <Flame className="w-3.5 h-3.5" /> Focal Opportunities
                </div>
                <ul className="space-y-1.5 text-xs text-zinc-300">
                  {bodyIntelligence.focus_areas?.map((foc, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <span className="text-red-500 font-bold">•</span>
                      <span>{foc}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="flex justify-between">
              <button
                onClick={() => goToStep(2)}
                className="py-2.5 px-4 rounded-xl bg-[#141a27] text-zinc-300 text-xs font-medium flex items-center gap-1.5"
              >
                <ArrowLeft className="w-4 h-4" /> Back
              </button>
              <button
                onClick={() => goToStep(4)}
                className="py-2.5 px-6 rounded-xl bg-red-600 hover:bg-red-500 text-white font-semibold text-sm flex items-center gap-2 cursor-pointer shadow-lg shadow-red-950/40"
              >
                <span>Select Fitness Goal</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {/* STEP 4: FITNESS GOAL ENGINE */}
        {step === 4 && (
          <div className="bg-[#0e131d] border border-[#1d2638] rounded-2xl p-6 md:p-8 shadow-xl">
            <div className="flex items-center gap-3 mb-6">
              <div className="w-10 h-10 rounded-xl bg-red-500/10 border border-red-500/30 flex items-center justify-center text-red-500">
                <Target className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-lg font-bold text-white font-mono">Fitness Goal Selection</h2>
                <p className="text-xs text-zinc-400">Choose your path or accept the AI system recommendation</p>
              </div>
            </div>

            {/* Recommendation Alert Box */}
            {goalRecommendation && (
              <div className="mb-6 p-4 rounded-xl bg-gradient-to-r from-red-950/40 to-[#141b29] border border-red-800/40">
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-[11px] font-mono tracking-wider text-red-400 uppercase font-bold flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5" /> Forge AI Recommendation: {goalRecommendation.recommended_goal.toUpperCase()}
                  </span>
                  <span className="text-[11px] font-mono text-zinc-400">
                    Suggested Target: {goalRecommendation.suggested_target_weight} kg ({goalRecommendation.suggested_target_pbf}% PBF)
                  </span>
                </div>
                <p className="text-xs text-zinc-300 leading-relaxed">{goalRecommendation.reason}</p>
              </div>
            )}

            {/* 4 Goal Cards Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 mb-8">
              {[
                { id: 'bulk', name: 'Bulk', title: 'Lean Muscle Hypertrophy', desc: 'Caloric surplus designed to pack on skeletal muscle mass and strength.' },
                { id: 'cut', name: 'Cut', title: 'Fat Loss & Definition', desc: 'Targeted caloric deficit to shed adipose tissue while strictly preserving muscle.' },
                { id: 'recomposition', name: 'Recomposition', title: 'Simultaneous Muscle & Fat Shift', desc: 'Maintenance energy balance with high protein to reshape body composition.' },
                { id: 'maintain', name: 'Maintain', title: 'Performance & Retention', desc: 'Support peak physical performance, metabolic longevity, and recovery.' },
              ].map((g) => {
                const isSelected = selectedGoal === g.id;
                const isRecommended = goalRecommendation?.recommended_goal === g.id;
                return (
                  <div
                    key={g.id}
                    onClick={() => setSelectedGoal(g.id)}
                    className={`p-4 rounded-xl border transition-all cursor-pointer relative ${
                      isSelected
                        ? 'bg-red-950/20 border-red-500 shadow-md shadow-red-950/30'
                        : 'bg-[#121724] border-[#1f283d] hover:border-[#2f3d5c]'
                    }`}
                  >
                    {isRecommended && (
                      <span className="absolute top-3 right-3 text-[9px] font-mono bg-red-600/30 text-red-300 border border-red-500/40 px-2 py-0.5 rounded-full uppercase">
                        Recommended
                      </span>
                    )}
                    <div className="flex items-center gap-2 mb-1">
                      <span className={`text-base font-bold font-mono ${isSelected ? 'text-red-400' : 'text-white'}`}>
                        {g.name}
                      </span>
                    </div>
                    <div className="text-xs font-semibold text-zinc-300 mb-1">{g.title}</div>
                    <p className="text-[11px] text-zinc-400 leading-relaxed">{g.desc}</p>
                  </div>
                );
              })}
            </div>

            <div className="flex justify-between">
              <button
                onClick={() => goToStep(3)}
                className="py-2.5 px-4 rounded-xl bg-[#141a27] text-zinc-300 text-xs font-medium flex items-center gap-1.5"
              >
                <ArrowLeft className="w-4 h-4" /> Back
              </button>
              <button
                onClick={handleSaveGoal}
                disabled={loading}
                className="py-2.5 px-6 rounded-xl bg-red-600 hover:bg-red-500 text-white font-semibold text-sm flex items-center gap-2 cursor-pointer shadow-lg shadow-red-950/40"
              >
                <span>Confirm Goal & Setup Training</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {/* STEP 5: TRAINING PROFILE & AVAILABILITY */}
        {step === 5 && (
          <div className="bg-[#0e131d] border border-[#1d2638] rounded-2xl p-6 md:p-8 shadow-xl">
            <div className="flex items-center gap-3 mb-6">
              <div className="w-10 h-10 rounded-xl bg-red-500/10 border border-red-500/30 flex items-center justify-center text-red-500">
                <Dumbbell className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-lg font-bold text-white font-mono">Training Profile</h2>
                <p className="text-xs text-zinc-400">Configure realistic workout constraints and equipment access</p>
              </div>
            </div>

            <div className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-mono uppercase text-zinc-400 mb-1">Lifting Experience</label>
                  <select
                    value={trainingData.experience}
                    onChange={(e) => setTrainingData({ ...trainingData, experience: e.target.value })}
                    className="w-full px-3 py-2.5 rounded-xl bg-[#141a27] border border-[#232c42] text-white text-xs font-mono"
                  >
                    <option value="beginner">Beginner (&lt;1 year)</option>
                    <option value="intermediate">Intermediate (1-3 years)</option>
                    <option value="advanced">Advanced (3+ years)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-mono uppercase text-zinc-400 mb-1">Available Days / Week</label>
                  <select
                    value={trainingData.available_days}
                    onChange={(e) => setTrainingData({ ...trainingData, available_days: parseInt(e.target.value) })}
                    className="w-full px-3 py-2.5 rounded-xl bg-[#141a27] border border-[#232c42] text-white text-xs font-mono"
                  >
                    <option value="2">2 Days (Full Body A/B)</option>
                    <option value="3">3 Days (Full Body 3x)</option>
                    <option value="4">4 Days (Upper / Lower)</option>
                    <option value="5">5 Days (U/L + PPL)</option>
                    <option value="6">6 Days (PPL x2)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-mono uppercase text-zinc-400 mb-1">Session Duration</label>
                  <select
                    value={trainingData.workout_duration}
                    onChange={(e) => setTrainingData({ ...trainingData, workout_duration: parseInt(e.target.value) })}
                    className="w-full px-3 py-2.5 rounded-xl bg-[#141a27] border border-[#232c42] text-white text-xs font-mono"
                  >
                    <option value="30">30 minutes</option>
                    <option value="45">45 minutes</option>
                    <option value="60">60 minutes</option>
                    <option value="75">75 minutes</option>
                    <option value="90">90 minutes</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-mono uppercase text-zinc-400 mb-1">Training Location</label>
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { id: 'commercial_gym', label: 'Commercial Gym' },
                    { id: 'home_gym', label: 'Home Gym' },
                    { id: 'both', label: 'Flexible / Both' },
                  ].map((loc) => (
                    <button
                      key={loc.id}
                      type="button"
                      onClick={() => setTrainingData({ ...trainingData, training_location: loc.id })}
                      className={`py-2 px-3 rounded-lg border text-xs font-mono transition-colors ${
                        trainingData.training_location === loc.id
                          ? 'bg-red-600/20 border-red-500 text-red-300'
                          : 'bg-[#141a27] border-[#222c42] text-zinc-400 hover:text-white'
                      }`}
                    >
                      {loc.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-mono uppercase text-zinc-400 mb-1">
                  Physical Limitations &amp; Injuries (e.g. Lower Back, Shoulder, Knees)
                </label>
                <input
                  type="text"
                  placeholder="e.g. Mild lower back sensitivity, avoid heavy spinal loading"
                  value={trainingData.injuries_limitations}
                  onChange={(e) => setTrainingData({ ...trainingData, injuries_limitations: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#141a27] border border-[#232c42] text-white text-xs font-mono"
                />
              </div>

              {/* Fitbod-Style Muscle Group Selector (Image 3) */}
              <div className="pt-6 border-t border-slate-800/80">
                <MuscleSelector
                  title="Target Focus & Recent Muscle Groups"
                  description="To personalize your initial split, select the muscle groups you want to prioritize or trained recently."
                  selected={trainingData.target_muscles || []}
                  onChange={(selected) => setTrainingData({ ...trainingData, target_muscles: selected })}
                />
              </div>
            </div>

            <div className="mt-8 flex justify-between">
              <button
                onClick={() => goToStep(4)}
                className="py-2.5 px-4 rounded-xl bg-[#141a27] text-zinc-300 text-xs font-medium flex items-center gap-1.5"
              >
                <ArrowLeft className="w-4 h-4" /> Back
              </button>
              <button
                onClick={handleSaveTraining}
                disabled={loading}
                className="py-2.5 px-6 rounded-xl bg-red-600 hover:bg-red-500 text-white font-semibold text-sm flex items-center gap-2 cursor-pointer shadow-lg shadow-red-950/40"
              >
                <span>Continue to Nutrition</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {/* STEP 6: NUTRITION PROFILE & BUDGET */}
        {step === 6 && (
          <div className="bg-[#0e131d] border border-[#1d2638] rounded-2xl p-6 md:p-8 shadow-xl">
            <div className="flex items-center gap-3 mb-6">
              <div className="w-10 h-10 rounded-xl bg-red-500/10 border border-red-500/30 flex items-center justify-center text-red-500">
                <UtensilsCrossed className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-lg font-bold text-white font-mono">Nutrition &amp; Budget Profile</h2>
                <p className="text-xs text-zinc-400">Tailored to real dietary habits, affordable staples, and grocery budget</p>
              </div>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-xs font-mono uppercase text-zinc-400 mb-1.5">Diet Type</label>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {[
                    { id: 'non_vegetarian', label: 'Non-Vegetarian' },
                    { id: 'eggetarian', label: 'Eggetarian' },
                    { id: 'vegetarian', label: 'Vegetarian' },
                    { id: 'vegan', label: 'Vegan' },
                  ].map((diet) => (
                    <button
                      key={diet.id}
                      type="button"
                      onClick={() => setNutritionData({ ...nutritionData, diet_type: diet.id })}
                      className={`py-2 px-3 rounded-lg border text-xs font-mono transition-colors ${
                        nutritionData.diet_type === diet.id
                          ? 'bg-red-600/20 border-red-500 text-red-300 font-bold'
                          : 'bg-[#141a27] border-[#222c42] text-zinc-400 hover:text-white'
                      }`}
                    >
                      {diet.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-mono uppercase text-zinc-400 mb-1">
                    Daily Food Budget (Currency / Day)
                  </label>
                  <input
                    type="number"
                    value={nutritionData.budget_amount}
                    onChange={(e) => setNutritionData({ ...nutritionData, budget_amount: parseFloat(e.target.value) || 300 })}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#141a27] border border-[#232c42] text-white text-xs font-mono"
                  />
                </div>

                <div>
                  <label className="block text-xs font-mono uppercase text-zinc-400 mb-1">Meals Per Day</label>
                  <select
                    value={nutritionData.meals_per_day}
                    onChange={(e) => setNutritionData({ ...nutritionData, meals_per_day: parseInt(e.target.value) })}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#141a27] border border-[#232c42] text-white text-xs font-mono"
                  >
                    <option value="3">3 Meals (Breakfast, Lunch, Dinner)</option>
                    <option value="4">4 Meals (3 Meals + Pre/Post Fuel)</option>
                    <option value="5">5 Meals (High Frequency)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-mono uppercase text-zinc-400 mb-1">
                  Food Allergies or Intolerances
                </label>
                <input
                  type="text"
                  placeholder="e.g. Lactose intolerant, peanut allergy (leave blank if none)"
                  onChange={(e) => {
                    const list = e.target.value.split(',').map(s => s.trim()).filter(Boolean);
                    setNutritionData({ ...nutritionData, allergies: list });
                  }}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#141a27] border border-[#232c42] text-white text-xs font-mono"
                />
              </div>
            </div>

            <div className="mt-8 flex justify-between">
              <button
                onClick={() => goToStep(5)}
                className="py-2.5 px-4 rounded-xl bg-[#141a27] text-zinc-300 text-xs font-medium flex items-center gap-1.5"
              >
                <ArrowLeft className="w-4 h-4" /> Back
              </button>
              <button
                onClick={handleSaveNutritionAndGenerate}
                disabled={loading}
                className="py-2.5 px-6 rounded-xl bg-gradient-to-r from-red-600 to-red-700 hover:from-red-500 hover:to-red-600 text-white font-semibold text-sm flex items-center gap-2 cursor-pointer shadow-lg shadow-red-950/40"
              >
                {loading ? (
                  <span className="animate-spin w-4 h-4 border-2 border-white border-t-transparent rounded-full" />
                ) : (
                  <>
                    <Sparkles className="w-4 h-4" />
                    <span>Forge My Personalized Plan</span>
                  </>
                )}
              </button>
            </div>
          </div>
        )}

        {/* STEP 7: PERSONALIZED PLAN GENERATION PREVIEW */}
        {step === 7 && (
          <div className="bg-[#0e131d] border border-[#1d2638] rounded-2xl p-6 md:p-8 shadow-xl">
            <div className="flex items-center gap-3 mb-6">
              <div className="w-10 h-10 rounded-xl bg-red-500/10 border border-red-500/30 flex items-center justify-center text-red-500">
                <Sparkles className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-lg font-bold text-white font-mono">Personalized Plan Generated</h2>
                <p className="text-xs text-zinc-400">Synthesized using your body composition, goal, and budget</p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
              {/* Workout Preview */}
              <div className="p-4 rounded-xl bg-[#121724] border border-[#1e273b]">
                <div className="flex items-center justify-between mb-3">
                  <span className="text-xs font-mono font-bold text-red-400 uppercase flex items-center gap-1.5">
                    <Dumbbell className="w-3.5 h-3.5" /> {generatedPlan?.name || 'Workout Split'}
                  </span>
                  <span className="text-[10px] font-mono bg-red-950/40 text-red-300 border border-red-800/30 px-2 py-0.5 rounded">
                    {generatedPlan?.days?.length || 4} Sessions/Wk
                  </span>
                </div>
                <div className="space-y-2">
                  {generatedPlan?.days?.map((d) => (
                    <div key={d.id} className="p-2.5 rounded-lg bg-[#151c2c] border border-[#232e45] text-xs">
                      <div className="font-semibold text-white">{d.day_name}</div>
                      <div className="text-[11px] text-zinc-400 mt-0.5">Focus: {d.target_focus} ({d.exercises?.length || 0} exercises)</div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Nutrition Targets Preview */}
              <div className="p-4 rounded-xl bg-[#121724] border border-[#1e273b]">
                <div className="flex items-center justify-between mb-3">
                  <span className="text-xs font-mono font-bold text-emerald-400 uppercase flex items-center gap-1.5">
                    <UtensilsCrossed className="w-3.5 h-3.5" /> Daily Nutrition Targets
                  </span>
                  <span className="text-[10px] font-mono bg-emerald-950/40 text-emerald-300 border border-emerald-800/30 px-2 py-0.5 rounded">
                    {generatedMealPlan?.daily_calorie_target || 2400} kcal
                  </span>
                </div>
                <div className="grid grid-cols-3 gap-2 mb-3">
                  <div className="p-2 rounded-lg bg-[#151c2c] border border-[#232e45] text-center">
                    <span className="text-[10px] text-zinc-400 block font-mono">Protein</span>
                    <span className="font-bold text-white text-sm font-mono">{generatedMealPlan?.protein_target || 160}g</span>
                  </div>
                  <div className="p-2 rounded-lg bg-[#151c2c] border border-[#232e45] text-center">
                    <span className="text-[10px] text-zinc-400 block font-mono">Carbs</span>
                    <span className="font-bold text-white text-sm font-mono">{generatedMealPlan?.carbs_target || 250}g</span>
                  </div>
                  <div className="p-2 rounded-lg bg-[#151c2c] border border-[#232e45] text-center">
                    <span className="text-[10px] text-zinc-400 block font-mono">Fats</span>
                    <span className="font-bold text-white text-sm font-mono">{generatedMealPlan?.fat_target || 70}g</span>
                  </div>
                </div>
                <div className="text-[11px] text-zinc-400 space-y-1">
                  <div className="flex justify-between">
                    <span>Hydration Target:</span>
                    <span className="text-white font-mono">{generatedMealPlan?.water_target_ml || 3500} ml/day</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Planned Meals:</span>
                    <span className="text-white font-mono">{generatedMealPlan?.meals?.length || 4} balanced meals</span>
                  </div>
                </div>
              </div>
            </div>

            <div className="flex justify-between">
              <button
                onClick={() => goToStep(6)}
                className="py-2.5 px-4 rounded-xl bg-[#141a27] text-zinc-300 text-xs font-medium flex items-center gap-1.5"
              >
                <ArrowLeft className="w-4 h-4" /> Back
              </button>
              <button
                onClick={() => goToStep(8)}
                className="py-2.5 px-6 rounded-xl bg-red-600 hover:bg-red-500 text-white font-semibold text-sm flex items-center gap-2 cursor-pointer shadow-lg shadow-red-950/40"
              >
                <span>Finalize & Launch</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {/* STEP 8: LAUNCH COMMAND CENTER */}
        {step === 8 && (
          <div className="bg-[#0e131d] border border-[#1d2638] rounded-2xl p-8 text-center shadow-2xl">
            <div className="w-16 h-16 rounded-3xl bg-gradient-to-br from-red-600 to-red-800 flex items-center justify-center shadow-xl shadow-red-950/60 mx-auto mb-5">
              <Zap className="w-8 h-8 text-white" />
            </div>
            <h2 className="text-2xl font-bold font-mono text-white mb-2">
              IRON FORGE INITIALIZED
            </h2>
            <p className="text-sm text-zinc-400 max-w-md mx-auto mb-6 leading-relaxed">
              Your profile, InBody metrics, training split, and nutritional targets are synchronized.
              FORGE AI has indexed your personal fitness context.
            </p>

            <button
              onClick={handleFinishOnboarding}
              disabled={loading}
              className="py-3.5 px-8 rounded-xl bg-gradient-to-r from-red-600 to-red-700 hover:from-red-500 hover:to-red-600 text-white font-bold text-sm shadow-xl shadow-red-950/60 transition-transform hover:scale-105 cursor-pointer inline-flex items-center gap-2"
            >
              <span>Enter Command Center</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>

      <div className="max-w-3xl mx-auto w-full text-center mt-6 text-xs text-zinc-400 font-mono">
        IRON FORGE • Autonomous Personal Fitness Architecture
      </div>
    </div>
  );
};
