"use client";

import { useMemo, useState, useEffect } from "react";
import { supabase } from "@/lib/supabase";
import {
  Users, Clipboard, CheckSquare, BarChart2, UserPlus, X,
  Flame, Scale, Heart, Calendar, Dumbbell, Plus, PlusCircle,
  Info, ChevronRight, ChevronLeft, Check, Trash2, Sun, Moon, CheckCircle, AlertCircle,
} from "lucide-react";

type InterfaceMode = "coach" | "client";
type CoachTab = "dashboard" | "roster" | "program_designer";
type ClientTab = "overview" | "workout_plan" | "advanced_checkin" | "progress_hub";
type Sex = "Male" | "Female";
type ClientGroup = "Weight Loss" | "Bodybuilding" | "Mobility" | "Powerlifting";
type ClientStatus = "Urgent Review" | "Standard";
type CyclePhase = "Follicular" | "Luteal" | "Menstruation" | "N/A";

interface ExerciseRow {
  id: string;
  muscleGroup: string;
  exerciseName: string;
  warmUp: string;
  workingSets: string;
  trainingNotes: string;
}

interface TrainingSessionBlock {
  id: string;
  sessionLetter: string;
  sessionTitle: string;
  estimatedDuration: number;
  exercises: ExerciseRow[];
}

interface AdvancedCheckInNode {
  id?: string;
  weekNumber: number;
  date: string;
  weightLogs: { mon: string; tue: string; wed: string; thu: string; fri: string; sat: string; sun: string; };
  actualNutrition: { protein: string; carbs: string; fats: string; calories: number; };
  biofeedback: { motivation: number; stress: number; mood: number; recovery: number; appetite: number; dailyEnergy: number; };
  cyclePhase?: CyclePhase;
  sleepHoursAverage: string;
  restingHeartRateAverage: string;
  measurements: { waist: string; hip: string; thigh: string; arm: string; glutes: string; };
  trainingRating: number;
  notes: { diet: string; training: string; gratitude: string; wins: string; coachQuestions: string; };
}

interface MacroPlan {
  protein: string;
  carbs: string;
  fats: string;
  calories: number;
}

interface ClientTargets {
  gymSessionsPerWeek: number;
  cardioFormat: string;
  stepTargetTraining: string;
  stepTargetRest: string;
  nutritionTrainingDay: MacroPlan;
  nutritionRestDay: MacroPlan;
  untrackedMealsPerWeek: string;
  hevyLogbookLink: string;
  hydrationLitres: string;
  supplementationList: string[];
  coachNotes: string;
}

interface StartingMetrics {
  date: string;
  weight: string;
  waist: string;
  hip: string;
  thigh: string;
  arm: string;
  glutes: string;
}

interface ClientProfile {
  id: string;
  name: string;
  email: string;
  phone: string;
  dob: string;
  emergencyContact: string;
  sex: Sex;
  status: ClientStatus;
  currentPhase: string;
  currentWeek: number;
  clientGroup: ClientGroup;
  targets: ClientTargets;
  trainingProgram: TrainingSessionBlock[];
  startingMetrics: StartingMetrics;
  checkInHistory: AdvancedCheckInNode[];
}

interface OnboardingForm {
  name: string; dob: string; email: string; phone: string; emergencyContact: string;
  sex: Sex; clientGroup: ClientGroup; phase: string; sessionsCount: number;
  cardio: string; stepTrain: string; stepRest: string; hydration: string; supplements: string;
  trainProtein: string; trainCarbs: string; trainFats: string;
  restProtein: string; restCarbs: string; restFats: string;
  startWeight: string; startWaist: string; startHip: string;
  startThigh: string; startArm: string; startGlutes: string;
}

interface ExerciseDraft {
  muscleGroup: string; exerciseName: string; warmUp: string;
  workingSets: string; trainingNotes: string; targetSessionId: string;
}

interface CheckInForm {
  mon: string; tue: string; wed: string; thu: string; fri: string; sat: string; sun: string;
  protein: string; carbs: string; fats: string;
  motivation: number; stress: number; mood: number; recovery: number; appetite: number; dailyEnergy: number;
  cyclePhase: CyclePhase; sleepHoursAverage: string; restingHeartRateAverage: string;
  waist: string; hip: string; thigh: string; arm: string; glutes: string;
  trainingRating: number; diet: string; training: string; gratitude: string; wins: string; coachQuestions: string;
}

const calculateCalories = (p: number, c: number, f: number): number => p * 4 + c * 4 + f * 9;
const today = () => new Date().toISOString().split("T")[0];
const sessionLetter = (i: number) => String.fromCharCode(65 + i);

const defaultOnboardingForm: OnboardingForm = {
  name: "", dob: "", email: "", phone: "", emergencyContact: "", sex: "Female", clientGroup: "Weight Loss",
  phase: "", sessionsCount: 4, cardio: "", stepTrain: "", stepRest: "", hydration: "", supplements: "",
  trainProtein: "150", trainCarbs: "200", trainFats: "60",
  restProtein: "150", restCarbs: "150", restFats: "60",
  startWeight: "", startWaist: "", startHip: "", startThigh: "", startArm: "", startGlutes: "",
};
const defaultExerciseDraft: ExerciseDraft = { muscleGroup: "", exerciseName: "", warmUp: "", workingSets: "", trainingNotes: "", targetSessionId: "" };
const defaultCheckInForm: CheckInForm = {
  mon: "", tue: "", wed: "", thu: "", fri: "", sat: "", sun: "",
  protein: "", carbs: "", fats: "",
  motivation: 5, stress: 5, mood: 5, recovery: 5, appetite: 5, dailyEnergy: 5,
  cyclePhase: "Follicular", sleepHoursAverage: "", restingHeartRateAverage: "",
  waist: "", hip: "", thigh: "", arm: "", glutes: "",
  trainingRating: 5, diet: "", training: "", gratitude: "", wins: "", coachQuestions: "",
};

const coachNav = [
  { id: "dashboard" as CoachTab, label: "Dashboard", icon: BarChart2 },
  { id: "roster" as CoachTab, label: "Clients", icon: Users },
  { id: "program_designer" as CoachTab, label: "Plans & Config", icon: Dumbbell },
];
const clientNav = [
  { id: "overview" as ClientTab, label: "Plan Overview", icon: Clipboard },
  { id: "workout_plan" as ClientTab, label: "Training Plan", icon: Dumbbell },
  { id: "advanced_checkin" as ClientTab, label: "Weekly Check-in", icon: CheckSquare },
  { id: "progress_hub" as ClientTab, label: "Progress Hub", icon: Scale },
];

