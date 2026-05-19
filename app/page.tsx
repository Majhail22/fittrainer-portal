"use client";

import React, { useMemo, useState, useEffect } from "react";
import { supabase } from "@/lib/supabase";
import {
  Users,
  Clipboard,
  CheckSquare,
  BarChart2,
  UserPlus,
  X,
  Flame,
  Scale,
  Heart,
  Calendar,
  Dumbbell,
  Plus,
  PlusCircle,
  Info,
  ChevronRight,
  Check,
  Trash2,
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
  actualNutrition: { protein: string; carbs: string; faths: string; calories: number; };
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
  name: string;
  dob: string;
  email: string;
  phone: string;
  emergencyContact: string;
  sex: Sex;
  clientGroup: ClientGroup;
  phase: string;
  sessionsCount: number;
  cardio: string;
  stepTrain: string;
  stepRest: string;
  hydration: string;
  supplements: string;
  trainProtein: string;
  trainCarbs: string;
  trainFats: string;
  restProtein: string;
  restCarbs: string;
  restFats: string;
  startWeight: string;
  startWaist: string;
  startHip: string;
  startThigh: string;
  startArm: string;
  startGlutes: string;
}

interface ExerciseDraft {
  muscleGroup: string;
  exerciseName: string;
  warmUp: string;
  workingSets: string;
  trainingNotes: string;
  targetSessionId: string;
}

interface CheckInForm {
  mon: string; tue: string; wed: string; thu: string; fri: string; sat: string; sun: string;
  protein: string; carbs: string; fats: string;
  motivation: number; stress: number; mood: number; recovery: number; appetite: number; dailyEnergy: number;
  cyclePhase: CyclePhase; sleepHoursAverage: string; restingHeartRateAverage: string;
  waist: string; hip: string; thigh: string; arm: string; glutes: string;
  trainingRating: number; diet: string; training: string; gratitude: string; wins: string; coachQuestions: string;
}

const calculateCalories = (protein: number, carbs: number, fats: number): number =>
  protein * 4 + carbs * 4 + fats * 9;

const today = () => new Date().toISOString().split("T")[0];
const sessionLetter = (index: number) => String.fromCharCode(65 + index);

const defaultOnboardingForm: OnboardingForm = {
  name: "", dob: "", email: "", phone: "", emergencyContact: "", sex: "Female", clientGroup: "Weight Loss",
  phase: "", sessionsCount: 4, cardio: "", stepTrain: "", stepRest: "", hydration: "", supplements: "",
  trainProtein: "150", trainCarbs: "200", trainFats: "60", restProtein: "150", restCarbs: "150", restFats: "60",
  startWeight: "", startWaist: "", startHip: "", startThigh: "", startArm: "", startGlutes: "",
};

