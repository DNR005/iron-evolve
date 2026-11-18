import React, { useState, useEffect } from 'react';
import { nutritionAPI } from '../api/client';
import {
  UtensilsCrossed,
  Droplets,
  Flame,
  Search,
  Plus,
  CheckCircle2,
  Calendar,
  Sparkles,
  DollarSign,
  Coffee,
  Check,
  AlertCircle
} from 'lucide-react';

export const Fuel = () => {
  const [targets, setTargets] = useState(null);
  const [mealPlan, setMealPlan] = useState(null);
  const [foodLogsData, setFoodLogsData] = useState(null);
  const [waterData, setWaterData] = useState(null);
  const [loading, setLoading] = useState(true);

  // Food Search & Log State
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [selectedMealSlot, setSelectedMealSlot] = useState('Breakfast');
  const [selectedFood, setSelectedFood] = useState(null);
  const [portionAmount, setPortionAmount] = useState(1.0);
  const [logSuccess, setLogSuccess] = useState('');

  // Custom Food Modal State
  const [showCustomModal, setShowCustomModal] = useState(false);
  const [customFoodForm, setCustomFoodForm] = useState({
    name: '',
    serving_size: 100,
    serving_unit: 'g',
    calories: 200,
    protein: 20,
    carbs: 20,
    fat: 5,
  });

  const fetchData = async () => {
    try {
      setLoading(true);
      const [tRes, mpRes, flRes, wRes] = await Promise.all([
        nutritionAPI.getTargets(),
        nutritionAPI.getMealPlan(),
        nutritionAPI.getFoodLogs(),
        nutritionAPI.getWaterLogs(),
      ]);
      setTargets(tRes.data);
      setMealPlan(mpRes.data);
      setFoodLogsData(flRes.data);
      setWaterData(wRes.data);
    } catch (err) {
      console.error('Error fetching fuel data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleSearchFoods = async (q) => {
    setSearchQuery(q);
    if (q.trim().length > 1) {
      try {
        const res = await nutritionAPI.getFoods(q);
        setSearchResults(res.data);
      } catch (err) {
        console.error(err);
      }
    } else {
      setSearchResults([]);
    }
  };

  const handleLogFood = async (food) => {
    try {
      const mult = portionAmount;
      await nutritionAPI.logFood({
        meal_name: selectedMealSlot,
        food_name: food.name,
        portion_amount: portionAmount,
        portion_unit: food.serving_unit || 'serving',
        calories: Math.round(food.calories * mult),
        protein: Math.round(food.protein * mult * 10) / 10,
        carbs: Math.round(food.carbs * mult * 10) / 10,
        fat: Math.round(food.fat * mult * 10) / 10,
      });
      setLogSuccess(`Logged ${food.name} to ${selectedMealSlot}!`);
      setTimeout(() => setLogSuccess(''), 3000);
      setSelectedFood(null);
      setSearchQuery('');
      setSearchResults([]);

      // Refresh logs
      const flRes = await nutritionAPI.getFoodLogs();
      setFoodLogsData(flRes.data);
    } catch (err) {
      console.error(err);
    }
  };

  const handleCreateCustomFood = async (e) => {
    e.preventDefault();
    try {
      const res = await nutritionAPI.addCustomFood(customFoodForm);
      setShowCustomModal(false);
      handleLogFood(res.data);
    } catch (err) {
      console.error(err);
    }
  };

  const handleLogWater = async (amount) => {
    try {
      await nutritionAPI.logWater(amount);
      const wRes = await nutritionAPI.getWaterLogs();
      setWaterData(wRes.data);
    } catch (err) {
      console.error(err);
    }
  };

  if (loading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <div className="w-10 h-10 border-3 border-red-500 border-t-transparent rounded-full animate-spin" />
          <span className="text-xs font-mono uppercase tracking-wider text-zinc-400">Loading Nutrition Architecture...</span>
        </div>
      </div>
    );
  }

  const totals = foodLogsData?.totals || {};
  const remaining = foodLogsData?.remaining || {};

  return (
    <div className="space-y-6">
      {/* Banner */}
      <div className="p-6 rounded-2xl bg-gradient-to-r from-[#121622] via-[#0f131d] to-[#0a0d15] border border-[#1e2638] flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-lg">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <UtensilsCrossed className="w-4 h-4 text-emerald-500" />
            <span className="text-xs font-mono uppercase tracking-wider text-emerald-400 font-bold">
              Metabolic Nutrition &amp; Fuel Engine
            </span>
          </div>
          <h1 className="text-2xl font-bold font-mono text-white">Daily Fuel Matrix</h1>
          <p className="text-xs text-zinc-400 mt-1">Calculated via Katch-McArdle Lean Mass Formulation</p>
        </div>

        {/* Quick Water Widget */}
        <div className="flex items-center gap-3 p-3 rounded-2xl bg-[#141a27] border border-[#232d44]">
          <Droplets className="w-6 h-6 text-blue-400" />
          <div>
            <div className="text-sm font-bold font-mono text-white">
              {waterData?.total_ml || 0} / {waterData?.target_ml || 3500} ml
            </div>
            <div className="flex items-center gap-1.5 mt-1">
              <button
                onClick={() => handleLogWater(250)}
                className="py-1 px-2 rounded-md bg-[#1f273b] hover:bg-blue-600/30 text-[10px] font-mono text-blue-300 border border-blue-500/30 cursor-pointer"
              >
                +250ml
              </button>
              <button
                onClick={() => handleLogWater(500)}
                className="py-1 px-2 rounded-md bg-[#1f273b] hover:bg-blue-600/30 text-[10px] font-mono text-blue-300 border border-blue-500/30 cursor-pointer"
              >
                +500ml
              </button>
            </div>
          </div>
        </div>
      </div>

      {logSuccess && (
        <div className="p-3.5 rounded-xl bg-emerald-950/40 border border-emerald-500/40 text-emerald-300 text-xs flex items-center gap-2 font-mono">
          <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          <span>{logSuccess}</span>
        </div>
      )}

      {/* Target Breakdown Grid (Consumed vs Target vs Remaining) */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {/* Calories */}
        <div className="p-4 rounded-xl bg-[#0e131d] border border-[#1e2638]">
          <div className="flex items-center justify-between text-xs font-mono text-zinc-400 mb-1">
            <span>Calories</span>
            <Flame className="w-3.5 h-3.5 text-amber-500" />
          </div>
          <div className="text-xl font-bold font-mono text-white">
            {totals.calories || 0} <span className="text-xs text-zinc-400 font-normal">/ {targets?.daily_calorie_target}</span>
          </div>
          <div className="text-[11px] font-mono text-amber-400 mt-1">
            {remaining.calories || 0} kcal remaining
          </div>
        </div>

        {/* Protein */}
        <div className="p-4 rounded-xl bg-[#0e131d] border border-[#1e2638]">
          <div className="flex items-center justify-between text-xs font-mono text-zinc-400 mb-1">
            <span>Protein</span>
            <UtensilsCrossed className="w-3.5 h-3.5 text-red-500" />
          </div>
          <div className="text-xl font-bold font-mono text-white">
            {totals.protein || 0}g <span className="text-xs text-zinc-400 font-normal">/ {targets?.protein_target}g</span>
          </div>
          <div className="text-[11px] font-mono text-red-400 mt-1">
            {remaining.protein || 0}g remaining
          </div>
        </div>

        {/* Carbs */}
        <div className="p-4 rounded-xl bg-[#0e131d] border border-[#1e2638]">
          <div className="flex items-center justify-between text-xs font-mono text-zinc-400 mb-1">
            <span>Carbohydrates</span>
            <span className="text-xs text-blue-400">⚡</span>
          </div>
          <div className="text-xl font-bold font-mono text-white">
            {totals.carbs || 0}g <span className="text-xs text-zinc-400 font-normal">/ {targets?.carbs_target}g</span>
          </div>
          <div className="text-[11px] font-mono text-blue-400 mt-1">
            {remaining.carbs || 0}g remaining
          </div>
        </div>

        {/* Fat */}
        <div className="p-4 rounded-xl bg-[#0e131d] border border-[#1e2638]">
          <div className="flex items-center justify-between text-xs font-mono text-zinc-400 mb-1">
            <span>Fats</span>
            <span className="text-xs text-purple-400">💧</span>
          </div>
          <div className="text-xl font-bold font-mono text-white">
            {totals.fat || 0}g <span className="text-xs text-zinc-400 font-normal">/ {targets?.fat_target}g</span>
          </div>
          <div className="text-[11px] font-mono text-purple-400 mt-1">
            {remaining.fat || 0}g remaining
          </div>
        </div>
      </div>

      {/* Main Grid: Food Logger & Meal Plan */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Food Search and Logging */}
        <div className="lg:col-span-6 space-y-4">
          <div className="p-6 rounded-2xl bg-[#0e131d] border border-[#1e2638] shadow-lg">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-base font-bold font-mono text-white flex items-center gap-2">
                <Search className="w-4 h-4 text-red-500" /> Log Food &amp; Fuel
              </h2>
              <button
                onClick={() => setShowCustomModal(true)}
                className="py-1 px-3 rounded-lg bg-[#141a27] hover:bg-[#1a2336] border border-[#232d44] text-[11px] font-mono text-zinc-300 hover:text-white cursor-pointer"
              >
                + Custom Food
              </button>
            </div>

            {/* Meal Slot Selector */}
            <div className="grid grid-cols-4 gap-2 mb-4">
              {['Breakfast', 'Lunch', 'Dinner', 'Snack'].map((slot) => (
                <button
                  key={slot}
                  onClick={() => setSelectedMealSlot(slot)}
                  className={`py-1.5 px-2 rounded-lg text-xs font-mono transition-colors ${
                    selectedMealSlot === slot
                      ? 'bg-red-600/30 border border-red-500 text-red-300 font-bold'
                      : 'bg-[#141a27] border border-[#212a3d] text-zinc-400 hover:text-white'
                  }`}
                >
                  {slot}
                </button>
              ))}
            </div>

            {/* Search Input */}
            <div className="relative mb-3">
              <Search className="w-4 h-4 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Search database (e.g. Eggs, Chicken, Soya, Oats, Rice, Paneer)..."
                value={searchQuery}
                onChange={(e) => handleSearchFoods(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[#141a27] border border-[#232c42] text-white text-xs font-mono placeholder-zinc-400 focus:outline-none focus:border-red-500"
              />
            </div>

            {/* Search Dropdown Results */}
            {searchResults.length > 0 && (
              <div className="max-h-56 overflow-y-auto space-y-1.5 p-2 rounded-xl bg-[#121724] border border-[#212b40] mb-4">
                {searchResults.map((f) => (
                  <div
                    key={f.id}
                    onClick={() => setSelectedFood(f)}
                    className="p-2 rounded-lg bg-[#151c2c] hover:bg-red-950/20 border border-[#232e45] hover:border-red-500/40 cursor-pointer flex items-center justify-between text-xs"
                  >
                    <div>
                      <span className="font-semibold text-white">{f.name}</span>
                      <span className="text-[10px] font-mono text-zinc-400 block">
                        {f.serving_size}{f.serving_unit} • {f.calories} kcal • P:{f.protein}g C:{f.carbs}g F:{f.fat}g
                      </span>
                    </div>
                    <span className="text-red-400 text-xs font-mono font-bold">+ Select</span>
                  </div>
                ))}
              </div>
            )}

            {/* Selected Food Logging Box */}
            {selectedFood && (
              <div className="p-4 rounded-xl bg-gradient-to-r from-red-950/20 to-[#141b29] border border-red-800/40 mb-4">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-bold text-white">{selectedFood.name}</span>
                  <span className="text-[10px] font-mono text-zinc-400">Adding to {selectedMealSlot}</span>
                </div>
                <div className="flex items-center gap-3">
                  <div className="flex-1">
                    <label className="text-[10px] font-mono text-zinc-400 block mb-1">Serving Multiple</label>
                    <input
                      type="number"
                      step="0.1"
                      value={portionAmount}
                      onChange={(e) => setPortionAmount(parseFloat(e.target.value) || 1.0)}
                      className="w-full px-3 py-1.5 rounded-lg bg-[#0d121c] border border-[#232d44] text-white text-xs font-mono"
                    />
                  </div>
                  <button
                    onClick={() => handleLogFood(selectedFood)}
                    className="mt-4 py-2 px-5 rounded-lg bg-red-600 hover:bg-red-500 text-white font-semibold text-xs font-mono cursor-pointer"
                  >
                    Confirm Log
                  </button>
                </div>
              </div>
            )}

            {/* Today's Logged Items */}
            <div className="pt-4 border-t border-[#1d2638]">
              <div className="text-xs font-mono uppercase text-zinc-400 font-semibold mb-2">
                Today's Logged Meals ({foodLogsData?.logs?.length || 0})
              </div>
              <div className="space-y-1.5 max-h-60 overflow-y-auto pr-1">
                {foodLogsData?.logs?.length ? (
                  foodLogsData.logs.map((log) => (
                    <div key={log.id} className="p-2 rounded-lg bg-[#131926] border border-[#1f283d] flex items-center justify-between text-xs">
                      <div>
                        <span className="text-zinc-400 text-[10px] font-mono uppercase block">{log.meal_name}</span>
                        <span className="font-semibold text-white">{log.food_name}</span>
                      </div>
                      <div className="text-right font-mono text-[11px]">
                        <span className="text-amber-400 font-bold block">{log.calories} kcal</span>
                        <span className="text-zinc-400 text-[10px]">P:{log.protein}g C:{log.carbs}g F:{log.fat}g</span>
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="text-center py-4 text-xs text-zinc-400 italic">No food logged yet today.</div>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: Generated Meal Plan with Portion Sizes & Cost */}
        <div className="lg:col-span-6 space-y-4">
          <div className="p-6 rounded-2xl bg-[#0e131d] border border-[#1e2638] shadow-lg">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="text-base font-bold font-mono text-white flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-purple-400" /> Prescribed Meal Plan
                </h2>
                <p className="text-xs text-zinc-400 mt-0.5">Budget-aware portions tailored to your daily caloric target</p>
              </div>
            </div>

            <div className="space-y-3.5 max-h-[520px] overflow-y-auto pr-1">
              {mealPlan?.meals?.map((meal) => (
                <div key={meal.id} className="p-4 rounded-xl bg-[#121724] border border-[#1f283d]">
                  <div className="flex items-center justify-between pb-2 mb-2 border-b border-[#1b2233]">
                    <span className="text-xs font-bold font-mono text-white">{meal.name}</span>
                    <div className="flex items-center gap-2 text-[10px] font-mono">
                      <span className="text-amber-400 font-bold">{meal.total_calories} kcal</span>
                      <span className="text-zinc-400">~₹{meal.estimated_cost}</span>
                    </div>
                  </div>

                  <div className="space-y-1 mb-2">
                    {meal.items?.map((it, idx) => (
                      <div key={idx} className="flex justify-between text-xs text-zinc-300">
                        <span>• {it.food} ({it.amount}{it.unit})</span>
                        <span className="font-mono text-zinc-400 text-[11px]">{it.calories} kcal (P:{it.protein}g)</span>
                      </div>
                    ))}
                  </div>

                  <div className="text-[10px] text-zinc-400 italic">
                    {meal.cooking_instructions}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Custom Food Creation Modal */}
      {showCustomModal && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-[#0e131d] border border-[#232c42] rounded-2xl p-6 shadow-2xl">
            <div className="flex items-center justify-between pb-3 mb-4 border-b border-[#212b40]">
              <h3 className="text-base font-bold text-white font-mono">Create Custom Food</h3>
              <button onClick={() => setShowCustomModal(false)} className="text-zinc-400 hover:text-white font-mono text-sm">✕</button>
            </div>

            <form onSubmit={handleCreateCustomFood} className="space-y-3">
              <div>
                <label className="text-[10px] font-mono uppercase text-zinc-400 block mb-1">Food Name</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Grandma's Protein Dal"
                  value={customFoodForm.name}
                  onChange={(e) => setCustomFoodForm({ ...customFoodForm, name: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg bg-[#141a27] border border-[#232c42] text-white text-xs font-mono"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-[10px] font-mono uppercase text-zinc-400 block mb-1">Calories (kcal)</label>
                  <input
                    type="number"
                    required
                    value={customFoodForm.calories}
                    onChange={(e) => setCustomFoodForm({ ...customFoodForm, calories: parseInt(e.target.value) || 0 })}
                    className="w-full px-3 py-2 rounded-lg bg-[#141a27] border border-[#232c42] text-white text-xs font-mono"
                  />
                </div>
                <div>
                  <label className="text-[10px] font-mono uppercase text-zinc-400 block mb-1">Protein (g)</label>
                  <input
                    type="number"
                    step="0.1"
                    required
                    value={customFoodForm.protein}
                    onChange={(e) => setCustomFoodForm({ ...customFoodForm, protein: parseFloat(e.target.value) || 0 })}
                    className="w-full px-3 py-2 rounded-lg bg-[#141a27] border border-[#232c42] text-white text-xs font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-[10px] font-mono uppercase text-zinc-400 block mb-1">Carbs (g)</label>
                  <input
                    type="number"
                    step="0.1"
                    required
                    value={customFoodForm.carbs}
                    onChange={(e) => setCustomFoodForm({ ...customFoodForm, carbs: parseFloat(e.target.value) || 0 })}
                    className="w-full px-3 py-2 rounded-lg bg-[#141a27] border border-[#232c42] text-white text-xs font-mono"
                  />
                </div>
                <div>
                  <label className="text-[10px] font-mono uppercase text-zinc-400 block mb-1">Fat (g)</label>
                  <input
                    type="number"
                    step="0.1"
                    required
                    value={customFoodForm.fat}
                    onChange={(e) => setCustomFoodForm({ ...customFoodForm, fat: parseFloat(e.target.value) || 0 })}
                    className="w-full px-3 py-2 rounded-lg bg-[#141a27] border border-[#232c42] text-white text-xs font-mono"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-3">
                <button
                  type="button"
                  onClick={() => setShowCustomModal(false)}
                  className="py-2 px-4 rounded-lg bg-[#141a27] text-zinc-300 text-xs font-mono"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="py-2 px-5 rounded-lg bg-red-600 hover:bg-red-500 text-white font-semibold text-xs font-mono"
                >
                  Save &amp; Log
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