export default function CompleteFitTrainerProSystem() {
  const [interfaceMode, setInterfaceMode] = useState<InterfaceMode>("coach");
  const [coachTab, setCoachTab] = useState<CoachTab>("dashboard");
  const [clientTab, setClientTab] = useState<ClientTab>("overview");
  const [activeClientIndex, setActiveClientIndex] = useState(0);
  const [clients, setClients] = useState<ClientProfile[]>([]);
  const [loading, setLoading] = useState(true);

  const [isOnboardingOpen, setIsOnboardingOpen] = useState(false);
  const [onboardingStep, setOnboardingStep] = useState(1);
  const [onboarding, setOnboarding] = useState<OnboardingForm>(defaultOnboardingForm);

  const [exerciseDraft, setExerciseDraft] = useState<ExerciseDraft>(defaultExerciseDraft);
  const [newSessionTitle, setNewSessionTitle] = useState("");
  const [checkIn, setCheckIn] = useState<CheckInForm>(defaultCheckInForm);

  const [theme, setTheme] = useState<"light" | "dark">("light");
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: "success" | "error" } | null>(null);

  useEffect(() => {
    const savedTheme = localStorage.getItem("fit-theme") as "light" | "dark" | null;
    if (savedTheme) setTheme(savedTheme);
    if (localStorage.getItem("fit-sidebar-collapsed") === "true") setSidebarCollapsed(true);
  }, []);

  const toggleTheme = () => {
    const next = theme === "light" ? "dark" : "light";
    setTheme(next);
    localStorage.setItem("fit-theme", next);
  };

  const toggleSidebar = () => {
    const next = !sidebarCollapsed;
    setSidebarCollapsed(next);
    localStorage.setItem("fit-sidebar-collapsed", String(next));
  };

  const showToast = (message: string, type: "success" | "error" = "success") => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3500);
  };

  const fetchAllClientsData = async () => {
    try {
      setLoading(true);
      const { data: profiles, error: profileErr } = await supabase
        .from("clients")
        .select(`*, client_targets(*), training_sessions(*, exercise_rows(*)), check_in_nodes(*)`)
        .order("created_at", { ascending: true });

      if (profileErr || !profiles || profiles.length === 0) {
        setClients([]);
        setLoading(false);
        return;
      }

      const formattedProfiles: ClientProfile[] = profiles.map((p: any) => {
        const tgt = p.client_targets?.[0] || {};
        const trainingProgram: TrainingSessionBlock[] = (p.training_sessions || [])
          .map((s: any) => ({
            id: s.id, sessionLetter: s.session_letter, sessionTitle: s.session_title,
            estimatedDuration: s.estimated_duration,
            exercises: (s.exercise_rows || []).map((e: any) => ({
              id: e.id, muscleGroup: e.muscle_group, exerciseName: e.exercise_name,
              warmUp: e.warm_up, workingSets: e.working_sets, trainingNotes: e.training_notes,
            })),
          }))
          .sort((a: any, b: any) => a.sessionLetter.localeCompare(b.sessionLetter));

        const checkInHistory: AdvancedCheckInNode[] = (p.check_in_nodes || [])
          .map((l: any) => ({
            id: l.id, weekNumber: l.week_number, date: l.date,
            weightLogs: l.weight_logs, actualNutrition: l.actual_nutrition,
            biofeedback: l.biofeedback, cyclePhase: l.cycle_phase,
            sleepHoursAverage: l.sleep_hours_average, restingHeartRateAverage: l.resting_heart_rate_average,
            measurements: l.measurements, trainingRating: l.training_rating, notes: l.notes,
          }))
          .sort((a: any, b: any) => b.weekNumber - a.weekNumber);

        return {
          id: p.id, name: p.name, email: p.email, phone: p.phone, dob: p.dob,
          emergencyContact: p.emergency_contact, sex: p.sex, status: p.status,
          currentPhase: p.current_phase, currentWeek: p.current_week, clientGroup: p.client_group,
          startingMetrics: p.starting_metrics || { date: today(), weight: "0", waist: "0", hip: "0", thigh: "0", arm: "0", glutes: "0" },
          targets: {
            gymSessionsPerWeek: tgt.gym_sessions_per_week || 4,
            cardioFormat: tgt.cardio_format || "None Assigned",
            stepTargetTraining: tgt.step_target_training || "10000",
            stepTargetRest: tgt.step_target_rest || "10000",
            untrackedMealsPerWeek: tgt.untracked_meals_per_week || "1",
            hevyLogbookLink: tgt.hevy_logbook_link || "https://hevy.com",
            hydrationLitres: tgt.hydration_litres || "3",
            supplementationList: tgt.supplementation_list || [],
            coachNotes: tgt.coach_notes || "",
            nutritionTrainingDay: tgt.nutrition_training_day || { protein: "150", carbs: "200", fats: "60", calories: 1940 },
            nutritionRestDay: tgt.nutrition_rest_day || { protein: "150", carbs: "150", fats: "60", calories: 1740 },
          },
          trainingProgram,
          checkInHistory,
        };
      });

      setClients(formattedProfiles);
    } catch (err: any) {
      console.error(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchAllClientsData(); }, []);

  const currentClient = useMemo(() => clients[activeClientIndex] || null, [clients, activeClientIndex]);
  const urgentCount = useMemo(() => clients.filter((c) => c.status === "Urgent Review").length, [clients]);

  const openOnboardingWizard = () => {
    setOnboarding(defaultOnboardingForm);
    setOnboardingStep(1);
    setIsOnboardingOpen(true);
  };

  const createMacroPlan = (protein: string, carbs: string, fats: string): MacroPlan => ({
    protein, carbs, fats,
    calories: calculateCalories(Number(protein), Number(carbs), Number(fats)),
  });

  const handleCreateClient = async () => {
    try {
      const metricsPayload = {
        date: today(), weight: onboarding.startWeight || "0", waist: onboarding.startWaist || "0",
        hip: onboarding.startHip || "0", thigh: onboarding.startThigh || "0",
        arm: onboarding.startArm || "0", glutes: onboarding.startGlutes || "0",
      };
      const { data: newRow, error: clientErr } = await supabase.from("clients").insert([{
        name: onboarding.name || "Custom Athlete Focus", email: onboarding.email,
        phone: onboarding.phone || "N/A", dob: onboarding.dob || "mm/dd/yyyy",
        emergency_contact: onboarding.emergencyContact || "N/A", sex: onboarding.sex,
        client_group: onboarding.clientGroup, current_phase: onboarding.phase || "Phase I Base Block Strategy",
        current_week: 1, status: "Standard", starting_metrics: metricsPayload,
      }]).select().single();
      if (clientErr) throw clientErr;

      const { error: targetErr } = await supabase.from("client_targets").insert([{
        client_id: newRow.id, gym_sessions_per_week: onboarding.sessionsCount,
        cardio_format: onboarding.cardio || "None Assigned",
        step_target_training: onboarding.stepTrain || "10000",
        step_target_rest: onboarding.stepRest || "10000",
        hydration_litres: onboarding.hydration || "3", untracked_meals_per_week: "1",
        hevy_logbook_link: "https://hevy.com", coach_notes: "Initial data parameters set.",
        supplementation_list: onboarding.supplements ? onboarding.supplements.split(",").map(s => s.trim()).filter(Boolean) : ["Multivitamin"],
        nutrition_training_day: createMacroPlan(onboarding.trainProtein, onboarding.trainCarbs, onboarding.trainFats),
        nutrition_rest_day: createMacroPlan(onboarding.restProtein, onboarding.restCarbs, onboarding.restFats),
      }]);
      if (targetErr) throw targetErr;

      const { error: sessErr } = await supabase.from("training_sessions").insert(
        Array.from({ length: onboarding.sessionsCount }, (_, idx) => ({
          client_id: newRow.id, session_letter: sessionLetter(idx),
          session_title: `Session ${String(idx + 1).padStart(2, "0")}`,
          estimated_duration: 60, order_index: idx,
        }))
      );
      if (sessErr) throw sessErr;

      setIsOnboardingOpen(false);
      showToast("Client profile created successfully.");
      await fetchAllClientsData();
    } catch (err: any) {
      showToast(err.message, "error");
    }
  };

  const handleAddExercise = async (sessionId: string) => {
    if (!exerciseDraft.exerciseName.trim()) return;
    try {
      const { error } = await supabase.from("exercise_rows").insert([{
        session_id: sessionId, muscle_group: exerciseDraft.muscleGroup || "General",
        exercise_name: exerciseDraft.exerciseName, warm_up: exerciseDraft.warmUp || "None",
        working_sets: exerciseDraft.workingSets || "3 x 10", training_notes: exerciseDraft.trainingNotes || "N/A",
      }]);
      if (error) throw error;
      setExerciseDraft(defaultExerciseDraft);
      showToast("Exercise added.");
      await fetchAllClientsData();
    } catch (err: any) {
      showToast(err.message, "error");
    }
  };

  const handleAddSession = async () => {
    if (!currentClient) return;
    try {
      const currentCount = currentClient.trainingProgram.length;
      const { error } = await supabase.from("training_sessions").insert([{
        client_id: currentClient.id, session_letter: sessionLetter(currentCount),
        session_title: newSessionTitle || `Session ${String(currentCount + 1).padStart(2, "0")}`,
        estimated_duration: 60, order_index: currentCount,
      }]);
      if (error) throw error;
      setNewSessionTitle("");
      showToast("Training session added.");
      await fetchAllClientsData();
    } catch (err: any) {
      showToast(err.message, "error");
    }
  };

  const handleSubmitCheckIn = async (e: { preventDefault(): void }) => {
    e.preventDefault();
    if (!currentClient) return;
    try {
      const { error: nodeErr } = await supabase.from("check_in_nodes").insert([{
        client_id: currentClient.id, week_number: currentClient.currentWeek, date: today(),
        weight_logs: { mon: checkIn.mon, tue: checkIn.tue, wed: checkIn.wed, thu: checkIn.thu, fri: checkIn.fri, sat: checkIn.sat, sun: checkIn.sun },
        actual_nutrition: { protein: checkIn.protein, carbs: checkIn.carbs, fats: checkIn.fats, calories: calculateCalories(Number(checkIn.protein), Number(checkIn.carbs), Number(checkIn.fats)) },
        biofeedback: { motivation: checkIn.motivation, stress: checkIn.stress, mood: checkIn.mood, recovery: checkIn.recovery, appetite: checkIn.appetite, dailyEnergy: checkIn.dailyEnergy },
        cycle_phase: currentClient.sex === "Female" ? checkIn.cyclePhase : "N/A",
        sleep_hours_average: checkIn.sleepHoursAverage, resting_heart_rate_average: checkIn.restingHeartRateAverage,
        measurements: { waist: checkIn.waist, hip: checkIn.hip, thigh: checkIn.thigh, arm: checkIn.arm, glutes: checkIn.glutes },
        training_rating: checkIn.trainingRating,
        notes: { diet: checkIn.diet, training: checkIn.training, gratitude: checkIn.gratitude, wins: checkIn.wins, coachQuestions: checkIn.coachQuestions },
      }]);
      if (nodeErr) throw nodeErr;
      await supabase.from("clients").update({ current_week: currentClient.currentWeek + 1, status: "Urgent Review" }).eq("id", currentClient.id);
      setCheckIn(defaultCheckInForm);
      setClientTab("overview");
      showToast("Check-in submitted successfully.");
      await fetchAllClientsData();
    } catch (err: any) {
      showToast(err.message, "error");
    }
  };

  const handleDeleteClient = async (clientId: string) => {
    if (!confirm("Permanently remove this client account?")) return;
    try {
      const { error } = await supabase.from("clients").delete().eq("id", clientId);
      if (error) throw error;
      setActiveClientIndex(0);
      showToast("Client removed.");
      await fetchAllClientsData();
    } catch (err: any) {
      showToast(err.message, "error");
    }
  };

  const handleResolveUrgency = async (client: ClientProfile) => {
    try {
      const { error } = await supabase.from("clients").update({ status: "Standard" }).eq("id", client.id);
      if (error) throw error;
      showToast(`${client.name} marked as reviewed.`);
      await fetchAllClientsData();
    } catch (err: any) {
      console.error(err.message);
    }
  };

  if (loading) {
    return (
      <div className={theme === "dark" ? "dark" : ""}>
        <div className="flex h-screen w-screen items-center justify-center bg-[#f4f6fa] dark:bg-slate-900 transition-colors duration-300">
          <div className="text-center space-y-3">
            <div className="w-12 h-12 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin mx-auto" />
            <p className="text-xs font-bold text-slate-400 dark:text-slate-500 tracking-wider">Synchronizing cloud data...</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={theme === "dark" ? "dark" : ""}>

      {/* Toast notification */}
      {toast && (
        <div className={`fixed bottom-6 right-6 z-[100] animate-toast-in flex items-center gap-2.5 rounded-2xl px-4 py-3 shadow-2xl text-xs font-bold text-white pointer-events-none ${toast.type === "success" ? "bg-emerald-500" : "bg-rose-500"}`}>
          {toast.type === "success" ? <CheckCircle size={15} /> : <AlertCircle size={15} />}
          {toast.message}
        </div>
      )}

      <div className="flex h-screen overflow-hidden bg-[#f4f6fa] dark:bg-slate-900 font-sans text-[#1e293b] dark:text-slate-100 transition-colors duration-300">

        {/* ── SIDEBAR ───────────────────────────────────────────────────────── */}
        <aside className={`z-20 flex flex-shrink-0 flex-col border-r border-[#e2e8f0] dark:border-slate-700 bg-white dark:bg-slate-900 overflow-hidden transition-all duration-300 ease-in-out animate-slide-in-left ${sidebarCollapsed ? "w-16" : "w-64"}`}>

          {/* Logo + collapse toggle */}
          <div className={`flex items-center border-b border-[#e2e8f0] dark:border-slate-700 flex-shrink-0 ${sidebarCollapsed ? "flex-col gap-2 py-3 px-2" : "justify-between px-4 py-4"}`}>
            <div className={`flex items-center gap-2 ${sidebarCollapsed ? "justify-center" : ""}`}>
              <div className="flex-shrink-0 rounded-xl bg-[#4f46e5] p-2 text-sm font-black text-white shadow-md shadow-indigo-200 dark:shadow-indigo-900/40">FP</div>
              {!sidebarCollapsed && (
                <div>
                  <h1 className="text-base font-bold leading-tight text-[#1e1b4b] dark:text-indigo-200">FitTrainer Pro</h1>
                  <p className="text-[11px] font-medium text-[#64748b] dark:text-slate-400">Management Portal</p>
                </div>
              )}
            </div>
            <button
              onClick={toggleSidebar}
              title={sidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"}
              className="flex-shrink-0 rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-600 dark:hover:text-slate-300 transition-colors"
            >
              {sidebarCollapsed ? <ChevronRight size={14} /> : <ChevronLeft size={14} />}
            </button>
          </div>

          {/* Nav + Quick-Switch (scrollable) */}
          <div className="flex-1 overflow-y-auto py-3 space-y-1 px-2">
            {coachNav.map((item) => {
              const Icon = item.icon;
              const isActive = interfaceMode === "coach" && coachTab === item.id;
              return (
                <button
                  key={item.id}
                  title={sidebarCollapsed ? item.label : undefined}
                  onClick={() => { setInterfaceMode("coach"); setCoachTab(item.id); }}
                  className={`w-full rounded-xl py-3 text-xs font-semibold transition-all duration-150 flex items-center active:scale-[0.97] ${
                    sidebarCollapsed ? "justify-center px-2" : "gap-3 px-4"
                  } ${
                    isActive
                      ? "bg-[#4f46e5] text-white shadow-md shadow-indigo-100 dark:shadow-indigo-900/30"
                      : "text-[#64748b] dark:text-slate-400 hover:bg-[#f8fafc] dark:hover:bg-slate-800 hover:text-[#1e293b] dark:hover:text-slate-100"
                  }`}
                >
                  <Icon size={16} />
                  {!sidebarCollapsed && <span>{item.label}</span>}
                </button>
              );
            })}

            <div className={sidebarCollapsed ? "my-2 border-t border-slate-100 dark:border-slate-700" : "px-4 pb-2 pt-4"}>
              {!sidebarCollapsed && <span className="text-[10px] font-black uppercase tracking-widest text-[#94a3b8] dark:text-slate-600">Client Simulations View</span>}
            </div>

            {clientNav.map((item) => {
              const Icon = item.icon;
              const isActive = interfaceMode === "client" && clientTab === item.id;
              return (
                <button
                  key={item.id}
                  title={sidebarCollapsed ? item.label : undefined}
                  disabled={clients.length === 0}
                  onClick={() => { setInterfaceMode("client"); setClientTab(item.id); }}
                  className={`w-full rounded-xl py-3 text-xs font-semibold transition-all duration-150 flex items-center disabled:opacity-30 active:scale-[0.97] ${
                    sidebarCollapsed ? "justify-center px-2" : "gap-3 px-4"
                  } ${
                    isActive
                      ? "bg-[#6366f1] text-white shadow-md"
                      : "text-[#64748b] dark:text-slate-400 hover:bg-[#f8fafc] dark:hover:bg-slate-800 hover:text-[#1e293b] dark:hover:text-slate-100"
                  }`}
                >
                  <Icon size={16} />
                  {!sidebarCollapsed && <span>{item.label}</span>}
                </button>
              );
            })}

            {/* Client Quick-Switch */}
            {clients.length > 0 && (
              <div className="mt-2">
                {sidebarCollapsed
                  ? <div className="my-2 border-t border-slate-100 dark:border-slate-700" />
                  : <div className="px-4 pb-2 pt-3"><span className="text-[10px] font-black uppercase tracking-widest text-[#94a3b8] dark:text-slate-600">Quick Switch</span></div>
                }
                <div className="space-y-0.5">
                  {clients.map((c, i) => {
                    const initials = c.name.split(" ").map((w: string) => w[0]).join("").slice(0, 2).toUpperCase();
                    const isClientActive = i === activeClientIndex && interfaceMode === "client";
                    return (
                      <button
                        key={c.id}
                        title={sidebarCollapsed ? c.name : undefined}
                        onClick={() => { setActiveClientIndex(i); setInterfaceMode("client"); setClientTab("overview"); }}
                        className={`w-full flex items-center rounded-xl transition-all duration-150 active:scale-[0.97] ${
                          sidebarCollapsed ? "justify-center px-2 py-2" : "gap-3 px-3 py-2"
                        } ${
                          isClientActive
                            ? "bg-indigo-50 dark:bg-indigo-950/40 ring-1 ring-inset ring-indigo-200 dark:ring-indigo-800"
                            : "hover:bg-slate-50 dark:hover:bg-slate-800/60"
                        }`}
                      >
                        <div className={`flex-shrink-0 flex h-7 w-7 items-center justify-center rounded-full text-[10px] font-black transition-colors ${
                          isClientActive ? "bg-indigo-600 text-white" : "bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300"
                        }${c.status === "Urgent Review" && !isClientActive ? " ring-2 ring-rose-400 dark:ring-rose-500" : ""}`}>
                          {initials}
                        </div>
                        {!sidebarCollapsed && (
                          <div className="flex-1 min-w-0 text-left">
                            <p className="text-xs font-semibold truncate text-slate-700 dark:text-slate-200">{c.name}</p>
                            {c.status === "Urgent Review" && <p className="text-[9px] font-bold text-rose-500">Needs Review</p>}
                          </div>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* Bottom: theme toggle + coach profile */}
          <div className="flex-shrink-0 border-t border-[#e2e8f0] dark:border-slate-700 px-2 py-3 space-y-2">
            <button
              title={sidebarCollapsed ? (theme === "light" ? "Dark Mode" : "Light Mode") : undefined}
              onClick={toggleTheme}
              className={`w-full flex items-center rounded-xl py-2.5 text-xs font-semibold transition-all duration-150 text-[#64748b] dark:text-slate-400 hover:bg-[#f8fafc] dark:hover:bg-slate-800 hover:text-[#1e293b] dark:hover:text-slate-100 active:scale-[0.97] ${
                sidebarCollapsed ? "justify-center px-2" : "gap-2 px-4"
              }`}
            >
              {theme === "light" ? <Moon size={15} /> : <Sun size={15} />}
              {!sidebarCollapsed && (theme === "light" ? "Dark Mode" : "Light Mode")}
            </button>

            {sidebarCollapsed ? (
              <div className="flex justify-center py-1">
                <div title="Sarah Green — Head Coach" className="flex h-8 w-8 items-center justify-center rounded-full bg-indigo-100 dark:bg-indigo-900/40 text-xs font-bold text-indigo-700 dark:text-indigo-300 cursor-default">SG</div>
              </div>
            ) : (
              <div className="flex items-center gap-3 rounded-2xl border border-[#e2e8f0] dark:border-slate-700 bg-[#f8fafc] dark:bg-slate-800 p-3 transition-colors">
                <div className="flex h-8 w-8 items-center justify-center rounded-full bg-indigo-100 dark:bg-indigo-900/40 text-xs font-bold text-indigo-700 dark:text-indigo-300">SG</div>
                <div>
                  <h4 className="text-xs font-bold text-[#1e293b] dark:text-slate-100">Sarah Green</h4>
                  <p className="text-[10px] font-medium text-[#64748b] dark:text-slate-400">Head Coach</p>
                </div>
              </div>
            )}
          </div>
        </aside>

        {/* ── COACH VIEW ────────────────────────────────────────────────────── */}
        {interfaceMode === "coach" && (
          <main className="flex-1 overflow-y-auto bg-[#f8fafc] dark:bg-slate-900 p-8 transition-colors duration-300">

            {/* DASHBOARD */}
            {coachTab === "dashboard" && (
              <div className="space-y-8 animate-fade-in">
                <div className="relative flex items-center justify-between overflow-hidden rounded-3xl bg-gradient-to-r from-[#4f46e5] to-[#6366f1] p-6 text-white shadow-lg shadow-indigo-200 dark:shadow-indigo-900/30">
                  <div>
                    <span className="text-xs font-bold uppercase tracking-widest text-indigo-200">System Live Status</span>
                    <h1 className="mt-1 text-2xl font-black">Good morning, Coach!</h1>
                    <p className="mt-1 text-xs text-indigo-100">You have {urgentCount} checking sheets waiting template verification.</p>
                  </div>
                  <button onClick={openOnboardingWizard} className="flex items-center gap-1.5 rounded-xl bg-white px-4 py-2.5 text-xs font-bold text-[#4f46e5] shadow-sm hover:bg-indigo-50 transition-all active:scale-[0.97]">
                    <UserPlus size={14} /> + Onboard Athlete
                  </button>
                </div>

                <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
                  {[
                    { title: "Active Network Volume", value: `${clients.length}`, note: "Active profile cards slots filled.", suffix: "/ 50 Max" },
                    { title: "Compliance Thresholds", value: "94%", note: "Aggregated client adherence values.", accent: "indigo" as const },
                    { title: "Urgent Reviews", value: `${urgentCount}`, note: "Pending check-in submissions queue.", accent: "rose" as const },
                  ].map((card, i) => (
                    <div key={card.title} className="animate-slide-up" style={{ animationDelay: `${i * 80}ms` }}>
                      <StatCard {...card} />
                    </div>
                  ))}
                </div>

                <div className="overflow-hidden rounded-2xl border border-[#e2e8f0] dark:border-slate-700 bg-white dark:bg-slate-800 shadow-sm transition-colors">
                  <div className="border-b border-[#e2e8f0] dark:border-slate-700 bg-[#fafafa] dark:bg-slate-800 px-6 py-4">
                    <h3 className="text-xs font-black uppercase text-[#1e293b] dark:text-slate-100">Athlete Operational Matrix</h3>
                  </div>
                  <table className="w-full text-left text-xs font-medium">
                    <thead>
                      <tr className="bg-[#fafafa] dark:bg-slate-800/80 font-bold uppercase tracking-wider text-[#64748b] dark:text-slate-400 border-b border-[#e2e8f0] dark:border-slate-700">
                        {["Athlete", "Sex", "Strategy Phase", "Latest Weight", "Triage State", ""].map(h => (
                          <th key={h} className={`px-6 py-3.5 ${h === "" ? "text-right" : ""}`}>{h}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#e2e8f0] dark:divide-slate-700">
                      {clients.map((client, index) => (
                        <tr key={client.id} className="transition-colors duration-150 hover:bg-slate-50 dark:hover:bg-slate-700/40">
                          <td className="px-6 py-4 font-bold text-[#0f172a] dark:text-slate-100">{client.name}</td>
                          <td className="px-6 py-4 text-[#64748b] dark:text-slate-400">{client.sex}</td>
                          <td className="px-6 py-4 text-[#64748b] dark:text-slate-400">{client.currentPhase}</td>
                          <td className="px-6 py-4 font-bold dark:text-slate-200">
                            {client.checkInHistory?.[0] ? "Biometrics Logged" : `${client.startingMetrics?.weight || 0} lbs (Start)`}
                          </td>
                          <td className="px-6 py-4">
                            <button
                              onClick={() => handleResolveUrgency(client)}
                              disabled={client.status === "Standard"}
                              className={`rounded-full px-2.5 py-1 text-[9px] font-extrabold uppercase tracking-wider transition-all active:scale-[0.97] ${
                                client.status === "Urgent Review"
                                  ? "bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 ring-1 ring-rose-500/20 hover:bg-rose-100 dark:hover:bg-rose-950/60"
                                  : "bg-slate-100 dark:bg-slate-700 text-slate-400 dark:text-slate-500 cursor-not-allowed"
                              }`}
                            >
                              {client.status === "Urgent Review" ? "Mark Reviewed" : "Resolved"}
                            </button>
                          </td>
                          <td className="px-6 py-4 text-right">
                            <button
                              onClick={() => { setActiveClientIndex(index); setInterfaceMode("client"); setClientTab("overview"); }}
                              className="rounded-xl bg-[#f1f5f9] dark:bg-slate-700 px-3 py-1.5 font-bold text-[#4f46e5] dark:text-indigo-400 transition-all hover:bg-[#e2e8f0] dark:hover:bg-slate-600 active:scale-[0.97]"
                            >
                              Open Portal
                            </button>
                          </td>
                        </tr>
                      ))}
                      {clients.length === 0 && (
                        <tr>
                          <td colSpan={6} className="text-center py-8 text-slate-400 dark:text-slate-500 italic">
                            Roster empty — click &ldquo;+ Onboard Athlete&rdquo; to add the first client.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* ROSTER */}
            {coachTab === "roster" && (
              <div className="space-y-6 animate-fade-in">
                <div className="flex items-center justify-between">
                  <h1 className="text-2xl font-black tracking-tight text-[#1e293b] dark:text-slate-100">Clients Directory</h1>
                  <button onClick={openOnboardingWizard} className="flex items-center gap-1.5 rounded-xl bg-[#4f46e5] px-4 py-2 text-xs font-bold text-white shadow-sm hover:bg-indigo-700 transition-all active:scale-[0.97]">
                    <UserPlus size={14} /> Onboard New Profile
                  </button>
                </div>
                <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
                  {clients.map((client, index) => (
                    <div key={client.id} className="animate-slide-up" style={{ animationDelay: `${index * 60}ms` }}>
                      <div className="flex flex-col justify-between space-y-4 rounded-2xl border border-[#e2e8f0] dark:border-slate-700 bg-white dark:bg-slate-800 p-5 shadow-sm hover:shadow-md dark:hover:shadow-slate-900/40 transition-all duration-200">
                        <div>
                          <div className="flex items-start justify-between">
                            <div>
                              <h3 className="text-base font-bold text-[#1e293b] dark:text-slate-100">{client.name}</h3>
                              <p className="text-[11px] font-medium text-[#64748b] dark:text-slate-400">{client.email} • {client.sex}</p>
                            </div>
                            <span className="rounded bg-indigo-50 dark:bg-indigo-950/40 px-2 py-0.5 text-[9px] font-black uppercase tracking-wider text-indigo-600 dark:text-indigo-400">{client.clientGroup}</span>
                          </div>
                          <div className="mt-3 space-y-1.5 border-t border-slate-100 dark:border-slate-700 pt-3 text-xs text-[#64748b] dark:text-slate-400">
                            <p><strong className="dark:text-slate-300">Phase:</strong> {client.currentPhase}</p>
                            <p><strong className="dark:text-slate-300">Timeline:</strong> Week {client.currentWeek}</p>
                          </div>
                        </div>
                        <div className="flex gap-2">
                          <button onClick={() => { setActiveClientIndex(index); setInterfaceMode("client"); setClientTab("overview"); }} className="flex-1 rounded-xl bg-slate-50 dark:bg-slate-700 py-2 text-xs font-bold text-[#4f46e5] dark:text-indigo-400 transition-colors hover:bg-slate-100 dark:hover:bg-slate-600 active:scale-[0.98]">Review Blueprint</button>
                          <button onClick={() => handleDeleteClient(client.id)} className="p-2 text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/30 border border-transparent rounded-xl transition-colors active:scale-[0.97]"><Trash2 size={14} /></button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* PROGRAM DESIGNER */}
            {coachTab === "program_designer" && (
              <div className="space-y-6 animate-fade-in">
                {clients.length === 0 ? (
                  <div className="bg-white dark:bg-slate-800 p-8 border border-[#e2e8f0] dark:border-slate-700 rounded-2xl text-center text-xs text-slate-400 dark:text-slate-500 font-semibold italic transition-colors">
                    Onboard an athlete profile to begin the program designer.
                  </div>
                ) : (
                  <>
                    <div className="flex items-start justify-between">
                      <div>
                        <h1 className="text-2xl font-black tracking-tight text-[#1e293b] dark:text-slate-100">Program Builder Workspace</h1>
                        <p className="mt-0.5 text-xs text-[#64748b] dark:text-slate-400">Editing plan for: <span className="font-bold text-indigo-600 dark:text-indigo-400">{currentClient?.name}</span></p>
                      </div>
                      <div className="flex gap-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 p-2 shadow-sm transition-colors">
                        <input
                          type="text"
                          placeholder="e.g., Pull Hypertrophy Focus"
                          value={newSessionTitle}
                          onChange={(e) => setNewSessionTitle(e.target.value)}
                          className="rounded-lg border border-slate-200 dark:border-slate-600 bg-slate-50 dark:bg-slate-700 px-3 py-1.5 text-xs font-semibold text-[#334155] dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-400 dark:focus:border-indigo-500 transition-colors placeholder:text-slate-400 dark:placeholder:text-slate-500"
                        />
                        <button onClick={handleAddSession} className="flex items-center gap-1 rounded-lg bg-[#4f46e5] px-3 py-1.5 text-xs font-bold text-white hover:bg-indigo-700 transition-all active:scale-[0.97]"><Plus size={12} /> Append Block</button>
                      </div>
                    </div>

                    <div className="space-y-8">
                      {currentClient?.trainingProgram?.map((session, sessionIdx) => (
                        <div key={session.id} className="animate-slide-up space-y-4 rounded-2xl border border-[#e2e8f0] dark:border-slate-700 bg-white dark:bg-slate-800 p-6 shadow-sm transition-colors" style={{ animationDelay: `${sessionIdx * 80}ms` }}>
                          <div className="flex items-center border-b border-slate-100 dark:border-slate-700 pb-3">
                            <div className="flex items-center gap-3">
                              <div className="flex h-8 w-8 items-center justify-center rounded-xl border border-indigo-100 dark:border-indigo-800 bg-indigo-50 dark:bg-indigo-950/40 text-xs font-black text-[#4f46e5] dark:text-indigo-400">{session.sessionLetter}</div>
                              <h3 className="text-sm font-bold text-[#1e293b] dark:text-slate-100">{session.sessionTitle}</h3>
                            </div>
                          </div>

                          <table className="w-full text-left text-xs font-medium">
                            <thead>
                              <tr className="border-b border-[#e2e8f0] dark:border-slate-700 text-[10px] font-bold uppercase tracking-wider text-[#64748b] dark:text-slate-400">
                                <th className="w-1/5 pb-2">Muscle Group</th>
                                <th className="w-1/4 pb-2">Exercise</th>
                                <th className="w-1/6 pb-2">Warm Up</th>
                                <th className="w-1/6 pb-2">Working Sets</th>
                                <th className="pb-2">Notes</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-[#e2e8f0] dark:divide-slate-700">
                              {session.exercises?.map((ex) => (
                                <tr key={ex.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-700/30 transition-colors">
                                  <td className="py-2.5 font-bold text-[#64748b] dark:text-slate-400">{ex.muscleGroup}</td>
                                  <td className="py-2.5 font-black text-[#1e293b] dark:text-slate-100">{ex.exerciseName}</td>
                                  <td className="py-2.5 font-bold text-amber-600 dark:text-amber-400">{ex.warmUp}</td>
                                  <td className="py-2.5 font-black text-indigo-600 dark:text-indigo-400">{ex.workingSets}</td>
                                  <td className="py-2.5 text-[11px] italic text-[#475569] dark:text-slate-400">{ex.trainingNotes}</td>
                                </tr>
                              ))}
                              {(!session.exercises || session.exercises.length === 0) && (
                                <tr><td colSpan={5} className="py-6 text-center italic text-[#94a3b8] dark:text-slate-500">No exercises yet — use the form below to add rows.</td></tr>
                              )}
                            </tbody>
                          </table>

                          <div className="space-y-3 rounded-xl border border-[#e2e8f0] dark:border-slate-700 bg-[#f8fafc] dark:bg-slate-900/50 p-4 transition-colors">
                            <p className="flex items-center gap-1 text-[10px] font-black uppercase tracking-wider text-indigo-600 dark:text-indigo-400"><PlusCircle size={12} /> Add Exercise Row</p>
                            <div className="grid grid-cols-2 gap-3 text-xs md:grid-cols-4">
                              {(["muscleGroup", "exerciseName", "warmUp", "workingSets"] as const).map((field, i) => (
                                <input
                                  key={field}
                                  type="text"
                                  placeholder={["Muscle Group", "Exercise Name", "Warm Up Sets", "Working Sets"][i]}
                                  value={exerciseDraft.targetSessionId === session.id ? exerciseDraft[field] : ""}
                                  onChange={(e) => setExerciseDraft(p => ({ ...p, targetSessionId: session.id, [field]: e.target.value }))}
                                  className="rounded-lg border border-[#e2e8f0] dark:border-slate-600 bg-white dark:bg-slate-700 p-2 text-[#334155] dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-400 dark:focus:border-indigo-500 transition-colors placeholder:text-slate-400 dark:placeholder:text-slate-500"
                                />
                              ))}
                            </div>
                            <div className="flex items-center gap-2">
                              <input
                                type="text"
                                placeholder="Coaching cues, tempo, or notes..."
                                value={exerciseDraft.targetSessionId === session.id ? exerciseDraft.trainingNotes : ""}
                                onChange={(e) => setExerciseDraft(p => ({ ...p, targetSessionId: session.id, trainingNotes: e.target.value }))}
                                className="flex-1 rounded-lg border border-[#e2e8f0] dark:border-slate-600 bg-white dark:bg-slate-700 p-2 text-xs text-[#334155] dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-400 dark:focus:border-indigo-500 transition-colors placeholder:text-slate-400 dark:placeholder:text-slate-500"
                              />
                              <button onClick={() => handleAddExercise(session.id)} className="rounded-lg bg-[#4f46e5] px-4 py-2 text-xs font-bold text-white hover:bg-indigo-700 transition-all active:scale-[0.97]">Add Row</button>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </>
                )}
              </div>
            )}
          </main>
        )}

        {/* ── CLIENT VIEW ───────────────────────────────────────────────────── */}
        {interfaceMode === "client" && currentClient && (
          <main className="flex-1 overflow-y-auto bg-white dark:bg-slate-900 p-8 transition-colors duration-300">

            {/* PLAN OVERVIEW */}
            {clientTab === "overview" && (
              <div className="space-y-8 animate-fade-in">
                <div className="flex items-center justify-between border-b border-[#e2e8f0] dark:border-slate-700 pb-4">
                  <div>
                    <h1 className="text-3xl font-black tracking-tight text-[#1e293b] dark:text-slate-100">{currentClient.name}</h1>
                    <p className="mt-0.5 text-xs text-[#64748b] dark:text-slate-400">{currentClient.currentPhase} · Week {currentClient.currentWeek}</p>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-8 lg:grid-cols-2">
                  <div className="animate-slide-up space-y-4 rounded-3xl border border-[#e2e8f0] dark:border-slate-700 bg-[#f8fafc] dark:bg-slate-800 p-6 transition-colors">
                    <h3 className="flex items-center gap-1.5 text-xs font-black uppercase tracking-widest text-[#4f46e5] dark:text-indigo-400"><Flame size={14} /> Calorie & Macro Targets</h3>
                    <div className="grid grid-cols-2 gap-4">
                      <MetricTile label="Training Day" value={`${currentClient.targets?.nutritionTrainingDay?.calories || 0} kcal`} />
                      <MetricTile label="Rest Day" value={`${currentClient.targets?.nutritionRestDay?.calories || 0} kcal`} />
                    </div>
                    <div className="grid grid-cols-3 gap-2 rounded-xl border border-[#e2e8f0] dark:border-slate-700 bg-white dark:bg-slate-700 p-3 text-center text-xs font-bold transition-colors">
                      <MacroCell label="Protein" value={`${currentClient.targets?.nutritionTrainingDay?.protein || 0}g`} />
                      <MacroCell label="Carbs" value={`${currentClient.targets?.nutritionTrainingDay?.carbs || 0}g`} />
                      <MacroCell label="Fats" value={`${currentClient.targets?.nutritionTrainingDay?.fats || 0}g`} />
                    </div>
                  </div>

                  <div className="animate-slide-up space-y-4 rounded-3xl border border-[#e2e8f0] dark:border-slate-700 bg-[#f8fafc] dark:bg-slate-800 p-6 transition-colors" style={{ animationDelay: "80ms" }}>
                    <h3 className="flex items-center gap-1.5 text-xs font-black uppercase tracking-widest text-[#4f46e5] dark:text-indigo-400"><Heart size={14} /> Health & Supplementation</h3>
                    <div className="grid grid-cols-2 gap-3">
                      <MetricTile label="Hydration" value={`${currentClient.targets?.hydrationLitres || 3}L / Day`} />
                      <MetricTile label="Flex Meals" value={`${currentClient.targets?.untrackedMealsPerWeek || 1}x / Week`} />
                    </div>
                    <div className="rounded-xl border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-700 p-4 transition-colors">
                      <span className="mb-2 block text-[9px] font-black uppercase tracking-wider text-[#94a3b8] dark:text-slate-500">Supplement Stack</span>
                      <div className="flex flex-wrap gap-1.5">
                        {currentClient.targets?.supplementationList?.map((s, i) => (
                          <span key={i} className="rounded-lg border border-slate-200 dark:border-slate-500 bg-slate-50 dark:bg-slate-600 px-2.5 py-1 text-[10px] font-bold text-slate-600 dark:text-slate-200">{s}</span>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* WORKOUT PLAN */}
            {clientTab === "workout_plan" && (
              <div className="space-y-6 animate-fade-in">
                <h1 className="text-2xl font-black tracking-tight text-[#1e293b] dark:text-slate-100">Training Plan</h1>
                <div className="space-y-6">
                  {currentClient.trainingProgram?.map((session, idx) => (
                    <div key={session.id} className="animate-slide-up rounded-2xl border border-[#e2e8f0] dark:border-slate-700 bg-[#f8fafc] dark:bg-slate-800 p-6 shadow-sm transition-colors" style={{ animationDelay: `${idx * 80}ms` }}>
                      <h3 className="mb-4 flex items-center gap-2 text-base font-bold text-[#1e293b] dark:text-slate-100">
                        <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-indigo-600 text-xs font-black text-white">{session.sessionLetter}</span>
                        {session.sessionTitle}
                      </h3>
                      <table className="w-full text-left text-xs">
                        <thead>
                          <tr className="border-b border-slate-200 dark:border-slate-700 text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                            <th className="pb-2">Muscle</th><th className="pb-2">Exercise</th>
                            <th className="pb-2">Warm Up</th><th className="pb-2">Sets</th><th className="pb-2">Notes</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-200 dark:divide-slate-700 font-semibold">
                          {session.exercises?.map((ex) => (
                            <tr key={ex.id} className="transition-colors hover:bg-white/60 dark:hover:bg-slate-700/30">
                              <td className="py-2.5 font-bold text-slate-500 dark:text-slate-400">{ex.muscleGroup}</td>
                              <td className="py-2.5 font-black text-slate-900 dark:text-slate-100">{ex.exerciseName}</td>
                              <td className="py-2.5 font-bold text-amber-600 dark:text-amber-400">{ex.warmUp}</td>
                              <td className="py-2.5 font-black text-indigo-600 dark:text-indigo-400">{ex.workingSets}</td>
                              <td className="py-2.5 italic text-slate-500 dark:text-slate-400">{ex.trainingNotes}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* WEEKLY CHECK-IN */}
            {clientTab === "advanced_checkin" && (
              <div className="space-y-6 animate-fade-in">
                <div>
                  <h1 className="text-2xl font-black tracking-tight text-[#1e293b] dark:text-slate-100">Weekly Check-In</h1>
                  <p className="mt-0.5 text-xs text-slate-400 dark:text-slate-500">Complete all sections and submit to notify your coach.</p>
                </div>

                <form onSubmit={handleSubmitCheckIn} className="space-y-6">
                  {/* Daily weights */}
                  <div className="space-y-4 rounded-2xl border border-[#e2e8f0] dark:border-slate-700 bg-[#f8fafc] dark:bg-slate-800 p-6 transition-colors">
                    <h3 className="flex items-center gap-1.5 text-xs font-black uppercase tracking-wider text-[#64748b] dark:text-slate-400"><Scale size={14} /> Daily Scale Weight</h3>
                    <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-7">
                      {[["Mon","mon"],["Tue","tue"],["Wed","wed"],["Thu","thu"],["Fri","fri"],["Sat","sat"],["Sun","sun"]].map(([lbl, key]) => (
                        <div key={key} className="rounded-xl border border-[#e2e8f0] dark:border-slate-700 bg-white dark:bg-slate-700 p-3 text-center transition-colors">
                          <label className="mb-1 block text-[10px] font-black uppercase text-slate-400 dark:text-slate-500">{lbl}</label>
                          <input type="text" value={(checkIn as any)[key]} onChange={(e) => setCheckIn(p => ({ ...p, [key]: e.target.value }))} placeholder="0.0" className="w-full rounded-lg border border-slate-200 dark:border-slate-600 bg-slate-50 dark:bg-slate-600 p-1 text-center text-xs font-bold text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 transition-colors" />
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Nutrition */}
                  <div className="space-y-4 rounded-2xl border border-[#e2e8f0] dark:border-slate-700 bg-[#f8fafc] dark:bg-slate-800 p-6 transition-colors">
                    <h3 className="flex items-center gap-1.5 text-xs font-black uppercase tracking-wider text-[#64748b] dark:text-slate-400"><Flame size={14} /> Actual Nutrition Averages</h3>
                    <div className="grid grid-cols-3 gap-4">
                      <TextInput label="Protein (g)" type="number" value={checkIn.protein} onChange={(v) => setCheckIn(p => ({ ...p, protein: v }))} />
                      <TextInput label="Carbohydrates (g)" type="number" value={checkIn.carbs} onChange={(v) => setCheckIn(p => ({ ...p, carbs: v }))} />
                      <TextInput label="Fats (g)" type="number" value={checkIn.fats} onChange={(v) => setCheckIn(p => ({ ...p, fats: v }))} />
                    </div>
                  </div>

                  {/* Biofeedback */}
                  <div className="space-y-6 rounded-2xl border border-[#e2e8f0] dark:border-slate-700 bg-[#f8fafc] dark:bg-slate-800 p-6 transition-colors">
                    <h3 className="flex items-center gap-1.5 text-xs font-black uppercase tracking-wider text-[#64748b] dark:text-slate-400"><Heart size={14} /> Wellbeing Biofeedback</h3>
                    <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                      <div className="space-y-3">
                        {[["Motivation", "motivation"],["Stress", "stress"],["Mood", "mood"],["Recovery", "recovery"],["Appetite", "appetite"],["Daily Energy", "dailyEnergy"]].map(([lbl, key]) => (
                          <div key={key} className="flex items-center justify-between rounded-xl border border-[#e2e8f0] dark:border-slate-700 bg-white dark:bg-slate-700 p-3 transition-colors">
                            <span className="text-xs font-bold text-slate-500 dark:text-slate-400">{lbl} <span className="text-slate-400 dark:text-slate-500">(1–10)</span></span>
                            <input type="number" min="1" max="10" value={(checkIn as any)[key]} onChange={(e) => setCheckIn(p => ({ ...p, [key]: Number(e.target.value) }))} className="w-12 rounded-lg border border-slate-200 dark:border-slate-600 bg-slate-50 dark:bg-slate-600 p-1 text-center text-xs font-bold text-indigo-600 dark:text-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 transition-colors" />
                          </div>
                        ))}
                      </div>

                      <div className="flex flex-col justify-between space-y-4 rounded-2xl border border-[#e2e8f0] dark:border-slate-700 bg-white dark:bg-slate-700 p-4 transition-colors">
                        {currentClient.sex === "Female" ? (
                          <div>
                            <h4 className="flex items-center gap-1 text-xs font-black uppercase text-[#1e293b] dark:text-slate-100"><Calendar size={14} /> Cycle Phase</h4>
                            <select value={checkIn.cyclePhase} onChange={(e) => setCheckIn(p => ({ ...p, cyclePhase: e.target.value as CyclePhase }))} className="mt-2 w-full rounded-lg border border-slate-200 dark:border-slate-600 bg-slate-50 dark:bg-slate-600 p-2 text-xs font-bold text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 transition-colors">
                              <option value="Follicular">Follicular (Week 1–2)</option>
                              <option value="Luteal">Luteal (Week 3–4)</option>
                              <option value="Menstruation">Menstruation</option>
                            </select>
                          </div>
                        ) : (
                          <div className="my-auto rounded-xl border border-dashed border-slate-200 dark:border-slate-600 bg-slate-50 dark:bg-slate-600/30 p-4 text-center">
                            <p className="text-xs italic text-slate-400 dark:text-slate-500">Cycle tracker hidden for male profiles.</p>
                          </div>
                        )}
                        <div className="grid grid-cols-2 gap-3 border-t border-slate-100 dark:border-slate-600 pt-4">
                          <TextInput label="Sleep (hrs)" value={checkIn.sleepHoursAverage} onChange={(v) => setCheckIn(p => ({ ...p, sleepHoursAverage: v }))} placeholder="7.5" />
                          <TextInput label="Resting HR (bpm)" value={checkIn.restingHeartRateAverage} onChange={(v) => setCheckIn(p => ({ ...p, restingHeartRateAverage: v }))} placeholder="63" />
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Measurements */}
                  <div className="space-y-4 rounded-2xl border border-[#e2e8f0] dark:border-slate-700 bg-[#f8fafc] dark:bg-slate-800 p-6 transition-colors">
                    <h3 className="flex items-center gap-1.5 text-xs font-black uppercase tracking-wider text-[#64748b] dark:text-slate-400"><Scale size={14} /> Body Measurements (inches)</h3>
                    <div className="grid grid-cols-2 gap-3 md:grid-cols-5">
                      {[["Waist","waist"],["Hip","hip"],["Thigh","thigh"],["Arm","arm"],["Glutes","glutes"]].map(([lbl, key]) => (
                        <div key={key} className="rounded-xl border border-[#e2e8f0] dark:border-slate-700 bg-white dark:bg-slate-700 p-3 text-center transition-colors">
                          <label className="mb-1 block text-[10px] font-black uppercase text-slate-400 dark:text-slate-500">{lbl}</label>
                          <input type="text" value={(checkIn as any)[key]} onChange={(e) => setCheckIn(p => ({ ...p, [key]: e.target.value }))} placeholder="0.0" className="mt-1 w-full rounded-lg border border-slate-200 dark:border-slate-600 bg-slate-50 dark:bg-slate-600 p-1.5 text-center text-xs font-bold text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 transition-colors" />
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Notes */}
                  <div className="space-y-4 rounded-2xl border border-[#e2e8f0] dark:border-slate-700 bg-[#f8fafc] dark:bg-slate-800 p-6 transition-colors">
                    <h3 className="text-xs font-black uppercase tracking-wider text-[#64748b] dark:text-slate-400">Reflection Notes</h3>
                    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                      <TextAreaField label="Diet Notes" value={checkIn.diet} onChange={(v) => setCheckIn(p => ({ ...p, diet: v }))} />
                      <TextAreaField label="Training Insights" value={checkIn.training} onChange={(v) => setCheckIn(p => ({ ...p, training: v }))} />
                      <TextAreaField label="Weekly Wins" value={checkIn.wins} onChange={(v) => setCheckIn(p => ({ ...p, wins: v }))} />
                      <TextAreaField label="Gratitude / Reflections" value={checkIn.gratitude} onChange={(v) => setCheckIn(p => ({ ...p, gratitude: v }))} />
                    </div>
                    <TextAreaField label="Questions for Coach" value={checkIn.coachQuestions} onChange={(v) => setCheckIn(p => ({ ...p, coachQuestions: v }))} labelClassName="text-indigo-600 dark:text-indigo-400 font-black" />
                  </div>

                  <button type="submit" className="w-full rounded-2xl bg-indigo-600 py-4 text-xs font-black uppercase tracking-widest text-white shadow-lg transition-all hover:bg-indigo-700 active:scale-[0.99]">
                    Submit Weekly Check-In
                  </button>
                </form>
              </div>
            )}

            {/* PROGRESS HUB */}
            {clientTab === "progress_hub" && (
              <div className="space-y-6 animate-fade-in">
                <h1 className="text-2xl font-black tracking-tight text-[#1e293b] dark:text-slate-100">Progress Hub</h1>
                <div className="overflow-x-auto rounded-2xl border border-[#e2e8f0] dark:border-slate-700 bg-[#f8fafc] dark:bg-slate-800 p-6 transition-colors">
                  <table className="w-full text-left text-xs font-semibold">
                    <thead>
                      <tr className="bg-slate-900/10 dark:bg-white/5 text-[9px] font-black uppercase tracking-widest text-[#94a3b8] dark:text-slate-500 border-b border-[#e2e8f0] dark:border-slate-700">
                        {["Milestone", "Waist", "Hip", "Thigh", "Arm", "Glutes"].map(h => <th key={h} className="px-4 py-3">{h}</th>)}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200 dark:divide-slate-700 text-slate-700 dark:text-slate-300">
                      <tr className="bg-slate-50 dark:bg-slate-700/30 italic text-slate-400 dark:text-slate-500">
                        <td className="px-4 py-3 font-bold not-italic text-slate-600 dark:text-slate-400">Baseline ({currentClient?.startingMetrics?.date})</td>
                        {["waist","hip","thigh","arm","glutes"].map(k => <td key={k} className="px-4 py-3">{(currentClient?.startingMetrics as any)?.[k] || 0}"</td>)}
                      </tr>
                      {currentClient?.checkInHistory?.map((entry, i) => (
                        <tr key={i} className="hover:bg-white dark:hover:bg-slate-700/50 transition-colors">
                          <td className="px-4 py-3 font-bold text-indigo-600 dark:text-indigo-400">Week {entry.weekNumber} ({entry.date})</td>
                          {["waist","hip","thigh","arm","glutes"].map(k => <td key={k} className="px-4 py-3 text-slate-900 dark:text-slate-100">{(entry.measurements as any)[k]}"</td>)}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </main>
        )}

        {/* ── ONBOARDING MODAL ──────────────────────────────────────────────── */}
        {isOnboardingOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-sm animate-fade-in">
            <div className="flex max-h-[90vh] w-full max-w-4xl flex-col overflow-hidden rounded-3xl border border-[#e2e8f0] dark:border-slate-700 bg-white dark:bg-slate-800 shadow-2xl animate-scale-in transition-colors">
              {/* Header */}
              <div className="flex items-center justify-between border-b border-[#e2e8f0] dark:border-slate-700 bg-[#f8fafc] dark:bg-slate-900 px-6 py-4">
                <div>
                  <h3 className="text-xl font-black text-[#1e293b] dark:text-slate-100">New Client Onboarding</h3>
                  <p className="mt-0.5 text-xs text-[#64748b] dark:text-slate-400">Complete all 5 stages to build the client profile.</p>
                </div>
                <button onClick={() => setIsOnboardingOpen(false)} className="rounded-lg bg-slate-100 dark:bg-slate-700 p-1.5 text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-600 transition-colors"><X size={16} /></button>
              </div>

              {/* Step indicators */}
              <div className="border-b border-[#e2e8f0] dark:border-slate-700 bg-[#f8fafc] dark:bg-slate-900">
                <div className="flex items-center justify-between px-8 py-3 text-[10px] font-black tracking-widest text-[#94a3b8] dark:text-slate-500">
                  <span>STEP {onboardingStep} OF 5</span>
                  <div className="flex gap-4">
                    {["PERSONAL","HEALTH","FITNESS","GOALS","DATA"].map((name, i) => (
                      <span key={name} className={`transition-colors ${onboardingStep === i + 1 ? "text-[#4f46e5] dark:text-indigo-400" : ""}`}>{i + 1}. {name}</span>
                    ))}
                  </div>
                  <span>{onboardingStep * 20}%</span>
                </div>
                {/* Progress bar */}
                <div className="h-0.5 bg-slate-200 dark:bg-slate-700">
                  <div className="h-0.5 bg-indigo-500 transition-all duration-500 ease-out" style={{ width: `${onboardingStep * 20}%` }} />
                </div>
              </div>

              {/* Content */}
              <div className="grid flex-1 grid-cols-1 gap-6 overflow-y-auto bg-white dark:bg-slate-800 p-6 lg:grid-cols-3 transition-colors">
                <div className="space-y-4 lg:col-span-2">
                  <div key={onboardingStep} className="animate-fade-in">
                    {onboardingStep === 1 && (
                      <div className="space-y-4">
                        <TextInput label="Full Name" value={onboarding.name} onChange={(v) => setOnboarding(p => ({ ...p, name: v }))} />
                        <TextInput label="Email Address" type="email" value={onboarding.email} onChange={(v) => setOnboarding(p => ({ ...p, email: v }))} />
                        <div className="grid grid-cols-2 gap-4">
                          <TextInput label="Phone Number" value={onboarding.phone} onChange={(v) => setOnboarding(p => ({ ...p, phone: v }))} />
                          <TextInput label="Date of Birth" type="date" value={onboarding.dob} onChange={(v) => setOnboarding(p => ({ ...p, dob: v }))} />
                        </div>
                        <TextInput label="Emergency Contact" value={onboarding.emergencyContact} onChange={(v) => setOnboarding(p => ({ ...p, emergencyContact: v }))} />
                      </div>
                    )}
                    {onboardingStep === 2 && (
                      <div className="space-y-4">
                        <div className="grid grid-cols-2 gap-4">
                          <SelectField label="Biological Sex" value={onboarding.sex} onChange={(v) => setOnboarding(p => ({ ...p, sex: v as Sex }))} options={[["Female","Female"],["Male","Male"]]} />
                          <SelectField label="Training Focus" value={onboarding.clientGroup} onChange={(v) => setOnboarding(p => ({ ...p, clientGroup: v as ClientGroup }))} options={[["Weight Loss","Weight Loss"],["Bodybuilding","Bodybuilding"],["Mobility","Mobility"],["Powerlifting","Powerlifting"]]} />
                        </div>
                        <TextInput label="Hydration Target (Litres/day)" value={onboarding.hydration} onChange={(v) => setOnboarding(p => ({ ...p, hydration: v }))} />
                        <TextInput label="Supplements (comma separated)" value={onboarding.supplements} onChange={(v) => setOnboarding(p => ({ ...p, supplements: v }))} />
                      </div>
                    )}
                    {onboardingStep === 3 && (
                      <div className="space-y-4">
                        <div className="grid grid-cols-2 gap-4">
                          <TextInput label="Training Phase Name" value={onboarding.phase} onChange={(v) => setOnboarding(p => ({ ...p, phase: v }))} />
                          <TextInput label="Sessions Per Week" type="number" value={String(onboarding.sessionsCount)} onChange={(v) => setOnboarding(p => ({ ...p, sessionsCount: Number(v) }))} />
                        </div>
                        <TextInput label="Cardio Protocol" value={onboarding.cardio} onChange={(v) => setOnboarding(p => ({ ...p, cardio: v }))} />
                        <div className="grid grid-cols-2 gap-4">
                          <TextInput label="Training Day Step Target" value={onboarding.stepTrain} onChange={(v) => setOnboarding(p => ({ ...p, stepTrain: v }))} />
                          <TextInput label="Rest Day Step Target" value={onboarding.stepRest} onChange={(v) => setOnboarding(p => ({ ...p, stepRest: v }))} />
                        </div>
                      </div>
                    )}
                    {onboardingStep === 4 && (
                      <div className="space-y-4">
                        <p className="text-[10px] font-black uppercase tracking-wider text-indigo-600 dark:text-indigo-400">Nutrition Targets</p>
                        <MacroEditor title="A. Training Day" protein={onboarding.trainProtein} carbs={onboarding.trainCarbs} fats={onboarding.trainFats} onProteinChange={(v) => setOnboarding(p => ({ ...p, trainProtein: v }))} onCarbsChange={(v) => setOnboarding(p => ({ ...p, trainCarbs: v }))} onFatsChange={(v) => setOnboarding(p => ({ ...p, trainFats: v }))} />
                        <MacroEditor title="B. Rest Day" protein={onboarding.restProtein} carbs={onboarding.restCarbs} fats={onboarding.restFats} onProteinChange={(v) => setOnboarding(p => ({ ...p, restProtein: v }))} onCarbsChange={(v) => setOnboarding(p => ({ ...p, restCarbs: v }))} onFatsChange={(v) => setOnboarding(p => ({ ...p, restFats: v }))} />
                      </div>
                    )}
                    {onboardingStep === 5 && (
                      <div className="space-y-4">
                        <p className="text-[10px] font-black uppercase tracking-wider text-indigo-600 dark:text-indigo-400">Baseline Measurements</p>
                        <div className="grid grid-cols-2 gap-4">
                          <TextInput label="Scale Weight" value={onboarding.startWeight} onChange={(v) => setOnboarding(p => ({ ...p, startWeight: v }))} />
                          <TextInput label="Waist" value={onboarding.startWaist} onChange={(v) => setOnboarding(p => ({ ...p, startWaist: v }))} />
                          <TextInput label="Hip" value={onboarding.startHip} onChange={(v) => setOnboarding(p => ({ ...p, startHip: v }))} />
                          <TextInput label="Thigh" value={onboarding.startThigh} onChange={(v) => setOnboarding(p => ({ ...p, startThigh: v }))} />
                          <TextInput label="Arm" value={onboarding.startArm} onChange={(v) => setOnboarding(p => ({ ...p, startArm: v }))} />
                          <TextInput label="Glutes" value={onboarding.startGlutes} onChange={(v) => setOnboarding(p => ({ ...p, startGlutes: v }))} />
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="flex items-center justify-between border-t border-slate-100 dark:border-slate-700 pt-4 mt-6">
                    <button type="button" disabled={onboardingStep === 1} onClick={() => setOnboardingStep(s => s - 1)} className="rounded-xl bg-slate-100 dark:bg-slate-700 px-4 py-2 text-xs font-bold text-slate-500 dark:text-slate-300 disabled:opacity-40 hover:bg-slate-200 dark:hover:bg-slate-600 transition-colors active:scale-[0.97]">Back</button>
                    {onboardingStep < 5 ? (
                      <button type="button" onClick={() => setOnboardingStep(s => s + 1)} className="flex items-center gap-1 rounded-xl bg-[#4f46e5] px-5 py-2.5 text-xs font-bold text-white shadow-sm hover:bg-indigo-700 transition-all active:scale-[0.97]">Save & Next <ChevronRight size={14} /></button>
                    ) : (
                      <button type="button" onClick={handleCreateClient} className="flex items-center gap-1 rounded-xl bg-emerald-600 px-5 py-2.5 text-xs font-bold text-white shadow-sm hover:bg-emerald-700 transition-all active:scale-[0.97]"><Check size={14} /> Create Profile</button>
                    )}
                  </div>
                </div>

                <div className="h-fit space-y-4 rounded-2xl border border-[#e2e8f0] dark:border-slate-700 bg-[#f8fafc] dark:bg-slate-900/60 p-4 transition-colors">
                  <h4 className="flex items-center gap-1 text-xs font-black uppercase tracking-wider text-indigo-900 dark:text-indigo-300"><Info size={14} /> Wizard Guide</h4>
                  <p className="text-[11px] leading-relaxed text-[#64748b] dark:text-slate-400">Complete all 5 steps to build a full client profile. Measurements are used to track progress over time.</p>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

// ── Sub-components ─────────────────────────────────────────────────────────────

function StatCard({ title, value, note, suffix, accent }: { title: string; value: string; note: string; suffix?: string; accent?: "indigo" | "rose"; }) {
  const valueColor = accent === "indigo" ? "text-indigo-600 dark:text-indigo-400" : accent === "rose" ? "text-rose-500 dark:text-rose-400" : "text-[#1e293b] dark:text-slate-100";
  return (
    <div className="rounded-2xl border border-[#e2e8f0] dark:border-slate-700 bg-white dark:bg-slate-800 p-5 shadow-sm hover:shadow-md dark:hover:shadow-slate-900/30 transition-all duration-200">
      <h3 className="text-[10px] font-black uppercase tracking-wider text-[#64748b] dark:text-slate-400">{title}</h3>
      <p className={`mt-2 text-3xl font-black ${valueColor}`}>
        {value}{suffix && <span className="text-xs font-medium text-slate-400 dark:text-slate-500 ml-1">{suffix}</span>}
      </p>
      <p className="mt-2 text-[11px] text-[#64748b] dark:text-slate-400">{note}</p>
    </div>
  );
}

function MetricTile({ label, value }: { label: string; value: string; }) {
  return (
    <div className="flex flex-col justify-between rounded-2xl border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-700 p-4 transition-colors">
      <span className="text-[10px] font-black uppercase text-slate-400 dark:text-slate-500">{label}</span>
      <span className="mt-1 text-sm font-black text-slate-800 dark:text-slate-100">{value}</span>
    </div>
  );
}

function MacroCell({ label, value }: { label: string; value: string; }) {
  return (
    <div>
      <p className="text-[9px] font-black uppercase text-[#94a3b8] dark:text-slate-500">{label}</p>
      <p className="mt-0.5 font-bold text-[#1e293b] dark:text-slate-100">{value}</p>
    </div>
  );
}

function TextInput({ label, value, onChange, type = "text", placeholder }: { label: string; value: string; onChange: (v: string) => void; type?: string; placeholder?: string; }) {
  return (
    <div>
      <label className="mb-1 block uppercase tracking-wider text-[10px] font-bold text-[#64748b] dark:text-slate-400">{label}</label>
      <input
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="w-full rounded-xl border border-slate-200 dark:border-slate-600 bg-slate-50 dark:bg-slate-700 p-3 text-sm text-slate-800 dark:text-slate-200 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-400 dark:focus:border-indigo-500 transition-colors"
      />
    </div>
  );
}

function TextAreaField({ label, value, onChange, labelClassName = "" }: { label: string; value: string; onChange: (v: string) => void; labelClassName?: string; }) {
  return (
    <div>
      <label className={`mb-1 block text-[10px] uppercase font-bold text-[#64748b] dark:text-slate-400 ${labelClassName}`}>{label}</label>
      <textarea
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="h-16 w-full resize-none rounded-xl border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-700 p-2 text-sm font-medium text-slate-700 dark:text-slate-200 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-400 dark:focus:border-indigo-500 transition-colors"
      />
    </div>
  );
}

function SelectField({ label, value, onChange, options }: { label: string; value: string; onChange: (v: string) => void; options: [string, string][]; }) {
  return (
    <div>
      <label className="mb-1 block uppercase tracking-wider text-[10px] font-bold text-[#64748b] dark:text-slate-400">{label}</label>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full rounded-xl border border-slate-200 dark:border-slate-600 bg-slate-50 dark:bg-slate-700 p-3 font-bold text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-400 dark:focus:border-indigo-500 transition-colors"
      >
        {options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
      </select>
    </div>
  );
}

function MacroEditor({ title, protein, carbs, fats, onProteinChange, onCarbsChange, onFatsChange }: { title: string; protein: string; carbs: string; fats: string; onProteinChange: (v: string) => void; onCarbsChange: (v: string) => void; onFatsChange: (v: string) => void; }) {
  const calories = calculateCalories(Number(protein), Number(carbs), Number(fats));
  return (
    <div className="space-y-3 rounded-xl border border-slate-200 dark:border-slate-600 bg-slate-50 dark:bg-slate-700/50 p-4 transition-colors">
      <p className="font-bold text-slate-700 dark:text-slate-200">{title}</p>
      <div className="grid grid-cols-3 gap-2">
        <TextInput label="PRO (g)" type="number" value={protein} onChange={onProteinChange} />
        <TextInput label="CHO (g)" type="number" value={carbs} onChange={onCarbsChange} />
        <TextInput label="FAT (g)" type="number" value={fats} onChange={onFatsChange} />
      </div>
      <p className="text-[11px] font-bold italic text-slate-400 dark:text-slate-500">Total: {calories} kcal</p>
    </div>
  );
}