const defaultExerciseDraft: ExerciseDraft = { muscleGroup: "", exerciseName: "", warmUp: "", workingSets: "", trainingNotes: "", targetSessionId: "" };
const defaultCheckInForm: CheckInForm = {
  mon: "", tue: "", wed: "", thu: "", fri: "", sat: "", sun: "", protein: "", carbs: "", fats: "",
  motivation: 5, stress: 5, mood: 5, recovery: 5, appetite: 5, dailyEnergy: 5, cyclePhase: "Follicular",
  sleepHoursAverage: "", restingHeartRateAverage: "", waist: "", hip: "", thigh: "", arm: "", glutes: "",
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

  // ASYNC CORE SYSTEM SYNC METHOD FROM CLOUD SERVERS
  const fetchAllClientsData = async () => {
    try {
      setLoading(true);
      const { data: profiles, error: profileErr } = await supabase
        .from("clients")
        .select(`
          *,
          client_targets(*),
          training_sessions(
            *,
            exercise_rows(*)
          ),
          check_in_nodes(*)
        `)
        .order("created_at", { ascending: true });

      if (profileErr) {
        setClients([]);
        setLoading(false);
        return;
      }

      if (!profiles || profiles.length === 0) {
        setClients([]);
        setLoading(false);
        return;
      }

      const formattedProfiles: ClientProfile[] = profiles.map((p: any) => {
        const tgt = p.client_targets?.[0] || {};
        const rawSessions = p.training_sessions || [];
        
        const trainingProgram: TrainingSessionBlock[] = rawSessions.map((s: any) => ({
          id: s.id,
          sessionLetter: s.session_letter,
          sessionTitle: s.session_title,
          estimatedDuration: s.estimated_duration,
          exercises: (s.exercise_rows || []).map((e: any) => ({
            id: e.id,
            muscleGroup: e.muscle_group,
            exerciseName: e.exercise_name,
            warmUp: e.warm_up,
            workingSets: e.working_sets,
            trainingNotes: e.training_notes
          }))
        })).sort((a: any, b: any) => a.sessionLetter.localeCompare(b.sessionLetter));

        const rawLogs = p.check_in_nodes || [];
        const checkInHistory: AdvancedCheckInNode[] = rawLogs.map((l: any) => ({
          id: l.id,
          weekNumber: l.week_number,
          date: l.date,
          weightLogs: l.weight_logs,
          actualNutrition: l.actual_nutrition,
          biofeedback: l.biofeedback,
          cyclePhase: l.cycle_phase,
          sleepHoursAverage: l.sleep_hours_average,
          restingHeartRateAverage: l.resting_heart_rate_average,
          measurements: l.measurements,
          trainingRating: l.training_rating,
          notes: l.notes
        })).sort((a: any, b: any) => b.weekNumber - a.weekNumber);

        return {
          id: p.id,
          name: p.name,
          email: p.email,
          phone: p.phone,
          dob: p.dob,
          emergencyContact: p.emergency_contact,
          sex: p.sex,
          status: p.status,
          currentPhase: p.current_phase,
          currentWeek: p.current_week,
          clientGroup: p.client_group,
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
            nutritionRestDay: tgt.nutrition_rest_day || { protein: "150", carbs: "150", fats: "60", calories: 1740 }
          },
          trainingProgram
        };
      });

      setClients(formattedProfiles);
    } catch (err: any) {
      console.error(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAllClientsData();
  }, []);

  const currentClient = useMemo(() => clients[activeClientIndex] || null, [clients, activeClientIndex]);
  const urgentCount = useMemo(() => clients.filter((c) => c.status === "Urgent Review").length, [clients]);

  const openOnboardingWizard = () => {
    setOnboarding(defaultOnboardingForm);
    setOnboardingStep(1);
    setIsOnboardingOpen(true);
  };

  const createMacroPlan = (protein: string, carbs: string, fats: string): MacroPlan => ({
    protein,
    carbs,
    fats,
    calories: calculateCalories(Number(protein), Number(carbs), Number(fats)),
  });

  const handleCreateClient = async () => {
    try {
      const metricsPayload = {
        date: today(),
        weight: onboarding.startWeight || "0",
        waist: onboarding.startWaist || "0",
        hip: onboarding.startHip || "0",
        thigh: onboarding.startThigh || "0",
        arm: onboarding.startArm || "0",
        glutes: onboarding.startGlutes || "0",
      };

      const { data: newRow, error: clientErr } = await supabase
        .from("clients")
        .insert([{
          name: onboarding.name || "Custom Athlete Focus",
          email: onboarding.email,
          phone: onboarding.phone || "N/A",
          dob: onboarding.dob || "mm/dd/yyyy",
          emergency_contact: onboarding.emergencyContact || "N/A",
          sex: onboarding.sex,
          client_group: onboarding.clientGroup,
          current_phase: onboarding.phase || "Phase I Base Block Strategy",
          current_week: 1,
          status: "Standard",
          starting_metrics: metricsPayload
        }])
        .select()
        .single();

      if (clientErr) throw clientErr;

      const { error: targetErr } = await supabase
        .from("client_targets")
        .insert([{
          client_id: newRow.id,
          gym_sessions_per_week: onboarding.sessionsCount,
          cardio_format: onboarding.cardio || "None Assigned",
          step_target_training: onboarding.stepTrain || "10000",
          step_target_rest: onboarding.stepRest || "10000",
          hydration_litres: onboarding.hydration || "3",
          untracked_meals_per_week: "1",
          hevy_logbook_link: "https://hevy.com",
          coach_notes: "Initial data parameters set.",
          supplementation_list: onboarding.supplements ? onboarding.supplements.split(",").map(s => s.trim()).filter(Boolean) : ["Multivitamin"],
          nutrition_training_day: createMacroPlan(onboarding.trainProtein, onboarding.trainCarbs, onboarding.trainFats),
          nutrition_rest_day: createMacroPlan(onboarding.restProtein, onboarding.restCarbs, onboarding.restFats)
        }]);

      if (targetErr) throw targetErr;

      const sessionsPayload = Array.from({ length: onboarding.sessionsCount }, (_, idx) => ({
        client_id: newRow.id,
        session_letter: sessionLetter(idx),
        session_title: `Session ${String(idx + 1).padStart(2, "0")}`,
        estimated_duration: 60,
        order_index: idx
      }));

      const { error: sessErr } = await supabase.from("training_sessions").insert(sessionsPayload);
      if (sessErr) throw sessErr;

      alert("Client configuration written live to cloud database.");
      setIsOnboardingOpen(false);
      await fetchAllClientsData();
    } catch (err: any) {
      alert(`Transaction Rejection Error: ${err.message}`);
    }
  };

  const handleAddExercise = async (sessionId: string) => {
    if (!exerciseDraft.exerciseName.trim()) return;
    try {
      const { error } = await supabase
        .from("exercise_rows")
        .insert([{
          session_id: sessionId,
          muscle_group: exerciseDraft.muscleGroup || "General",
          exercise_name: exerciseDraft.exerciseName,
          warm_up: exerciseDraft.warmUp || "None",
          working_sets: exerciseDraft.workingSets || "3 x 10",
          training_notes: exerciseDraft.trainingNotes || "N/A"
        }]);

      if (error) throw error;
      setExerciseDraft(defaultExerciseDraft);
      await fetchAllClientsData();
    } catch (err: any) {
      alert(`Exercise assignment tracking failure: ${err.message}`);
    }
  };

  const handleAddSession = async () => {
    if (!currentClient) return;
    try {
      const currentCount = currentClient.trainingProgram.length;
      const { error } = await supabase
        .from("training_sessions")
        .insert([{
          client_id: currentClient.id,
          session_letter: sessionLetter(currentCount),
          session_title: newSessionTitle || `Session ${String(currentCount + 1).padStart(2, "0")}`,
          estimated_duration: 60,
          order_index: currentCount
        }]);

      if (error) throw error;
      setNewSessionTitle("");
      await fetchAllClientsData();
    } catch (err: any) {
      alert(`Session Injection Failure: ${err.message}`);
    }
  };

  const handleSubmitCheckIn = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentClient) return;

    try {
      const weightsObj = { mon: checkIn.mon, tue: checkIn.tue, wed: checkIn.wed, thu: checkIn.thu, fri: checkIn.fri, sat: checkIn.sat, sun: checkIn.sun };
      const nutritionObj = { protein: checkIn.protein, carbs: checkIn.carbs, fats: checkIn.fats, calories: calculateCalories(Number(checkIn.protein), Number(checkIn.carbs), Number(checkIn.fats)) };
      const wellbeingObj = { motivation: checkIn.motivation, stress: checkIn.stress, mood: checkIn.mood, recovery: checkIn.recovery, appetite: checkIn.appetite, dailyEnergy: checkIn.dailyEnergy };
      const measurementsObj = { waist: checkIn.waist, hip: checkIn.hip, thigh: checkIn.thigh, arm: checkIn.arm, glutes: checkIn.glutes };
      const notesObj = { diet: checkIn.diet, training: checkIn.training, gratitude: checkIn.gratitude, wins: checkIn.wins, coachQuestions: checkIn.coachQuestions };

      const { error: nodeErr } = await supabase
        .from("check_in_nodes")
        .insert([{
          client_id: currentClient.id,
          week_number: currentClient.currentWeek,
          date: today(),
          weight_logs: weightsObj,
          actual_nutrition: nutritionObj,
          biofeedback: wellbeingObj,
          cycle_phase: currentClient.sex === "Female" ? checkIn.cyclePhase : "N/A",
          sleep_hours_average: checkIn.sleepHoursAverage,
          resting_heart_rate_average: checkIn.restingHeartRateAverage,
          measurements: measurementsObj,
          training_rating: checkIn.trainingRating,
          notes: notesObj
        }]);

      if (nodeErr) throw nodeErr;

      await supabase.from("clients").update({ current_week: currentClient.currentWeek + 1, status: "Urgent Review" }).eq("id", currentClient.id);
      setCheckIn(defaultCheckInForm);
      setClientTab("overview");
      alert("Advanced check-in sheets parsed successfully.");
      await fetchAllClientsData();
    } catch (err: any) {
      alert(`Check-in write error: ${err.message}`);
    }
  };

  const handleDeleteClient = async (clientId: string) => {
    if (!confirm("Are you sure you want to permanently remove this client account?")) return;
    try {
      const { error } = await supabase.from("clients").delete().eq("id", clientId);
      if (error) throw error;
      setActiveClientIndex(0);
      await fetchAllClientsData();
    } catch (err: any) {
      alert(`Purge failure: ${err.message}`);
    }
  };

  const handleResolveUrgency = async (client: ClientProfile) => {
    try {
      const { error } = await supabase.from("clients").update({ status: "Standard" }).eq("id", client.id);
      if (error) throw error;
      await fetchAllClientsData();
    } catch (err: any) {
      console.error(err.message);
    }
  };

  if (loading) {
    return (
      <div className="flex h-screen w-screen items-center justify-center bg-[#0f172a] text-white">
        <div className="text-center space-y-2">
          <div className="w-10 h-10 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin mx-auto"></div>
          <p className="text-xs font-bold text-slate-400 tracking-wider">Synchronizing Cloud Infrastructure Data Arrays...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-screen overflow-hidden bg-[#f4f6fa] font-sans text-[#1e293b]">
      
      {/* NAVIGATION PANEL */}
      <aside className="z-20 flex w-64 flex-col justify-between border-r border-[#e2e8f0] bg-white p-4">
        <div>
          <div className="mb-6 flex items-center gap-2 px-3 py-4">
            <div className="rounded-xl bg-[#4f46e5] p-2 text-lg font-black text-white">FP</div>
            <div>
              <h1 className="text-base font-bold leading-tight text-[#1e1b4b]">FitTrainer Pro</h1>
              <p className="text-[11px] font-medium text-[#64748b]">Management Portal</p>
            </div>
          </div>

          <nav className="space-y-1">
            {coachNav.map((item) => {
              const Icon = item.icon;
              const isActive = interfaceMode === "coach" && coachTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => { setInterfaceMode("coach"); setCoachTab(item.id); }}
                  className={`w-full rounded-xl px-4 py-3 text-xs font-semibold transition-all flex items-center gap-3 ${isActive ? "bg-[#4f46e5] text-white shadow-md shadow-indigo-100" : "text-[#64748b] hover:bg-[#f8fafc] hover:text-[#1e293b]"}`}
                >
                  <Icon size={16} />
                  {item.label}
                </button>
              );
            })}

            <div className="px-4 pb-2 pt-4"><span className="text-[10px] font-black uppercase tracking-widest text-[#94a3b8]">Client Simulations View</span></div>

            {clientNav.map((item) => {
              const Icon = item.icon;
              const isActive = interfaceMode === "client" && clientTab === item.id;
              return (
                <button
                  key={item.id}
                  disabled={clients.length === 0}
                  onClick={() => { setInterfaceMode("client"); setClientTab(item.id); }}
                  className={`w-full rounded-xl px-4 py-3 text-xs font-semibold transition-all flex items-center gap-3 disabled:opacity-30 ${isActive ? "bg-[#6366f1] text-white shadow-md" : "text-[#64748b] hover:bg-[#f8fafc] hover:text-[#1e293b]"}`}
                >
                  <Icon size={16} />
                  {item.label}
                </button>
              );
            })}
          </nav>
        </div>

        <div className="flex items-center gap-3 rounded-2xl border border-[#e2e8f0] bg-[#f8fafc] p-3">
          <div className="flex h-8 w-8 items-center justify-center rounded-full bg-indigo-100 text-xs font-bold text-indigo-700">AR</div>
          <div><h4 className="text-xs font-bold text-[#1e293b]">Alex Rivera</h4><p className="text-[10px] font-medium text-[#64748b]">Head Coach</p></div>
        </div>
      </aside>

      {/* COACH OPERATIONS CONSOLE */}
      {interfaceMode === "coach" && (
        <main className="flex-1 overflow-y-auto bg-[#f8fafc] p-8">
          
          {coachTab === "dashboard" && (
            <div className="space-y-8">
              <div className="relative flex items-center justify-between overflow-hidden rounded-3xl bg-gradient-to-r from-[#4f46e5] to-[#6366f1] p-6 text-white shadow-lg shadow-indigo-100">
                <div>
                  <span className="text-xs font-bold uppercase tracking-widest text-indigo-200">System Live Status</span>
                  <h1 className="mt-1 text-2xl font-black">Good morning, Coach!</h1>
                  <p className="mt-1 text-xs text-indigo-100">You have {urgentCount} checking sheets waiting template verification.</p>
                </div>
                <button onClick={openOnboardingWizard} className="flex items-center gap-1.5 rounded-xl bg-white px-4 py-2.5 text-xs font-bold text-[#4f46e5] shadow-sm hover:bg-indigo-50 transition-all">
                  <UserPlus size={14} /> + Onboard Athlete
                </button>
              </div>

              <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
                <StatCard title="Active Network Volume" value={`${clients.length}`} note="Active profile cards slots filled." suffix="/ 50 Max" />
                <StatCard title="Compliance Thresholds" value="94%" note="Aggregated client adherence values." accent="indigo" />
                <StatCard title="Urgent Reviews" value={`${urgentCount}`} note="Pending check-in submissions queue." accent="rose" />
              </div>

              <div className="overflow-hidden rounded-2xl border border-[#e2e8f0] bg-white shadow-sm">
                <div className="border-b border-[#e2e8f0] bg-[#fafafa] px-6 py-4"><h3 className="text-xs font-black uppercase text-[#1e293b]">athlete operational matrix view</h3></div>
                <table className="w-full text-left text-xs font-medium">
                  <thead>
                    <tr className="bg-[#fafafa] font-bold uppercase tracking-wider text-[#64748b] border-b border-[#e2e8f0]">
                      <th className="px-6 py-3.5">Athlete</th>
                      <th className="px-6 py-3.5">Sex</th>
                      <th className="px-6 py-3.5">Strategy Focus Phase</th>
                      <th className="px-6 py-3.5">Latest Weight Marker</th>
                      <th className="px-6 py-3.5">Triage State</th>
                      <th className="px-6 py-3.5 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#e2e8f0] text-[#1e293b]">
                    {clients.map((client, index) => (
                      <tr key={client.id} className="transition-colors hover:bg-slate-50">
                        <td className="px-6 py-4 font-bold text-[#0f172a]">{client.name}</td>
                        <td className="px-6 py-4 text-[#64748b]">{client.sex}</td>
                        <td className="px-6 py-4 text-[#64748b]">{client.currentPhase}</td>
                        
                        {/* SAFE CONDITIONAL VALUE MAP FIXES FOR NEW ATHELETE LOG OBJECTS */}
                        <td className="px-6 py-4 font-bold">
                          {client.checkInHistory?.[0] ? "Biometrics Logged" : `${client.startingMetrics?.weight || 0} lbs (Start)`}
                        </td>
                        
                        <td className="px-6 py-4">
                          <button 
                            onClick={() => handleResolveUrgency(client)}
                            disabled={client.status === "Standard"}
                            className={`rounded-full px-2.5 py-1 text-[9px] font-extrabold uppercase tracking-wider transition-all ${client.status === "Urgent Review" ? "bg-rose-50 text-rose-600 ring-1 ring-rose-500/20 hover:bg-rose-100" : "bg-slate-100 text-slate-400 cursor-not-allowed"}`}
                          >
                            {client.status === "Urgent Review" ? "Mark Reviewed" : "Resolved"}
                          </button>
                        </td>
                        <td className="px-6 py-4 text-right">
                          <button onClick={() => { setActiveClientIndex(index); setInterfaceMode("client"); setClientTab("overview"); }} className="rounded-xl bg-[#f1f5f9] px-3 py-1.5 font-bold text-[#4f46e5] transition-all hover:bg-[#e2e8f0]">Open Portal</button>
                        </td>
                      </tr>
                    ))}
                    {clients.length === 0 && (
                      <tr><td colSpan={6} className="text-center py-6 text-slate-400 italic">Roster dataset empty. Open onboarding builder modal to write rows.</td></tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {coachTab === "roster" && (
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <h1 className="text-2xl font-black tracking-tight text-[#1e293b]">Clients Directory</h1>
                <button onClick={openOnboardingWizard} className="flex items-center gap-1.5 rounded-xl bg-[#4f46e5] px-4 py-2 text-xs font-bold text-white shadow-sm"><UserPlus size={14} /> Onboard New Profile</button>
              </div>

              <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
                {clients.map((client, index) => (
                  <div key={client.id} className="flex flex-col justify-between space-y-4 rounded-2xl border border-[#e2e8f0] bg-white p-5 shadow-sm">
                    <div>
                      <div className="flex items-start justify-between">
                        <div>
                          <h3 className="text-base font-bold text-[#1e293b]">{client.name}</h3>
                          <p className="text-[11px] font-medium text-[#64748b]">{client.email} • Sex: {client.sex}</p>
                        </div>
                        <span className="rounded bg-indigo-50 px-2 py-0.5 text-[9px] font-black uppercase tracking-wider text-indigo-600">{client.clientGroup}</span>
                      </div>
                      <div className="mt-3 space-y-1.5 border-t border-slate-100 pt-3 text-xs text-[#64748b]">
                        <p><strong>Assigned Block strategy:</strong> {client.currentPhase}</p>
                        <p><strong>Timeline Index:</strong> Week {client.currentWeek}</p>
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <button onClick={() => { setActiveClientIndex(index); setInterfaceMode("client"); setClientTab("overview"); }} className="flex-1 rounded-xl bg-slate-50 py-2 text-xs font-bold text-[#4f46e5] transition-colors hover:bg-slate-100">Review Core Blueprint</button>
                      <button onClick={() => handleDeleteClient(client.id)} className="p-2 text-rose-500 hover:bg-rose-50 border border-transparent rounded-xl transition-colors"><Trash2 size={14}/></button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {coachTab === "program_designer" && (
            <div className="space-y-6">
              {clients.length === 0 ? (
                <div className="bg-white p-8 border rounded-2xl text-center text-xs text-slate-400 font-semibold italic">Onboard an athlete profile prior to initiating program session designer rows.</div>
              ) : (
                <>
                  <div className="flex items-start justify-between">
                    <div>
                      <h1 className="text-2xl font-black tracking-tight text-[#1e293b]">Workout Splits Program Builder Workspace</h1>
                      <p className="mt-0.5 text-xs text-[#64748b]">Construct custom exercise rows, warm up blocks, and volume sets for: <span className="font-bold text-indigo-600">{currentClient?.name}</span></p>
                    </div>
                    <div className="flex gap-2 rounded-xl border border-slate-200 bg-white p-2 shadow-sm">
                      <input type="text" placeholder="e.g., Pull Hypertrophy Focus" value={newSessionTitle} onChange={(e) => setNewSessionTitle(e.target.value)} className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold focus:outline-none" />
                      <button onClick={handleAddSession} className="flex items-center gap-1 rounded-lg bg-[#4f46e5] px-3 py-1.5 text-xs font-bold text-white"><Plus size={12} /> Append Block</button>
                    </div>
                  </div>

                  <div className="space-y-8">
                    {currentClient?.trainingProgram?.map((session) => (
                      <div key={session.id} className="space-y-4 rounded-2xl border border-[#e2e8f0] bg-white p-6 shadow-sm">
                        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                          <div className="flex items-center gap-3">
                            <div className="flex h-8 w-8 items-center justify-center rounded-xl border border-indigo-100 bg-indigo-50 text-xs font-black text-[#4f46e5]">{session.sessionLetter}</div>
                            <h3 className="text-sm font-bold text-[#1e293b]">{session.sessionTitle}</h3>
                          </div>
                        </div>

                        <table className="w-full text-left text-xs font-medium">
                          <thead>
                            <tr className="border-b border-[#e2e8f0] text-[10px] font-bold uppercase tracking-wider text-[#64748b]">
                              <th className="w-1/5 pb-2">Muscle Target Group</th>
                              <th className="w-1/4 pb-2">Exercise Target Name</th>
                              <th className="w-1/6 pb-2">Warm Up Specs</th>
                              <th className="w-1/6 pb-2">Working sets Volume</th>
                              <th className="pb-2">Performance cues / notes</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-[#e2e8f0] text-[#334155]">
                            {session.exercises?.map((exercise) => (
                              <tr key={exercise.id} className="hover:bg-slate-50/50">
                                <td className="py-2.5 font-bold text-[#64748b]">{exercise.muscleGroup}</td>
                                <td className="py-2.5 font-black text-[#1e293b]">{exercise.exerciseName}</td>
                                <td className="py-2.5 font-bold text-amber-600">{exercise.warmUp}</td>
                                <td className="py-2.5 font-black text-indigo-600">{exercise.workingSets}</td>
                                <td className="py-2.5 text-[11px] italic text-[#475569]">{exercise.trainingNotes}</td>
                              </tr>
                            ))}
                            {(!session.exercises || session.exercises.length === 0) && (
                              <tr><td colSpan={5} className="py-6 text-center italic text-[#94a3b8]">Workspace template canvas blank. Use text injectors beneath to append split data rows.</td></tr>
                            )}
                          </tbody>
                        </table>

                        <div className="space-y-3 rounded-xl border border-[#e2e8f0] bg-[#f8fafc] p-4">
                          <p className="flex items-center gap-1 text-[10px] font-black uppercase tracking-wider text-indigo-600"><PlusCircle size={12} /> Append Custom Exercise Row Matrix</p>
                          <div className="grid grid-cols-2 gap-3 text-xs md:grid-cols-4">
                            <input type="text" placeholder="Muscle Target Group" value={exerciseDraft.targetSessionId === session.id ? exerciseDraft.muscleGroup : ""} onChange={(e) => setExerciseDraft(p => ({ ...p, targetSessionId: session.id, muscleGroup: e.target.value }))} className="rounded-lg border border-[#e2e8f0] bg-white p-2 text-[#334155]" />
                            <input type="text" placeholder="Exercise Name" value={exerciseDraft.targetSessionId === session.id ? exerciseDraft.exerciseName : ""} onChange={(e) => setExerciseDraft(p => ({ ...p, targetSessionId: session.id, exerciseName: e.target.value }))} className="rounded-lg border border-[#e2e8f0] bg-white p-2 text-[#334155]" />
                            <input type="text" placeholder="Warm Up Sets Specs" value={exerciseDraft.targetSessionId === session.id ? exerciseDraft.warmUp : ""} onChange={(e) => setExerciseDraft(p => ({ ...p, targetSessionId: session.id, warmUp: e.target.value }))} className="rounded-lg border border-[#e2e8f0] bg-white p-2 text-[#334155]" />
                            <input type="text" placeholder="Working Volume Sets" value={exerciseDraft.targetSessionId === session.id ? exerciseDraft.workingSets : ""} onChange={(e) => setExerciseDraft(p => ({ ...p, targetSessionId: session.id, workingSets: e.target.value }))} className="rounded-lg border border-[#e2e8f0] bg-white p-2 text-[#334155]" />
                          </div>
                          <div className="flex items-center gap-2 text-xs">
                            <input type="text" placeholder="Custom training strategy instructions, cues, or tempo constraints..." value={exerciseDraft.targetSessionId === session.id ? exerciseDraft.trainingNotes : ""} onChange={(e) => setExerciseDraft(p => ({ ...p, targetSessionId: session.id, trainingNotes: e.target.value }))} className="flex-1 rounded-lg border border-[#e2e8f0] bg-white p-2 text-[#334155]" />
                            <button type="button" onClick={() => handleAddExercise(session.id)} className="rounded-lg bg-[#4f46e5] px-4 py-2 text-xs font-bold text-white transition-colors hover:bg-indigo-700">Inject Row</button>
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

      {/* CLIENT SIMULATION WORKSPACE */}
      {interfaceMode === "client" && currentClient && (
        <main className="flex-1 overflow-y-auto bg-white p-8">
          {clientTab === "overview" && (
            <div className="space-y-8">
              <div className="flex items-center justify-between border-b border-[#e2e8f0] pb-4">
                <div>
                  <h1 className="text-3xl font-black tracking-tight text-[#1e293b]">{currentClient.name} — Plan Overview</h1>
                  <p className="mt-0.5 text-xs text-[#64748b]">Active Assignment Block Phase: {currentClient.currentPhase} • Timeline Monitor: Week {currentClient.currentWeek}</p>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-8 lg:grid-cols-2">
                <div className="space-y-4 rounded-3xl border border-[#e2e8f0] bg-[#f8fafc] p-6">
                  <h3 className="flex items-center gap-1.5 text-xs font-black uppercase tracking-widest text-[#4f46e5]"><Flame size={14} /> Calorie & Macronutrient Targets Blueprint Layout</h3>
                  <div className="grid grid-cols-2 gap-4">
                    <MetricTile label="Training Days Target Limit" value={`${currentClient.targets?.nutritionTrainingDay?.calories || 0} kcal`} />
                    <MetricTile label="Rest Days Target Limit" value={`${currentClient.targets?.nutritionRestDay?.calories || 0} kcal`} />
                  </div>
                  <div className="grid grid-cols-3 gap-2 rounded-xl border border-[#e2e8f0] bg-white p-3 text-center text-xs font-bold text-slate-600">
                    <MacroCell label="Protein Target" value={`${currentClient.targets?.nutritionTrainingDay?.protein || 0}g`} />
                    <MacroCell label="Carbohydrates Target" value={`${currentClient.targets?.nutritionTrainingDay?.carbs || 0}g`} />
                    <MacroCell label="Fats Target" value={`${currentClient.targets?.nutritionTrainingDay?.fats || 0}g`} />
                  </div>
                </div>

                <div className="space-y-4 rounded-3xl border border-[#e2e8f0] bg-[#f8fafc] p-6">
                  <h3 className="flex items-center gap-1.5 text-xs font-black uppercase tracking-widest text-[#4f46e5]"><Heart size={14} /> General Health & Supplementation Guidelines</h3>
                  <div className="grid grid-cols-2 gap-3 text-center text-xs font-bold">
                    <MetricTile label="Fluid Hydration parameters" value={`${currentClient.targets?.hydrationLitres || 3} Litres / Day`} />
                    <MetricTile label="Untracked Meal Flexibility" value={`${currentClient.targets?.untrackedMealsPerWeek || 1}x Meal / Wk`} />
                  </div>
                  <div className="rounded-xl border border-slate-200 bg-white p-4">
                    <span className="mb-2 block text-[9px] font-black uppercase tracking-wider text-[#94a3b8]">Active Assigned Supplement List</span>
                    <div className="flex flex-wrap gap-1.5">
                      {currentClient.targets?.supplementationList?.map((supplement, index) => (
                        <span key={index} className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-[10px] font-bold text-slate-600">{supplement}</span>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {clientTab === "workout_plan" && (
            <div className="space-y-6">
              <h1 className="text-2xl font-black tracking-tight text-[#1e293b]">Training Plan Split View</h1>
              <div className="space-y-6">
                {currentClient.trainingProgram?.map((session) => (
                  <div key={session.id} className="rounded-2xl border border-[#e2e8f0] bg-[#f8fafc] p-6 shadow-sm">
                    <h3 className="mb-4 flex items-center gap-2 text-base font-bold text-[#1e293b]">
                      <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-indigo-600 text-xs font-black text-white">{session.sessionLetter}</span>
                      {session.sessionTitle}
                    </h3>
                    <table className="w-full text-left text-xs">
                      <thead>
                        <tr className="border-b border-slate-200 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                          <th className="pb-2">Muscle Focus</th>
                          <th className="pb-2">Exercise Target Name</th>
                          <th className="pb-2">Warm Up Sets Specs</th>
                          <th className="pb-2">Working volume Sets Load</th>
                          <th className="pb-2">Target Performance Notes</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200 font-semibold text-slate-700">
                        {session.exercises?.map((exercise) => (
                          <tr key={exercise.id}>
                            <td className="py-2.5 font-bold text-slate-500">{exercise.muscleGroup}</td>
                            <td className="py-2.5 font-black text-slate-900">{exercise.exerciseName}</td>
                            <td className="py-2.5 font-bold text-amber-600">{exercise.warmUp}</td>
                            <td className="py-2.5 font-black text-indigo-600">{exercise.workingSets}</td>
                            <td className="py-2.5 italic font-medium text-slate-500">{exercise.trainingNotes}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ))}
              </div>
            </div>
          )}

          {clientTab === "advanced_checkin" && (
            <div className="space-y-6">
              <div>
                <h1 className="text-2xl font-black tracking-tight text-[#1e293b]">Advanced Check-In Form Matrix</h1>
                <p className="mt-0.5 text-xs text-slate-400">Please complete all structural log parameters to compile your logs to the coach desk modules.</p>
              </div>

              <form onSubmit={handleSubmitCheckIn} className="space-y-6">
                <div className="space-y-4 rounded-2xl border border-[#e2e8f0] bg-[#f8fafc] p-6">
                  <h3 className="flex items-center gap-1.5 text-xs font-black uppercase tracking-wider text-[#64748b]"><Scale size={14} /> Scale Bodyweight Recording inputs</h3>
                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-7">
                    {[["Mon", "mon"], ["Tue", "tue"], ["Wed", "wed"], ["Thu", "thu"], ["Fri", "fri"], ["Sat", "sat"], ["Sun", "sun"]].map(([label, key]) => (
                      <div key={key} className="rounded-xl border border-[#e2e8f0] bg-white p-3 text-center">
                        <label className="mb-1 block text-[10px] font-black uppercase text-slate-400">{label}</label>
                        <input type="text" value={(checkIn as any)[key]} onChange={(e) => setCheckIn(prev => ({ ...prev, [key]: e.target.value }))} placeholder="0.0" className="w-full rounded-lg border border-slate-200 bg-slate-50 p-1 text-center text-xs font-bold" />
                      </div>
                    ))}
                  </div>
                </div>

                <div className="space-y-4 rounded-2xl border border-[#e2e8f0] bg-[#f8fafc] p-6">
                  <h3 className="flex items-center gap-1.5 text-xs font-black uppercase tracking-wider text-[#64748b]"><Flame size={14} /> Actual Intake Tracking Compliance Averages</h3>
                  <div className="grid grid-cols-3 gap-4">
                    <TextInput label="Protein (g)" type="number" value={checkIn.protein} onChange={(v) => setCheckIn(p => ({ ...p, protein: v }))} />
                    <TextInput label="Carbohydrates (g)" type="number" value={checkIn.carbs} onChange={(v) => setCheckIn(p => ({ ...p, carbs: v }))} />
                    <TextInput label="Fats (g)" type="number" value={checkIn.fats} onChange={(v) => setCheckIn(p => ({ ...p, fats: v }))} />
                  </div>
                </div>

                <div className="space-y-6 rounded-2xl border border-[#e2e8f0] bg-[#f8fafc] p-6">
                  <h3 className="flex items-center gap-1.5 text-xs font-black uppercase tracking-wider text-[#64748b]"><Heart size={14} /> Wellbeing Biofeedback Tracker</h3>
                  <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                    <div className="space-y-3">
                      {[["Motivation Focus", "motivation"], ["Stress Strain score", "stress"], ["Overall Mood", "mood"], ["Recovery Adaptation", "recovery"], ["Appetite hunger boundary", "appetite"], ["Daily Energy levels", "dailyEnergy"]].map(([label, key]) => (
                        <div key={key} className="flex items-center justify-between rounded-xl border border-[#e2e8f0] bg-white p-3">
                          <span className="text-xs font-bold text-slate-500">{label} (1-10)</span>
                          <input type="number" min="1" max="10" value={(checkIn as any)[key]} onChange={(e) => setCheckIn(prev => ({ ...prev, [key]: Number(e.target.value) }))} className="w-12 rounded-lg border border-slate-200 bg-slate-50 p-1 text-center text-xs font-bold text-indigo-600" />
                        </div>
                      ))}
                    </div>

                    <div className="flex flex-col justify-between space-y-4 rounded-2xl border border-[#e2e8f0] bg-white p-4">
                      {currentClient.sex === "Female" ? (
                        <div>
                          <h4 className="flex items-center gap-1 text-xs font-black uppercase text-[#1e293b]"><Calendar size={14} /> Endocrine Cycle Tracker</h4>
                          <select value={checkIn.cyclePhase} onChange={(e) => setCheckIn(prev => ({ ...prev, cyclePhase: e.target.value as CyclePhase }))} className="mt-2 w-full rounded-lg border border-slate-200 bg-slate-50 p-2 text-xs font-bold text-slate-700">
                            <option value="Follicular">Follicular Block (Phase Week 1-2)</option>
                            <option value="Luteal">Luteal Block (Phase Week 3-4)</option>
                            <option value="Menstruation">Menstruation Flow active window</option>
                          </select>
                        </div>
                      ) : (
                        <div className="my-auto rounded-xl border border-dashed border-slate-200 bg-slate-50 p-4 text-center">
                          <p className="text-xs italic text-slate-400">Endocrine tracker modules are automatically hidden for male profiles.</p>
                        </div>
                      )}
                      <div className="grid grid-cols-2 gap-3 border-t border-slate-100 pt-4">
                        <TextInput label="Sleep Average (hrs)" value={checkIn.sleepHoursAverage} onChange={(v) => setCheckIn(p => ({ ...p, sleepHoursAverage: v }))} placeholder="7.5" />
                        <TextInput label="Resting HR (bpm)" value={checkIn.restingHeartRateAverage} onChange={(v) => setCheckIn(p => ({ ...p, restingHeartRateAverage: v }))} placeholder="63" />
                      </div>
                    </div>
                  </div>
                </div>

                <div className="space-y-4 rounded-2xl border border-[#e2e8f0] bg-[#f8fafc] p-6">
                  <h3 className="flex items-center gap-1.5 text-xs font-black uppercase tracking-wider text-[#64748b]"><Scale size={14} /> Body Circumference Logs (Inches)</h3>
                  <div className="grid grid-cols-2 gap-3 md:grid-cols-5">
                    {[["Waist Focus", "waist"], ["Hip Focus", "hip"], ["Thigh Focus", "thigh"], ["Arm Focus", "arm"], ["Glute Focus", "glutes"]].map(([label, key]) => (
                      <div key={key} className="rounded-xl border border-[#e2e8f0] bg-white p-3 text-center">
                        <label className="mb-1 block text-[10px] font-black uppercase text-slate-400">{label}</label>
                        <input type="text" value={(checkIn as any)[key]} onChange={(e) => setCheckIn(prev => ({ ...prev, [key]: e.target.value }))} placeholder="0.0" className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 p-1.5 text-center text-xs font-bold" />
                      </div>
                    ))}
                  </div>
                </div>

                <div className="space-y-4 rounded-2xl border border-[#e2e8f0] bg-[#f8fafc] p-6 text-xs font-bold text-slate-500">
                  <h3 className="text-xs font-black uppercase tracking-wider text-[#64748b]">Reflection Notes & Context</h3>
                  <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                    <TextAreaField label="Diet Notes Summary" value={checkIn.diet} onChange={(v) => setCheckIn(p => ({ ...p, diet: v }))} />
                    <TextAreaField label="Training Insights" value={checkIn.training} onChange={(v) => setCheckIn(p => ({ ...p, training: v }))} />
                    <TextAreaField label="Weekly Wins Achievement" value={checkIn.wins} onChange={(v) => setCheckIn(p => ({ ...p, wins: v }))} />
                    <TextAreaField label="Gratitude / Reflections" value={checkIn.gratitude} onChange={(v) => setCheckIn(p => ({ ...p, gratitude: v }))} />
                  </div>
                  <div className="pt-2"><TextAreaField label="Direct Inquiries for Coach Review" value={checkIn.coachQuestions} onChange={(v) => setCheckIn(p => ({ ...p, coachQuestions: v }))} labelClassName="text-indigo-600 font-black" /></div>
                </div>

                <button type="submit" className="w-full rounded-2xl bg-indigo-600 py-4 text-xs font-black uppercase tracking-widest text-white shadow-lg transition-all hover:bg-indigo-700">Submit Weekly Verification Sheet</button>
              </form>
            </div>
          )}

          {clientTab === "progress_hub" && (
            <div className="space-y-6">
              <h1 className="text-2xl font-black tracking-tight text-[#1e293b]">Progress Hub Historical Snapshots</h1>
              <div className="rounded-2xl border border-[#e2e8f0] bg-[#f8fafc] p-6">
                <table className="w-full text-left text-xs font-semibold">
                  <thead>
                    <tr className="bg-slate-900/10 text-[9px] font-black uppercase tracking-widest text-[#94a3b8] border-b border-[#e2e8f0]">
                      <th className="px-4 py-3">Timeline Milestone Node Point</th>
                      <th className="px-4 py-3">Waist (in)</th>
                      <th className="px-4 py-3">Hip (in)</th>
                      <th className="px-4 py-3">Thigh (in)</th>
                      <th className="px-4 py-3">Arm (in)</th>
                      <th className="px-4 py-3">Glutes (in)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 text-slate-700">
                    <tr className="bg-slate-50 italic text-slate-400">
                      <td className="px-4 py-3 font-bold">Baseline Startup Point ({currentClient?.startingMetrics?.date || ""})</td>
                      <td className="px-4 py-3">{currentClient?.startingMetrics?.waist || 0}"</td>
                      <td className="px-4 py-3">{currentClient?.startingMetrics?.hip || 0}"</td>
                      <td className="px-4 py-3">{currentClient?.startingMetrics?.thigh || 0}"</td>
                      <td className="px-4 py-3">{currentClient?.startingMetrics?.arm || 0}"</td>
                      <td className="px-4 py-3">{currentClient?.startingMetrics?.glutes || 0}"</td>
                    </tr>
                    {currentClient?.checkInHistory?.map((entry, index) => (
                      <tr key={index} className="hover:bg-slate-50">
                        <td className="px-4 py-3 font-bold text-indigo-600">Week {entry.weekNumber} Checked-In ({entry.date})</td>
                        <td className="px-4 py-3 text-slate-900">{entry.measurements.waist}"</td>
                        <td className="px-4 py-3 text-slate-900">{entry.measurements.hip}"</td>
                        <td className="px-4 py-3 text-slate-900">{entry.measurements.thigh}"</td>
                        <td className="px-4 py-3 text-slate-900">{entry.measurements.arm}"</td>
                        <td className="px-4 py-3 text-slate-900">{entry.measurements.glutes}"</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </main>
      )}

      {/* REUSABLE ATHLETE STEP WIZARD OVERLAY POPUP */}
      {isOnboardingOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 p-4 backdrop-blur-sm">
          <div className="flex max-h-[90vh] w-full max-w-4xl flex-col overflow-hidden rounded-3xl border border-[#e2e8f0] bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#e2e8f0] bg-[#f8fafc] px-6 py-4">
              <div>
                <h3 className="text-xl font-black text-[#1e293b]">New Client Onboarding</h3>
                <p className="mt-0.5 text-xs text-[#64748b]">Complete all 5 stages to build profile matrix nodes safely.</p>
              </div>
              <button onClick={() => setIsOnboardingOpen(false)} className="rounded-lg bg-slate-100 p-1 text-slate-400 hover:bg-slate-200"><X size={16} /></button>
            </div>

            <div className="flex items-center justify-between border-b border-[#e2e8f0] bg-[#f8fafc] px-8 py-4 text-[10px] font-black tracking-widest text-[#94a3b8]">
              <span>STEP {onboardingStep} OF 5</span>
              <div className="flex gap-4">
                {["PERSONAL", "HEALTH", "FITNESS", "GOALS", "DATA"].map((stepName, index) => (
                  <span key={stepName} className={onboardingStep === index + 1 ? "text-[#4f46e5]" : ""}>{index + 1}. {stepName}</span>
                ))}
              </div>
              <span>{onboardingStep * 20}% COMPLETE</span>
            </div>

            <div className="grid flex-1 grid-cols-1 gap-6 overflow-y-auto bg-white p-6 lg:grid-cols-3">
              <div className="space-y-4 lg:col-span-2">
                {onboardingStep === 1 && (
                  <div className="space-y-4 text-xs font-semibold">
                    <TextInput label="Full Name" value={onboarding.name} onChange={(v) => setOnboarding(p => ({ ...p, name: v }))} />
                    <TextInput label="Email Address" type="email" value={onboarding.email} onChange={(v) => setOnboarding(p => ({ ...p, email: v }))} />
                    <div className="grid grid-cols-2 gap-4">
                      <TextInput label="Phone Number" value={onboarding.phone} onChange={(v) => setOnboarding(p => ({ ...p, phone: v }))} />
                      <TextInput label="Date of Birth" type="date" value={onboarding.dob} onChange={(v) => setOnboarding(p => ({ ...p, dob: v }))} />
                    </div>
                    <TextInput label="Emergency Contact Info" value={onboarding.emergencyContact} onChange={(v) => setOnboarding(p => ({ ...p, emergencyContact: v }))} />
                  </div>
                )}

                {onboardingStep === 2 && (
                  <div className="space-y-4 text-xs font-semibold">
                    <div className="grid grid-cols-2 gap-4">
                      <SelectField label="Profile Sex Specification" value={onboarding.sex} onChange={(v) => setOnboarding(p => ({ ...p, sex: v as Sex }))} options={[["Female", "Female Profile Context"], ["Male", "Male Profile Context"]]} />
                      <SelectField label="Client Triage Focus Group" value={onboarding.clientGroup} onChange={(v) => setOnboarding(p => ({ ...p, clientGroup: v as ClientGroup }))} options={[["Weight Loss", "Weight Loss Roster Group"], ["Bodybuilding", "Bodybuilding Roster Group"], ["Mobility", "Mobility Roster Group"], ["Powerlifting", "Powerlifting Roster Group"]]} />
                    </div>
                    <TextInput label="Target Hydration Fluid Blueprint" value={onboarding.hydration} onChange={(v) => setOnboarding(p => ({ ...p, hydration: v }))} />
                    <TextInput label="Supplement List (Comma Separated)" value={onboarding.supplements} onChange={(v) => setOnboarding(p => ({ ...p, supplements: v }))} />
                  </div>
                )}

                {onboardingStep === 3 && (
                  <div className="space-y-4 text-xs font-semibold">
                    <div className="grid grid-cols-2 gap-4">
                      <TextInput label="Initial Strategy Assignment Block Name" value={onboarding.phase} onChange={(v) => setOnboarding(p => ({ ...p, phase: v }))} />
                      <TextInput label="Weekly Training Sessions Count" type="number" value={String(onboarding.sessionsCount)} onChange={(v) => setOnboarding(p => ({ ...p, sessionsCount: Number(v) }))} />
                    </div>
                    <TextInput label="Cardio Protocol Criteria Parameters" value={onboarding.cardio} onChange={(v) => setOnboarding(p => ({ ...p, cardio: v }))} />
                    <div className="grid grid-cols-2 gap-4">
                      <TextInput label="Training Day Step Target Ceiling" value={onboarding.stepTrain} onChange={(v) => setOnboarding(p => ({ ...p, stepTrain: v }))} />
                      <TextInput label="Rest Day Step Target Ceiling" value={onboarding.stepRest} onChange={(v) => setOnboarding(p => ({ ...p, stepRest: v }))} />
                    </div>
                  </div>
                )}

                {onboardingStep === 4 && (
                  <div className="space-y-4 text-xs font-semibold">
                    <h4 className="text-[10px] font-black uppercase tracking-wider text-indigo-600">Set Plan Nutritional Bounds Targets</h4>
                    <MacroEditor title="A. Training Day Targets" protein={onboarding.trainProtein} carbs={onboarding.trainCarbs} fats={onboarding.trainFats} onProteinChange={(v) => setOnboarding(p => ({ ...p, trainProtein: v }))} onCarbsChange={(v) => setOnboarding(p => ({ ...p, trainCarbs: v }))} onFatsChange={(v) => setOnboarding(p => ({ ...p, trainFats: v }))} />
                    <MacroEditor title="B. Rest Day Targets" protein={onboarding.restProtein} carbs={onboarding.restCarbs} fats={onboarding.restFats} onProteinChange={(v) => setOnboarding(p => ({ ...p, restProtein: v }))} onCarbsChange={(v) => setOnboarding(p => ({ ...p, restCarbs: v }))} onFatsChange={(v) => setOnboarding(p => ({ ...p, restFats: v }))} />
                  </div>
                )}

                {onboardingStep === 5 && (
                  <div className="space-y-4 text-xs font-semibold">
                    <h4 className="text-[10px] font-black uppercase tracking-wider text-indigo-600">Record Initial Startup Metrics Baseline</h4>
                    <div className="grid grid-cols-2 gap-4">
                      <TextInput label="Scale Weight Baseline" value={onboarding.startWeight} onChange={(v) => setOnboarding(p => ({ ...p, startWeight: v }))} />
                      <TextInput label="Waist Circumference" value={onboarding.startWaist} onChange={(v) => setOnboarding(p => ({ ...p, startWaist: v }))} />
                      <TextInput label="Hip Circumference" value={onboarding.startHip} onChange={(v) => setOnboarding(p => ({ ...p, startHip: v }))} />
                      <TextInput label="Thigh Circumference" value={onboarding.startThigh} onChange={(v) => setOnboarding(p => ({ ...p, startThigh: v }))} />
                      <TextInput label="Arm Circumference Focus" value={onboarding.startArm} onChange={(v) => setOnboarding(p => ({ ...p, startArm: v }))} />
                      <TextInput label="Glute Circumference Focus" value={onboarding.startGlutes} onChange={(v) => setOnboarding(p => ({ ...p, startGlutes: v }))} />
                    </div>
                  </div>
                )}

                <div className="mt-6 flex items-center justify-between border-t border-slate-100 pt-4">
                  <button type="button" disabled={onboardingStep === 1} onClick={() => setOnboardingStep(step => step - 1)} className="rounded-xl bg-slate-100 px-4 py-2 text-xs font-bold text-slate-500 disabled:opacity-40">Back</button>
                  {onboardingStep < 5 ? (
                    <button type="button" onClick={() => setOnboardingStep(step => step + 1)} className="flex items-center gap-1 rounded-xl bg-[#4f46e5] px-5 py-2.5 text-xs font-bold text-white shadow-sm">Save & Next <ChevronRight size={14} /></button>
                  ) : (
                    <button type="button" onClick={handleCreateClient} className="flex items-center gap-1 rounded-xl bg-emerald-600 px-5 py-2.5 text-xs font-bold text-white shadow-sm"><Check size={14} /> Instantiate Athlete Profile</button>
                  )}
                </div>
              </div>

              <div className="h-fit space-y-4 rounded-2xl border border-[#e2e8f0] bg-[#f8fafc] p-4">
                <h4 className="flex items-center gap-1 text-xs font-black uppercase tracking-wider text-indigo-900"><Info size={14} /> Wizard Side-Desk Context</h4>
                <p className="text-[11px] leading-relaxed text-[#64748b]">Initial metrics populate progress snapshots ledger sheets safely to build structural timeline nodes.</p>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function StatCard({ title, value, note, suffix, accent }: { title: string; value: string; note: string; suffix?: string; accent?: "indigo" | "rose"; }) {
  const valueColor = accent === "indigo" ? "text-indigo-600" : accent === "rose" ? "text-rose-500" : "text-[#1e293b]";
  return (
    <div className="rounded-2xl border border-[#e2e8f0] bg-white p-5 shadow-sm">
      <h3 className="text-[10px] font-black uppercase tracking-wider text-[#64748b]">{title}</h3>
      <p className={`mt-2 text-3xl font-black ${valueColor}`}>{value} {suffix ? <span className="text-xs font-medium text-slate-400">{suffix}</span> : null}</p>
      <p className="mt-2 text-[11px] text-[#64748b]">{note}</p>
    </div>
  );
}

function MetricTile({ label, value }: { label: string; value: string; }) {
  return (
    <div className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-4">
      <span className="text-[10px] font-black uppercase text-slate-400">{label}</span>
      <span className="mt-1 text-sm font-black text-slate-800">{value}</span>
    </div>
  );
}

function MacroCell({ label, value }: { label: string; value: string; }) {
  return (
    <div>
      <p className="text-[9px] font-black uppercase text-[#94a3b8]">{label}</p>
      <p className="mt-0.5 font-bold text-[#1e293b]">{value}</p>
    </div>
  );
}

function TextInput({ label, value, onChange, type = "text", placeholder }: { label: string; value: string; onChange: (value: string) => void; type?: string; placeholder?: string; }) {
  return (
    <div>
      <label className="mb-1 block uppercase tracking-wider text-[#64748b] text-[10px] font-bold">{label}</label>
      <input type={type} value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} className="w-full rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm focus:outline-none" />
    </div>
  );
}

function TextAreaField({ label, value, onChange, labelClassName = "" }: { label: string; value: string; onChange: (value: string) => void; labelClassName?: string; }) {
  return (
    <div>
      <label className={`mb-1 block text-[10px] uppercase ${labelClassName}`}>{label}</label>
      <textarea value={value} onChange={(e) => onChange(e.target.value)} className="h-16 w-full rounded-xl border border-slate-200 bg-white p-2 font-medium text-slate-700 focus:outline-none" />
    </div>
  );
}

function SelectField({ label, value, onChange, options }: { label: string; value: string; onChange: (value: string) => void; options: [string, string][]; }) {
  return (
    <div>
      <label className="mb-1 block uppercase tracking-wider text-[#64748b] text-[10px] font-bold">{label}</label>
      <select value={value} onChange={(e) => onChange(e.target.value)} className="w-full rounded-xl border border-slate-200 bg-slate-50 p-3 font-bold text-slate-700 focus:outline-none">
        {options.map(([optionValue, optionLabel]) => (
          <option key={optionValue} value={optionValue}>{optionLabel}</option>
        ))}
      </select>
    </div>
  );
}

function MacroEditor({ title, protein, carbs, fats, onProteinChange, onCarbsChange, onFatsChange }: { title: string; protein: string; carbs: string; fats: string; onProteinChange: (value: string) => void; onCarbsChange: (value: string) => void; onFatsChange: (value: string) => void; }) {
  const calories = calculateCalories(Number(protein), Number(carbs), Number(fats));
  return (
    <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-50 p-4">
      <p className="font-bold text-slate-700">{title}</p>
      <div className="grid grid-cols-3 gap-2">
        <TextInput label="PRO (g)" type="number" value={protein} onChange={onProteinChange} />
        <TextInput label="CHO (g)" type="number" value={carbs} onChange={onCarbsChange} />
        <TextInput label="FAT (g)" type="number" value={fats} onChange={onFatsChange} />
      </div>
      <p className="text-[11px] font-bold italic text-slate-400">Total Energy Allocation: {calories} kcal</p>
    </div>
  );
}