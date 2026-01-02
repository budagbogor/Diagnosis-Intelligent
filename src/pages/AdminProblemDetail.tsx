import { useEffect } from "react";
import { useParams, Link } from "react-router-dom";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Surface } from "@/components/Surface";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useToast } from "@/hooks/use-toast";
import { AlertCircle, ArrowLeft, Plus, Trash2 } from "lucide-react";

// ==== Zod schemas ====
const symptomSchema = z.object({
  symptom_description: z.string().trim().min(1, "Deskripsi gejala wajib diisi").max(1000, "Maksimal 1000 karakter"),
  symptom_type: z.string().trim().max(100, "Maksimal 100 karakter").optional().or(z.literal("") as z.ZodType<string | undefined>),
  occurrence_condition: z
    .string()
    .trim()
    .max(200, "Maksimal 200 karakter")
    .optional()
    .or(z.literal("") as z.ZodType<string | undefined>),
  frequency: z.string().trim().max(100, "Maksimal 100 karakter").optional().or(z.literal("") as z.ZodType<string | undefined>),
});

const dtcSchema = z.object({
  dtc_code: z
    .string()
    .trim()
    .min(1, "Kode DTC wajib diisi")
    .max(20, "Maksimal 20 karakter")
    .regex(/^[A-Z][0-9A-F]{3,4}$/i, "Format umum DTC mis. P0300, P0171, C0035"),
  dtc_type: z.string().trim().max(100, "Maksimal 100 karakter").optional().or(z.literal("") as z.ZodType<string | undefined>),
  dtc_description: z
    .string()
    .trim()
    .max(1000, "Maksimal 1000 karakter")
    .optional()
    .or(z.literal("") as z.ZodType<string | undefined>),
  obd_standard: z.string().trim().max(50, "Maksimal 50 karakter").optional().or(z.literal("") as z.ZodType<string | undefined>),
});

const sensorSchema = z.object({
  sensor_name: z.string().trim().min(1, "Nama sensor wajib diisi").max(150, "Maksimal 150 karakter"),
  sensor_location: z.string().trim().max(200, "Maksimal 200 karakter").optional().or(z.literal("") as z.ZodType<string | undefined>),
  failure_mode: z.string().trim().max(200, "Maksimal 200 karakter").optional().or(z.literal("") as z.ZodType<string | undefined>),
  testing_method: z.string().trim().max(1000, "Maksimal 1000 karakter").optional().or(z.literal("") as z.ZodType<string | undefined>),
});

const actuatorSchema = z.object({
  actuator_name: z.string().trim().min(1, "Nama aktuator wajib diisi").max(150, "Maksimal 150 karakter"),
  actuator_type: z.string().trim().max(100, "Maksimal 100 karakter").optional().or(z.literal("") as z.ZodType<string | undefined>),
  failure_symptoms: z
    .string()
    .trim()
    .max(1000, "Maksimal 1000 karakter")
    .optional()
    .or(z.literal("") as z.ZodType<string | undefined>),
  testing_procedure: z
    .string()
    .trim()
    .max(1500, "Maksimal 1500 karakter")
    .optional()
    .or(z.literal("") as z.ZodType<string | undefined>),
});

const solutionSchema = z.object({
  solution_step: z.string().trim().min(1, "Langkah perbaikan wajib diisi").max(1500, "Maksimal 1500 karakter"),
  step_order: z.coerce
    .number({ invalid_type_error: "Urutan langkah harus berupa angka" })
    .int("Harus bilangan bulat")
    .min(1, "Minimal urutan 1"),
  estimated_time: z
    .coerce
    .number({ invalid_type_error: "Estimasi waktu harus berupa angka" })
    .int("Harus bilangan bulat")
    .min(0, "Tidak boleh negatif")
    .max(10000, "Terlalu besar")
    .optional(),
  difficulty_level: z
    .string()
    .trim()
    .max(50, "Maksimal 50 karakter")
    .optional()
    .or(z.literal("") as z.ZodType<string | undefined>),
  special_notes: z.string().trim().max(1000, "Maksimal 1000 karakter").optional().or(z.literal("") as z.ZodType<string | undefined>),
});

const safetySchema = z.object({
  precaution_type: z.string().trim().max(150, "Maksimal 150 karakter").optional().or(z.literal("") as z.ZodType<string | undefined>),
  warning_level: z.string().trim().max(50, "Maksimal 50 karakter").optional().or(z.literal("") as z.ZodType<string | undefined>),
  safety_description: z
    .string()
    .trim()
    .min(1, "Deskripsi keselamatan wajib diisi")
    .max(1500, "Maksimal 1500 karakter"),
  ppe_required: z.string().trim().max(300, "Maksimal 300 karakter").optional().or(z.literal("") as z.ZodType<string | undefined>),
  hazard_type: z.string().trim().max(200, "Maksimal 200 karakter").optional().or(z.literal("") as z.ZodType<string | undefined>),
  emergency_procedure: z
    .string()
    .trim()
    .max(1500, "Maksimal 1500 karakter")
    .optional()
    .or(z.literal("") as z.ZodType<string | undefined>),
});

const theorySchema = z.object({
  theory_title: z.string().trim().min(1, "Judul teori wajib diisi").max(200, "Maksimal 200 karakter"),
  technical_explanation: z
    .string()
    .trim()
    .min(1, "Penjelasan teknis wajib diisi")
    .max(4000, "Maksimal 4000 karakter"),
  system_operation: z.string().trim().max(3000, "Maksimal 3000 karakter").optional().or(z.literal("") as z.ZodType<string | undefined>),
  failure_mechanism: z
    .string()
    .trim()
    .max(3000, "Maksimal 3000 karakter")
    .optional()
    .or(z.literal("") as z.ZodType<string | undefined>),
  preventive_measures: z
    .string()
    .trim()
    .max(3000, "Maksimal 3000 karakter")
    .optional()
    .or(z.literal("") as z.ZodType<string | undefined>),
  reference_links: z
    .string()
    .trim()
    .max(2000, "Maksimal 2000 karakter")
    .optional()
    .or(z.literal("") as z.ZodType<string | undefined>),
});

const vehicleModelSchema = z.object({
  manufacturer: z.string().trim().min(1, "Pabrikan wajib diisi").max(150, "Maksimal 150 karakter"),
  model_name: z.string().trim().min(1, "Model wajib diisi").max(150, "Maksimal 150 karakter"),
  year_range: z.string().trim().max(50, "Maksimal 50 karakter").optional().or(z.literal("") as z.ZodType<string | undefined>),
  engine_type: z.string().trim().max(100, "Maksimal 100 karakter").optional().or(z.literal("") as z.ZodType<string | undefined>),
  transmission_type: z.string().trim().max(100, "Maksimal 100 karakter").optional().or(z.literal("") as z.ZodType<string | undefined>),
  market_region: z.string().trim().max(100, "Maksimal 100 karakter").optional().or(z.literal("") as z.ZodType<string | undefined>),
});

// ==== Types ====
type SymptomFormValues = z.infer<typeof symptomSchema>;
type DtcFormValues = z.infer<typeof dtcSchema>;
type SensorFormValues = z.infer<typeof sensorSchema>;
type ActuatorFormValues = z.infer<typeof actuatorSchema>;
type SolutionFormValues = z.infer<typeof solutionSchema>;
type SafetyFormValues = z.infer<typeof safetySchema>;
type TheoryFormValues = z.infer<typeof theorySchema>;
type VehicleModelFormValues = z.infer<typeof vehicleModelSchema>;

type ProblemHeader = {
  problem_id: string;
  problem_code: string;
  problem_name: string;
  system_category: string;
  severity_level: string;
};

type SymptomRow = {
  symptom_id: string;
  symptom_description: string;
  symptom_type: string | null;
  occurrence_condition: string | null;
  frequency: string | null;
};

type DtcRow = {
  dtc_id: string;
  dtc_code: string;
  dtc_type: string | null;
  dtc_description: string | null;
  obd_standard: string | null;
};

type SensorRow = {
  sensor_id: string;
  sensor_name: string;
  sensor_location: string | null;
  failure_mode: string | null;
  testing_method: string | null;
};

type ActuatorRow = {
  actuator_id: string;
  actuator_name: string;
  actuator_type: string | null;
  failure_symptoms: string | null;
  testing_procedure: string | null;
};

type SolutionRow = {
  solution_id: string;
  solution_step: string;
  step_order: number;
  estimated_time: number | null;
  difficulty_level: string | null;
  special_notes: string | null;
};

type SafetyRow = {
  safety_id: string;
  precaution_type: string | null;
  warning_level: string | null;
  safety_description: string;
  ppe_required: string | null;
  hazard_type: string | null;
  emergency_procedure: string | null;
};

type TheoryRow = {
  theory_id: string;
  theory_title: string;
  technical_explanation: string | null;
  system_operation: string | null;
  failure_mechanism: string | null;
  preventive_measures: string | null;
  reference_links: string | null;
};

type VehicleModelRow = {
  model_id: string;
  manufacturer: string;
  model_name: string;
  year_range: string | null;
  engine_type: string | null;
  transmission_type: string | null;
  market_region: string | null;
};

// ==== Fetch helpers ====
const fetchProblemDetail = async (problemId: string) => {
  const { data, error } = await supabase
    .from("problems")
    .select("problem_id, problem_code, problem_name, system_category, severity_level")
    .eq("problem_id", problemId)
    .maybeSingle();

  if (error) throw error;
  if (!data) throw new Error("Problem tidak ditemukan");
  return data as ProblemHeader;
};

const fetchSymptoms = async (problemId: string): Promise<SymptomRow[]> => {
  const { data, error } = await supabase
    .from("symptoms")
    .select("symptom_id, symptom_description, symptom_type, occurrence_condition, frequency")
    .eq("problem_id", problemId)
    .order("symptom_id", { ascending: true });

  if (error) throw error;
  return data ?? [];
};

const fetchDtcs = async (problemId: string): Promise<DtcRow[]> => {
  const { data, error } = await supabase
    .from("dtc_codes")
    .select("dtc_id, dtc_code, dtc_type, dtc_description, obd_standard")
    .eq("problem_id", problemId)
    .order("dtc_code", { ascending: true });

  if (error) throw error;
  return data ?? [];
};

const fetchSensors = async (problemId: string): Promise<SensorRow[]> => {
  const { data, error } = await supabase
    .from("sensors")
    .select("sensor_id, sensor_name, sensor_location, failure_mode, testing_method")
    .eq("problem_id", problemId)
    .order("sensor_name", { ascending: true });

  if (error) throw error;
  return data ?? [];
};

const fetchActuators = async (problemId: string): Promise<ActuatorRow[]> => {
  const { data, error } = await supabase
    .from("actuators")
    .select("actuator_id, actuator_name, actuator_type, failure_symptoms, testing_procedure")
    .eq("problem_id", problemId)
    .order("actuator_name", { ascending: true });

  if (error) throw error;
  return data ?? [];
};

const fetchSolutions = async (problemId: string): Promise<SolutionRow[]> => {
  const { data, error } = await supabase
    .from("solutions")
    .select("solution_id, solution_step, step_order, estimated_time, difficulty_level, special_notes")
    .eq("problem_id", problemId)
    .order("step_order", { ascending: true });

  if (error) throw error;
  return data ?? [];
};

const fetchSafety = async (problemId: string): Promise<SafetyRow[]> => {
  const { data, error } = await supabase
    .from("safety_precautions")
    .select(
      "safety_id, precaution_type, warning_level, safety_description, ppe_required, hazard_type, emergency_procedure",
    )
    .eq("problem_id", problemId)
    .order("safety_id", { ascending: true });

  if (error) throw error;
  return data ?? [];
};

const fetchTheories = async (problemId: string): Promise<TheoryRow[]> => {
  const { data, error } = await supabase
    .from("technical_theory")
    .select(
      "theory_id, theory_title, technical_explanation, system_operation, failure_mechanism, preventive_measures, reference_links",
    )
    .eq("problem_id", problemId)
    .order("theory_id", { ascending: true });

  if (error) throw error;
  return data ?? [];
};

const fetchVehicleModels = async (problemId: string): Promise<VehicleModelRow[]> => {
  const { data, error } = await supabase
    .from("vehicle_models")
    .select("model_id, manufacturer, model_name, year_range, engine_type, transmission_type, market_region")
    .eq("problem_id", problemId)
    .order("manufacturer", { ascending: true });

  if (error) throw error;
  return data ?? [];
};

// ==== Component ====
const AdminProblemDetail = () => {
  const { id } = useParams<{ id: string }>();
  const problemId = id ?? "";
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Forms
  const {
    register: registerSymptom,
    handleSubmit: handleSubmitSymptom,
    reset: resetSymptom,
    formState: { errors: symptomErrors, isSubmitting: isSubmittingSymptom },
  } = useForm<SymptomFormValues>({ resolver: zodResolver(symptomSchema) });

  const {
    register: registerDtc,
    handleSubmit: handleSubmitDtc,
    reset: resetDtc,
    formState: { errors: dtcErrors, isSubmitting: isSubmittingDtc },
  } = useForm<DtcFormValues>({ resolver: zodResolver(dtcSchema) });

  const {
    register: registerSensor,
    handleSubmit: handleSubmitSensor,
    reset: resetSensor,
    formState: { errors: sensorErrors, isSubmitting: isSubmittingSensor },
  } = useForm<SensorFormValues>({ resolver: zodResolver(sensorSchema) });

  const {
    register: registerActuator,
    handleSubmit: handleSubmitActuator,
    reset: resetActuator,
    formState: { errors: actuatorErrors, isSubmitting: isSubmittingActuator },
  } = useForm<ActuatorFormValues>({ resolver: zodResolver(actuatorSchema) });

  const {
    register: registerSolution,
    handleSubmit: handleSubmitSolution,
    reset: resetSolution,
    formState: { errors: solutionErrors, isSubmitting: isSubmittingSolution },
  } = useForm<SolutionFormValues>({ resolver: zodResolver(solutionSchema) });

  const {
    register: registerSafety,
    handleSubmit: handleSubmitSafety,
    reset: resetSafety,
    formState: { errors: safetyErrors, isSubmitting: isSubmittingSafety },
  } = useForm<SafetyFormValues>({ resolver: zodResolver(safetySchema) });

  const {
    register: registerTheory,
    handleSubmit: handleSubmitTheory,
    reset: resetTheory,
    formState: { errors: theoryErrors, isSubmitting: isSubmittingTheory },
  } = useForm<TheoryFormValues>({ resolver: zodResolver(theorySchema) });

  const {
    register: registerVehicle,
    handleSubmit: handleSubmitVehicle,
    reset: resetVehicle,
    formState: { errors: vehicleErrors, isSubmitting: isSubmittingVehicle },
  } = useForm<VehicleModelFormValues>({ resolver: zodResolver(vehicleModelSchema) });

  // Queries
  const {
    data: problem,
    isLoading: isLoadingProblem,
    isError: isProblemError,
    error: problemError,
  } = useQuery({
    queryKey: ["problem", problemId],
    queryFn: () => fetchProblemDetail(problemId),
    enabled: Boolean(problemId),
  });

  const { data: symptoms, isLoading: isLoadingSymptoms } = useQuery({
    queryKey: ["symptoms", problemId],
    queryFn: () => fetchSymptoms(problemId),
    enabled: Boolean(problemId),
  });

  const { data: dtcs, isLoading: isLoadingDtcs } = useQuery({
    queryKey: ["dtc_codes", problemId],
    queryFn: () => fetchDtcs(problemId),
    enabled: Boolean(problemId),
  });

  const { data: sensors, isLoading: isLoadingSensors } = useQuery({
    queryKey: ["sensors", problemId],
    queryFn: () => fetchSensors(problemId),
    enabled: Boolean(problemId),
  });

  const { data: actuators, isLoading: isLoadingActuators } = useQuery({
    queryKey: ["actuators", problemId],
    queryFn: () => fetchActuators(problemId),
    enabled: Boolean(problemId),
  });

  const { data: solutions, isLoading: isLoadingSolutions } = useQuery({
    queryKey: ["solutions", problemId],
    queryFn: () => fetchSolutions(problemId),
    enabled: Boolean(problemId),
  });

  const { data: safety, isLoading: isLoadingSafety } = useQuery({
    queryKey: ["safety", problemId],
    queryFn: () => fetchSafety(problemId),
    enabled: Boolean(problemId),
  });

  const { data: theories, isLoading: isLoadingTheories } = useQuery({
    queryKey: ["technical_theory", problemId],
    queryFn: () => fetchTheories(problemId),
    enabled: Boolean(problemId),
  });

  const { data: vehicleModels, isLoading: isLoadingVehicles } = useQuery({
    queryKey: ["vehicle_models", problemId],
    queryFn: () => fetchVehicleModels(problemId),
    enabled: Boolean(problemId),
  });

  // Mutations (create)
  const createSymptom = useMutation({
    mutationFn: async (values: SymptomFormValues) => {
      const payload = {
        problem_id: problemId,
        symptom_description: values.symptom_description.trim(),
        symptom_type: values.symptom_type?.trim() || null,
        occurrence_condition: values.occurrence_condition?.trim() || null,
        frequency: values.frequency?.trim() || null,
      };
      const { error } = await supabase.from("symptoms").insert(payload);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["symptoms", problemId] });
      toast({ title: "Gejala ditambahkan", description: "Symptom baru berhasil disimpan." });
      resetSymptom();
    },
    onError: (err: any) => {
      toast({
        title: "Gagal menyimpan gejala",
        description: err?.message ?? "Terjadi kesalahan saat menyimpan symptom.",
        variant: "destructive",
      });
    },
  });

  const createDtc = useMutation({
    mutationFn: async (values: DtcFormValues) => {
      const payload = {
        problem_id: problemId,
        dtc_code: values.dtc_code.trim().toUpperCase(),
        dtc_type: values.dtc_type?.trim() || null,
        dtc_description: values.dtc_description?.trim() || null,
        obd_standard: values.obd_standard?.trim() || null,
      };
      const { error } = await supabase.from("dtc_codes").insert(payload);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["dtc_codes", problemId] });
      toast({ title: "DTC ditambahkan", description: "Kode DTC baru berhasil disimpan." });
      resetDtc();
    },
    onError: (err: any) => {
      toast({
        title: "Gagal menyimpan DTC",
        description: err?.message ?? "Terjadi kesalahan saat menyimpan DTC.",
        variant: "destructive",
      });
    },
  });

  const createSensor = useMutation({
    mutationFn: async (values: SensorFormValues) => {
      const payload = {
        problem_id: problemId,
        sensor_name: values.sensor_name.trim(),
        sensor_location: values.sensor_location?.trim() || null,
        failure_mode: values.failure_mode?.trim() || null,
        testing_method: values.testing_method?.trim() || null,
      };
      const { error } = await supabase.from("sensors").insert(payload);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["sensors", problemId] });
      toast({ title: "Sensor ditambahkan", description: "Data sensor baru berhasil disimpan." });
      resetSensor();
    },
    onError: (err: any) => {
      toast({
        title: "Gagal menyimpan sensor",
        description: err?.message ?? "Terjadi kesalahan saat menyimpan sensor.",
        variant: "destructive",
      });
    },
  });

  const createActuator = useMutation({
    mutationFn: async (values: ActuatorFormValues) => {
      const payload = {
        problem_id: problemId,
        actuator_name: values.actuator_name.trim(),
        actuator_type: values.actuator_type?.trim() || null,
        failure_symptoms: values.failure_symptoms?.trim() || null,
        testing_procedure: values.testing_procedure?.trim() || null,
      };
      const { error } = await supabase.from("actuators").insert(payload);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["actuators", problemId] });
      toast({ title: "Aktuator ditambahkan", description: "Data aktuator baru berhasil disimpan." });
      resetActuator();
    },
    onError: (err: any) => {
      toast({
        title: "Gagal menyimpan aktuator",
        description: err?.message ?? "Terjadi kesalahan saat menyimpan aktuator.",
        variant: "destructive",
      });
    },
  });

  const createSolution = useMutation({
    mutationFn: async (values: SolutionFormValues) => {
      const payload = {
        problem_id: problemId,
        solution_step: values.solution_step.trim(),
        step_order: values.step_order,
        estimated_time: values.estimated_time ?? null,
        difficulty_level: values.difficulty_level?.trim() || null,
        special_notes: values.special_notes?.trim() || null,
      };
      const { error } = await supabase.from("solutions").insert(payload);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["solutions", problemId] });
      toast({ title: "Langkah perbaikan ditambahkan", description: "Solution baru berhasil disimpan." });
      resetSolution();
    },
    onError: (err: any) => {
      toast({
        title: "Gagal menyimpan solusi",
        description: err?.message ?? "Terjadi kesalahan saat menyimpan solusi.",
        variant: "destructive",
      });
    },
  });

  const createSafety = useMutation({
    mutationFn: async (values: SafetyFormValues) => {
      const payload = {
        problem_id: problemId,
        precaution_type: values.precaution_type?.trim() || null,
        warning_level: values.warning_level?.trim() || null,
        safety_description: values.safety_description.trim(),
        ppe_required: values.ppe_required?.trim() || null,
        hazard_type: values.hazard_type?.trim() || null,
        emergency_procedure: values.emergency_procedure?.trim() || null,
      };
      const { error } = await supabase.from("safety_precautions").insert(payload);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["safety", problemId] });
      toast({ title: "Safety precaution ditambahkan", description: "Data keselamatan baru berhasil disimpan." });
      resetSafety();
    },
    onError: (err: any) => {
      toast({
        title: "Gagal menyimpan safety precaution",
        description: err?.message ?? "Terjadi kesalahan saat menyimpan safety precaution.",
        variant: "destructive",
      });
    },
  });

  const createTheory = useMutation({
    mutationFn: async (values: TheoryFormValues) => {
      const payload = {
        problem_id: problemId,
        theory_title: values.theory_title.trim(),
        technical_explanation: values.technical_explanation.trim(),
        system_operation: values.system_operation?.trim() || null,
        failure_mechanism: values.failure_mechanism?.trim() || null,
        preventive_measures: values.preventive_measures?.trim() || null,
        reference_links: values.reference_links?.trim() || null,
      };
      const { error } = await supabase.from("technical_theory").insert(payload);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["technical_theory", problemId] });
      toast({ title: "Technical theory ditambahkan", description: "Teori teknis baru berhasil disimpan." });
      resetTheory();
    },
    onError: (err: any) => {
      toast({
        title: "Gagal menyimpan technical theory",
        description: err?.message ?? "Terjadi kesalahan saat menyimpan teori teknis.",
        variant: "destructive",
      });
    },
  });

  const createVehicleModel = useMutation({
    mutationFn: async (values: VehicleModelFormValues) => {
      const payload = {
        problem_id: problemId,
        manufacturer: values.manufacturer.trim(),
        model_name: values.model_name.trim(),
        year_range: values.year_range?.trim() || null,
        engine_type: values.engine_type?.trim() || null,
        transmission_type: values.transmission_type?.trim() || null,
        market_region: values.market_region?.trim() || null,
      };
      const { error } = await supabase.from("vehicle_models").insert(payload);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["vehicle_models", problemId] });
      toast({ title: "Vehicle model ditambahkan", description: "Model kendaraan baru berhasil disimpan." });
      resetVehicle();
    },
    onError: (err: any) => {
      toast({
        title: "Gagal menyimpan vehicle model",
        description: err?.message ?? "Terjadi kesalahan saat menyimpan vehicle model.",
        variant: "destructive",
      });
    },
  });

  // Mutations (delete)
  const deleteSymptom = useMutation({
    mutationFn: async (symptomId: string) => {
      const { error } = await supabase.from("symptoms").delete().eq("symptom_id", symptomId);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["symptoms", problemId] });
      toast({ title: "Gejala dihapus", description: "Symptom berhasil dihapus." });
    },
    onError: (err: any) => {
      toast({
        title: "Gagal menghapus gejala",
        description: err?.message ?? "Terjadi kesalahan saat menghapus symptom.",
        variant: "destructive",
      });
    },
  });

  const deleteDtc = useMutation({
    mutationFn: async (dtcId: string) => {
      const { error } = await supabase.from("dtc_codes").delete().eq("dtc_id", dtcId);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["dtc_codes", problemId] });
      toast({ title: "DTC dihapus", description: "Kode DTC berhasil dihapus." });
    },
    onError: (err: any) => {
      toast({
        title: "Gagal menghapus DTC",
        description: err?.message ?? "Terjadi kesalahan saat menghapus DTC.",
        variant: "destructive",
      });
    },
  });

  const deleteSensor = useMutation({
    mutationFn: async (sensorId: string) => {
      const { error } = await supabase.from("sensors").delete().eq("sensor_id", sensorId);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["sensors", problemId] });
      toast({ title: "Sensor dihapus", description: "Data sensor berhasil dihapus." });
    },
    onError: (err: any) => {
      toast({
        title: "Gagal menghapus sensor",
        description: err?.message ?? "Terjadi kesalahan saat menghapus sensor.",
        variant: "destructive",
      });
    },
  });

  const deleteActuator = useMutation({
    mutationFn: async (actuatorId: string) => {
      const { error } = await supabase.from("actuators").delete().eq("actuator_id", actuatorId);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["actuators", problemId] });
      toast({ title: "Aktuator dihapus", description: "Data aktuator berhasil dihapus." });
    },
    onError: (err: any) => {
      toast({
        title: "Gagal menghapus aktuator",
        description: err?.message ?? "Terjadi kesalahan saat menghapus aktuator.",
        variant: "destructive",
      });
    },
  });

  const deleteSolution = useMutation({
    mutationFn: async (solutionId: string) => {
      const { error } = await supabase.from("solutions").delete().eq("solution_id", solutionId);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["solutions", problemId] });
      toast({ title: "Solusi dihapus", description: "Step perbaikan berhasil dihapus." });
    },
    onError: (err: any) => {
      toast({
        title: "Gagal menghapus solusi",
        description: err?.message ?? "Terjadi kesalahan saat menghapus solusi.",
        variant: "destructive",
      });
    },
  });

  const deleteSafety = useMutation({
    mutationFn: async (safetyId: string) => {
      const { error } = await supabase.from("safety_precautions").delete().eq("safety_id", safetyId);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["safety", problemId] });
      toast({ title: "Safety precaution dihapus", description: "Data keselamatan berhasil dihapus." });
    },
    onError: (err: any) => {
      toast({
        title: "Gagal menghapus safety precaution",
        description: err?.message ?? "Terjadi kesalahan saat menghapus safety precaution.",
        variant: "destructive",
      });
    },
  });

  const deleteTheory = useMutation({
    mutationFn: async (theoryId: string) => {
      const { error } = await supabase.from("technical_theory").delete().eq("theory_id", theoryId);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["technical_theory", problemId] });
      toast({ title: "Technical theory dihapus", description: "Teori teknis berhasil dihapus." });
    },
    onError: (err: any) => {
      toast({
        title: "Gagal menghapus technical theory",
        description: err?.message ?? "Terjadi kesalahan saat menghapus teori teknis.",
        variant: "destructive",
      });
    },
  });

  const deleteVehicleModel = useMutation({
    mutationFn: async (modelId: string) => {
      const { error } = await supabase.from("vehicle_models").delete().eq("model_id", modelId);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["vehicle_models", problemId] });
      toast({ title: "Vehicle model dihapus", description: "Model kendaraan berhasil dihapus." });
    },
    onError: (err: any) => {
      toast({
        title: "Gagal menghapus vehicle model",
        description: err?.message ?? "Terjadi kesalahan saat menghapus vehicle model.",
        variant: "destructive",
      });
    },
  });

  useEffect(() => {
    if (!problemId) {
      toast({
        title: "ID problem tidak valid",
        description: "Pastikan Anda membuka detail dari daftar Problems.",
        variant: "destructive",
      });
    }
  }, [problemId, toast]);

  return (
    <div className="min-h-screen bg-[radial-gradient(circle_at_top,_hsl(var(--gradient-hero))_0,_hsl(var(--background))_55%)] pb-16">
      <main className="container space-y-8 pt-10 md:pt-12">
        <div className="flex items-center justify-between gap-4">
          <div className="space-y-1">
            <p className="text-xs font-semibold uppercase tracking-[0.24em] text-muted-foreground">Admin · Problem Detail</p>
            {isLoadingProblem && <h1 className="text-lg font-semibold tracking-tight md:text-2xl">Memuat problem...</h1>}
            {isProblemError && (
              <p className="flex items-center gap-1 text-sm text-destructive">
                <AlertCircle className="h-4 w-4" />
                {problemError instanceof Error ? problemError.message : "Gagal memuat data problem."}
              </p>
            )}
            {problem && (
              <div className="space-y-1">
                <h1 className="text-2xl font-semibold tracking-tight md:text-3xl">{problem.problem_name}</h1>
                <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                  <span className="font-mono text-[11px] tracking-[0.18em] text-primary">{problem.problem_code}</span>
                  <span>•</span>
                  <span>{problem.system_category}</span>
                  <span>•</span>
                  <Badge variant="outline" className="text-[11px] tracking-[0.16em]">
                    {problem.severity_level}
                  </Badge>
                </div>
              </div>
            )}
          </div>
          <div className="flex items-center gap-2">
            <Button asChild variant="outline" size="sm">
              <Link to="/admin/problems">
                <ArrowLeft className="mr-1 h-3.5 w-3.5" /> Kembali ke daftar
              </Link>
            </Button>
          </div>
        </div>

        <Tabs defaultValue="symptoms" className="space-y-4">
          <TabsList className="w-full justify-start overflow-x-auto">
            <TabsTrigger value="symptoms">Symptoms</TabsTrigger>
            <TabsTrigger value="dtc">DTC Codes</TabsTrigger>
            <TabsTrigger value="sensors">Sensors</TabsTrigger>
            <TabsTrigger value="actuators">Actuators</TabsTrigger>
            <TabsTrigger value="solutions">Solutions</TabsTrigger>
            <TabsTrigger value="safety">Safety</TabsTrigger>
            <TabsTrigger value="theory">Technical Theory</TabsTrigger>
            <TabsTrigger value="vehicles">Vehicle Models</TabsTrigger>
          </TabsList>

          {/* Symptoms */}
          <TabsContent value="symptoms">
            <Surface intent="neutral" padding="lg" className="space-y-4">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <h2 className="text-sm font-semibold uppercase tracking-[0.18em] text-muted-foreground">Symptoms</h2>
                  <p className="text-xs text-muted-foreground">
                    Catat gejala yang dapat dirasakan teknisi atau pelanggan: suara, getaran, bau, perilaku, atau indikator.
                  </p>
                </div>
                <Badge variant="outline" className="text-[11px] uppercase tracking-[0.18em]">
                  <Plus className="mr-1 h-3 w-3" />
                  Add
                </Badge>
              </div>

              <form onSubmit={handleSubmitSymptom((values) => createSymptom.mutateAsync(values))} className="space-y-3">
                <div className="space-y-1.5">
                  <Label htmlFor="symptom_description">Deskripsi Gejala</Label>
                  <Textarea
                    id="symptom_description"
                    rows={3}
                    placeholder="Mis. getaran kuat di setir saat kecepatan &gt; 80 km/jam"
                    {...registerSymptom("symptom_description")}
                  />
                  {symptomErrors.symptom_description && (
                    <p className="flex items-center gap-1 text-xs text-destructive">
                      <AlertCircle className="h-3 w-3" />
                      {symptomErrors.symptom_description.message}
                    </p>
                  )}
                </div>

                <div className="grid gap-3 md:grid-cols-3">
                  <div className="space-y-1.5">
                    <Label htmlFor="symptom_type">Tipe</Label>
                    <Input
                      id="symptom_type"
                      placeholder="Visual / Audio / Performance / Warning Light"
                      {...registerSymptom("symptom_type")}
                    />
                    {symptomErrors.symptom_type && (
                      <p className="flex items-center gap-1 text-xs text-destructive">
                        <AlertCircle className="h-3 w-3" />
                        {symptomErrors.symptom_type.message}
                      </p>
                    )}
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="occurrence_condition">Kondisi Muncul</Label>
                    <Input
                      id="occurrence_condition"
                      placeholder="Idle / akselerasi / high speed / cold start"
                      {...registerSymptom("occurrence_condition")}
                    />
                    {symptomErrors.occurrence_condition && (
                      <p className="flex items-center gap-1 text-xs text-destructive">
                        <AlertCircle className="h-3 w-3" />
                        {symptomErrors.occurrence_condition.message}
                      </p>
                    )}
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="frequency">Frekuensi</Label>
                    <Input
                      id="frequency"
                      placeholder="Always / Intermittent / Occasional"
                      {...registerSymptom("frequency")}
                    />
                    {symptomErrors.frequency && (
                      <p className="flex items-center gap-1 text-xs text-destructive">
                        <AlertCircle className="h-3 w-3" />
                        {symptomErrors.frequency.message}
                      </p>
                    )}
                  </div>
                </div>

                <div className="flex items-center justify-end gap-2">
                  <Button type="submit" size="sm" variant="hero" disabled={isSubmittingSymptom || createSymptom.isPending}>
                    {createSymptom.isPending ? "Menyimpan..." : "Simpan Symptom"}
                  </Button>
                </div>
              </form>

              <div className="space-y-2">
                <h3 className="text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground">Daftar Symptoms</h3>
                {isLoadingSymptoms && <p className="text-xs text-muted-foreground">Memuat symptoms...</p>}
                {!isLoadingSymptoms && (!symptoms || symptoms.length === 0) && (
                  <p className="text-xs text-muted-foreground">Belum ada symptom untuk problem ini.</p>
                )}

                {!isLoadingSymptoms && symptoms && symptoms.length > 0 && (
                  <div className="overflow-hidden rounded-xl border border-border/60 bg-background/40">
                    <Table>
                      <TableHeader>
                        <TableRow className="bg-muted/40">
                          <TableHead className="text-xs uppercase tracking-[0.16em]">Deskripsi</TableHead>
                          <TableHead className="w-[120px] text-xs uppercase tracking-[0.16em]">Tipe</TableHead>
                          <TableHead className="w-[160px] text-xs uppercase tracking-[0.16em]">Kondisi</TableHead>
                          <TableHead className="w-[110px] text-xs uppercase tracking-[0.16em]">Frekuensi</TableHead>
                          <TableHead className="w-[60px] text-right text-xs uppercase tracking-[0.16em]">Aksi</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {symptoms.map((s) => (
                          <TableRow key={s.symptom_id}>
                            <TableCell className="text-xs text-muted-foreground">{s.symptom_description}</TableCell>
                            <TableCell className="text-xs text-muted-foreground">{s.symptom_type}</TableCell>
                            <TableCell className="text-xs text-muted-foreground">{s.occurrence_condition}</TableCell>
                            <TableCell className="text-xs text-muted-foreground">{s.frequency}</TableCell>
                            <TableCell className="text-right">
                              <Button
                                variant="ghost"
                                size="icon"
                                className="h-8 w-8 text-muted-foreground hover:text-destructive"
                                onClick={() => deleteSymptom.mutate(s.symptom_id)}
                              >
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                )}
              </div>
            </Surface>
          </TabsContent>

          {/* DTC Codes */}
          <TabsContent value="dtc">
            <Surface intent="neutral" padding="lg" className="space-y-4">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <h2 className="text-sm font-semibold uppercase tracking-[0.18em] text-muted-foreground">DTC Codes</h2>
                  <p className="text-xs text-muted-foreground">
                    Hubungkan kode DTC dari scanner ke problem ini untuk mempercepat diagnosa otomatis.
                  </p>
                </div>
                <Badge variant="outline" className="text-[11px] uppercase tracking-[0.18em]">
                  <Plus className="mr-1 h-3 w-3" />
                  Add
                </Badge>
              </div>

              <form onSubmit={handleSubmitDtc((values) => createDtc.mutateAsync(values))} className="space-y-3">
                <div className="grid gap-3 md:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label htmlFor="dtc_code">Kode DTC</Label>
                    <Input id="dtc_code" placeholder="P0300" {...registerDtc("dtc_code")} />
                    {dtcErrors.dtc_code && (
                      <p className="flex items-center gap-1 text-xs text-destructive">
                        <AlertCircle className="h-3 w-3" />
                        {dtcErrors.dtc_code.message}
                      </p>
                    )}
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="dtc_type">Tipe DTC</Label>
                    <Input
                      id="dtc_type"
                      placeholder="Powertrain / Chassis / Body / Network"
                      {...registerDtc("dtc_type")}
                    />
                    {dtcErrors.dtc_type && (
                      <p className="flex items-center gap-1 text-xs text-destructive">
                        <AlertCircle className="h-3 w-3" />
                        {dtcErrors.dtc_type.message}
                      </p>
                    )}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="dtc_description">Deskripsi</Label>
                  <Textarea
                    id="dtc_description"
                    rows={3}
                    placeholder="Mis. Misfire acak terdeteksi pada beberapa silinder"
                    {...registerDtc("dtc_description")}
                  />
                  {dtcErrors.dtc_description && (
                    <p className="flex items-center gap-1 text-xs text-destructive">
                      <AlertCircle className="h-3 w-3" />
                      {dtcErrors.dtc_description.message}
                    </p>
                  )}
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="obd_standard">Standar OBD</Label>
                  <Input id="obd_standard" placeholder="OBD-II / EOBD / JOBD" {...registerDtc("obd_standard")} />
                  {dtcErrors.obd_standard && (
                    <p className="flex items-center gap-1 text-xs text-destructive">
                      <AlertCircle className="h-3 w-3" />
                      {dtcErrors.obd_standard.message}
                    </p>
                  )}
                </div>

                <div className="flex items-center justify-end gap-2">
                  <Button type="submit" size="sm" variant="hero" disabled={isSubmittingDtc || createDtc.isPending}>
                    {createDtc.isPending ? "Menyimpan..." : "Simpan DTC"}
                  </Button>
                </div>
              </form>

              <div className="space-y-2">
                <h3 className="text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground">Daftar DTC</h3>
                {isLoadingDtcs && <p className="text-xs text-muted-foreground">Memuat DTC...</p>}
                {!isLoadingDtcs && (!dtcs || dtcs.length === 0) && (
                  <p className="text-xs text-muted-foreground">Belum ada DTC yang dihubungkan ke problem ini.</p>
                )}

                {!isLoadingDtcs && dtcs && dtcs.length > 0 && (
                  <div className="overflow-hidden rounded-xl border border-border/60 bg-background/40">
                    <Table>
                      <TableHeader>
                        <TableRow className="bg-muted/40">
                          <TableHead className="w-[90px] text-xs uppercase tracking-[0.16em]">Kode</TableHead>
                          <TableHead className="w-[130px] text-xs uppercase tracking-[0.16em]">Tipe</TableHead>
                          <TableHead className="text-xs uppercase tracking-[0.16em]">Deskripsi</TableHead>
                          <TableHead className="w-[110px] text-xs uppercase tracking-[0.16em]">OBD</TableHead>
                          <TableHead className="w-[60px] text-right text-xs uppercase tracking-[0.16em]">Aksi</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {dtcs.map((d) => (
                          <TableRow key={d.dtc_id}>
                            <TableCell className="font-mono text-xs text-muted-foreground">{d.dtc_code}</TableCell>
                            <TableCell className="text-xs text-muted-foreground">{d.dtc_type}</TableCell>
                            <TableCell className="text-xs text-muted-foreground">{d.dtc_description}</TableCell>
                            <TableCell className="text-xs text-muted-foreground">{d.obd_standard}</TableCell>
                            <TableCell className="text-right">
                              <Button
                                variant="ghost"
                                size="icon"
                                className="h-8 w-8 text-muted-foreground hover:text-destructive"
                                onClick={() => deleteDtc.mutate(d.dtc_id)}
                              >
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                )}
              </div>
            </Surface>
          </TabsContent>

          {/* Sensors */}
          <TabsContent value="sensors">
            <Surface intent="neutral" padding="lg" className="space-y-4">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <h2 className="text-sm font-semibold uppercase tracking-[0.18em] text-muted-foreground">Sensors</h2>
                  <p className="text-xs text-muted-foreground">
                    Mapping sensor terkait problem ini: lokasi fisik, mode kegagalan, dan metode pengujian.
                  </p>
                </div>
                <Badge variant="outline" className="text-[11px] uppercase tracking-[0.18em]">
                  <Plus className="mr-1 h-3 w-3" />
                  Add
                </Badge>
              </div>

              <form onSubmit={handleSubmitSensor((values) => createSensor.mutateAsync(values))} className="space-y-3">
                <div className="grid gap-3 md:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label htmlFor="sensor_name">Nama Sensor</Label>
                    <Input id="sensor_name" placeholder="MAF, O2 Sensor, Coolant Temp" {...registerSensor("sensor_name")} />
                    {sensorErrors.sensor_name && (
                      <p className="flex items-center gap-1 text-xs text-destructive">
                        <AlertCircle className="h-3 w-3" />
                        {sensorErrors.sensor_name.message}
                      </p>
                    )}
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="sensor_location">Lokasi Sensor</Label>
                    <Input
                      id="sensor_location"
                      placeholder="Mis. intake manifold, exhaust sebelum catalytic converter"
                      {...registerSensor("sensor_location")}
                    />
                    {sensorErrors.sensor_location && (
                      <p className="flex items-center gap-1 text-xs text-destructive">
                        <AlertCircle className="h-3 w-3" />
                        {sensorErrors.sensor_location.message}
                      </p>
                    )}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="failure_mode">Mode Kegagalan</Label>
                  <Input
                    id="failure_mode"
                    placeholder="Open circuit / short circuit / out of range / drift"
                    {...registerSensor("failure_mode")}
                  />
                  {sensorErrors.failure_mode && (
                    <p className="flex items-center gap-1 text-xs text-destructive">
                      <AlertCircle className="h-3 w-3" />
                      {sensorErrors.failure_mode.message}
                    </p>
                  )}
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="testing_method">Metode Pengujian</Label>
                  <Textarea
                    id="testing_method"
                    rows={3}
                    placeholder="Mis. ukur tegangan referensi, bandingkan sinyal dengan spesifikasi pabrikan, lakukan test drive terkontrol"
                    {...registerSensor("testing_method")}
                  />
                  {sensorErrors.testing_method && (
                    <p className="flex items-center gap-1 text-xs text-destructive">
                      <AlertCircle className="h-3 w-3" />
                      {sensorErrors.testing_method.message}
                    </p>
                  )}
                </div>

                <div className="flex items-center justify-end gap-2">
                  <Button type="submit" size="sm" variant="hero" disabled={isSubmittingSensor || createSensor.isPending}>
                    {createSensor.isPending ? "Menyimpan..." : "Simpan Sensor"}
                  </Button>
                </div>
              </form>

              <div className="space-y-2">
                <h3 className="text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground">Daftar Sensors</h3>
                {isLoadingSensors && <p className="text-xs text-muted-foreground">Memuat sensors...</p>}
                {!isLoadingSensors && (!sensors || sensors.length === 0) && (
                  <p className="text-xs text-muted-foreground">Belum ada sensor yang dihubungkan ke problem ini.</p>
                )}

                {!isLoadingSensors && sensors && sensors.length > 0 && (
                  <div className="overflow-hidden rounded-xl border border-border/60 bg-background/40">
                    <Table>
                      <TableHeader>
                        <TableRow className="bg-muted/40">
                          <TableHead className="w-[160px] text-xs uppercase tracking-[0.16em]">Nama</TableHead>
                          <TableHead className="text-xs uppercase tracking-[0.16em]">Lokasi</TableHead>
                          <TableHead className="w-[180px] text-xs uppercase tracking-[0.16em]">Mode Kegagalan</TableHead>
                          <TableHead className="w-[60px] text-right text-xs uppercase tracking-[0.16em]">Aksi</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {sensors.map((s) => (
                          <TableRow key={s.sensor_id}>
                            <TableCell className="text-xs text-muted-foreground">{s.sensor_name}</TableCell>
                            <TableCell className="text-xs text-muted-foreground">{s.sensor_location}</TableCell>
                            <TableCell className="text-xs text-muted-foreground">{s.failure_mode}</TableCell>
                            <TableCell className="text-right">
                              <Button
                                variant="ghost"
                                size="icon"
                                className="h-8 w-8 text-muted-foreground hover:text-destructive"
                                onClick={() => deleteSensor.mutate(s.sensor_id)}
                              >
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                )}
              </div>
            </Surface>
          </TabsContent>

          {/* Actuators */}
          <TabsContent value="actuators">
            <Surface intent="neutral" padding="lg" className="space-y-4">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <h2 className="text-sm font-semibold uppercase tracking-[0.18em] text-muted-foreground">Actuators</h2>
                  <p className="text-xs text-muted-foreground">
                    Catat aktuator yang terlibat, gejala khas kerusakan, dan prosedur pengujiannya.
                  </p>
                </div>
                <Badge variant="outline" className="text-[11px] uppercase tracking-[0.18em]">
                  <Plus className="mr-1 h-3 w-3" />
                  Add
                </Badge>
              </div>

              <form onSubmit={handleSubmitActuator((values) => createActuator.mutateAsync(values))} className="space-y-3">
                <div className="grid gap-3 md:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label htmlFor="actuator_name">Nama Aktuator</Label>
                    <Input
                      id="actuator_name"
                      placeholder="Injector, Ignition Coil, EGR Valve, Throttle Body"
                      {...registerActuator("actuator_name")}
                    />
                    {actuatorErrors.actuator_name && (
                      <p className="flex items-center gap-1 text-xs text-destructive">
                        <AlertCircle className="h-3 w-3" />
                        {actuatorErrors.actuator_name.message}
                      </p>
                    )}
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="actuator_type">Tipe Aktuator</Label>
                    <Input
                      id="actuator_type"
                      placeholder="Electrical / Mechanical / Electro-mechanical / Hydraulic"
                      {...registerActuator("actuator_type")}
                    />
                    {actuatorErrors.actuator_type && (
                      <p className="flex items-center gap-1 text-xs text-destructive">
                        <AlertCircle className="h-3 w-3" />
                        {actuatorErrors.actuator_type.message}
                      </p>
                    )}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="failure_symptoms">Gejala Kerusakan Aktuator</Label>
                  <Textarea
                    id="failure_symptoms"
                    rows={3}
                    placeholder="Mis. mesin pincang saat beban, suara ketukan, respon throttle lambat"
                    {...registerActuator("failure_symptoms")}
                  />
                  {actuatorErrors.failure_symptoms && (
                    <p className="flex items-center gap-1 text-xs text-destructive">
                      <AlertCircle className="h-3 w-3" />
                      {actuatorErrors.failure_symptoms.message}
                    </p>
                  )}
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="testing_procedure">Prosedur Pengujian</Label>
                  <Textarea
                    id="testing_procedure"
                    rows={3}
                    placeholder="Langkah pengujian detail sesuai manual pabrikan"
                    {...registerActuator("testing_procedure")}
                  />
                  {actuatorErrors.testing_procedure && (
                    <p className="flex items-center gap-1 text-xs text-destructive">
                      <AlertCircle className="h-3 w-3" />
                      {actuatorErrors.testing_procedure.message}
                    </p>
                  )}
                </div>

                <div className="flex items-center justify-end gap-2">
                  <Button type="submit" size="sm" variant="hero" disabled={isSubmittingActuator || createActuator.isPending}>
                    {createActuator.isPending ? "Menyimpan..." : "Simpan Aktuator"}
                  </Button>
                </div>
              </form>

              <div className="space-y-2">
                <h3 className="text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground">Daftar Actuators</h3>
                {isLoadingActuators && <p className="text-xs text-muted-foreground">Memuat actuators...</p>}
                {!isLoadingActuators && (!actuators || actuators.length === 0) && (
                  <p className="text-xs text-muted-foreground">Belum ada aktuator yang dihubungkan ke problem ini.</p>
                )}

                {!isLoadingActuators && actuators && actuators.length > 0 && (
                  <div className="overflow-hidden rounded-xl border border-border/60 bg-background/40">
                    <Table>
                      <TableHeader>
                        <TableRow className="bg-muted/40">
                          <TableHead className="w-[160px] text-xs uppercase tracking-[0.16em]">Nama</TableHead>
                          <TableHead className="w-[150px] text-xs uppercase tracking-[0.16em]">Tipe</TableHead>
                          <TableHead className="text-xs uppercase tracking-[0.16em]">Gejala</TableHead>
                          <TableHead className="w-[60px] text-right text-xs uppercase tracking-[0.16em]">Aksi</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {actuators.map((a) => (
                          <TableRow key={a.actuator_id}>
                            <TableCell className="text-xs text-muted-foreground">{a.actuator_name}</TableCell>
                            <TableCell className="text-xs text-muted-foreground">{a.actuator_type}</TableCell>
                            <TableCell className="text-xs text-muted-foreground">{a.failure_symptoms}</TableCell>
                            <TableCell className="text-right">
                              <Button
                                variant="ghost"
                                size="icon"
                                className="h-8 w-8 text-muted-foreground hover:text-destructive"
                                onClick={() => deleteActuator.mutate(a.actuator_id)}
                              >
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                )}
              </div>
            </Surface>
          </TabsContent>

          {/* Solutions */}
          <TabsContent value="solutions">
            <Surface intent="neutral" padding="lg" className="space-y-4">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <h2 className="text-sm font-semibold uppercase tracking-[0.18em] text-muted-foreground">Solutions</h2>
                  <p className="text-xs text-muted-foreground">
                    Definisikan langkah perbaikan berurutan yang dapat dijalankan teknisi di bengkel.
                  </p>
                </div>
                <Badge variant="outline" className="text-[11px] uppercase tracking-[0.18em]">
                  <Plus className="mr-1 h-3 w-3" />
                  Add
                </Badge>
              </div>

              <form onSubmit={handleSubmitSolution((values) => createSolution.mutateAsync(values))} className="space-y-3">
                <div className="grid gap-3 md:grid-cols-3">
                  <div className="space-y-1.5">
                    <Label htmlFor="step_order">Urutan Langkah</Label>
                    <Input id="step_order" type="number" min={1} {...registerSolution("step_order")} />
                    {solutionErrors.step_order && (
                      <p className="flex items-center gap-1 text-xs text-destructive">
                        <AlertCircle className="h-3 w-3" />
                        {solutionErrors.step_order.message}
                      </p>
                    )}
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="estimated_time">Estimasi Waktu (menit)</Label>
                    <Input id="estimated_time" type="number" min={0} {...registerSolution("estimated_time")} />
                    {solutionErrors.estimated_time && (
                      <p className="flex items-center gap-1 text-xs text-destructive">
                        <AlertCircle className="h-3 w-3" />
                        {solutionErrors.estimated_time.message}
                      </p>
                    )}
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="difficulty_level">Tingkat Kesulitan</Label>
                    <Input id="difficulty_level" placeholder="Easy / Medium / Hard / Expert" {...registerSolution("difficulty_level")} />
                    {solutionErrors.difficulty_level && (
                      <p className="flex items-center gap-1 text-xs text-destructive">
                        <AlertCircle className="h-3 w-3" />
                        {solutionErrors.difficulty_level.message}
                      </p>
                    )}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="solution_step">Langkah Perbaikan</Label>
                  <Textarea
                    id="solution_step"
                    rows={3}
                    placeholder="Langkah teknis yang jelas dan dapat diikuti"
                    {...registerSolution("solution_step")}
                  />
                  {solutionErrors.solution_step && (
                    <p className="flex items-center gap-1 text-xs text-destructive">
                      <AlertCircle className="h-3 w-3" />
                      {solutionErrors.solution_step.message}
                    </p>
                  )}
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="special_notes">Catatan Khusus</Label>
                  <Textarea
                    id="special_notes"
                    rows={3}
                    placeholder="Mis. peringatan tambahan, alat khusus, perhatian warranty"
                    {...registerSolution("special_notes")}
                  />
                  {solutionErrors.special_notes && (
                    <p className="flex items-center gap-1 text-xs text-destructive">
                      <AlertCircle className="h-3 w-3" />
                      {solutionErrors.special_notes.message}
                    </p>
                  )}
                </div>

                <div className="flex items-center justify-end gap-2">
                  <Button type="submit" size="sm" variant="hero" disabled={isSubmittingSolution || createSolution.isPending}>
                    {createSolution.isPending ? "Menyimpan..." : "Simpan Langkah"}
                  </Button>
                </div>
              </form>

              <div className="space-y-2">
                <h3 className="text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground">Daftar Solutions</h3>
                {isLoadingSolutions && <p className="text-xs text-muted-foreground">Memuat solutions...</p>}
                {!isLoadingSolutions && (!solutions || solutions.length === 0) && (
                  <p className="text-xs text-muted-foreground">Belum ada langkah perbaikan untuk problem ini.</p>
                )}

                {!isLoadingSolutions && solutions && solutions.length > 0 && (
                  <div className="overflow-hidden rounded-xl border border-border/60 bg-background/40">
                    <Table>
                      <TableHeader>
                        <TableRow className="bg-muted/40">
                          <TableHead className="w-[90px] text-xs uppercase tracking-[0.16em]">Urutan</TableHead>
                          <TableHead className="w-[120px] text-xs uppercase tracking-[0.16em]">Estimasi</TableHead>
                          <TableHead className="w-[120px] text-xs uppercase tracking-[0.16em]">Kesulitan</TableHead>
                          <TableHead className="text-xs uppercase tracking-[0.16em]">Langkah</TableHead>
                          <TableHead className="w-[60px] text-right text-xs uppercase tracking-[0.16em]">Aksi</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {solutions.map((s) => (
                          <TableRow key={s.solution_id}>
                            <TableCell className="text-xs text-muted-foreground">{s.step_order}</TableCell>
                            <TableCell className="text-xs text-muted-foreground">
                              {s.estimated_time != null ? `${s.estimated_time} menit` : "-"}
                            </TableCell>
                            <TableCell className="text-xs text-muted-foreground">{s.difficulty_level}</TableCell>
                            <TableCell className="text-xs text-muted-foreground">{s.solution_step}</TableCell>
                            <TableCell className="text-right">
                              <Button
                                variant="ghost"
                                size="icon"
                                className="h-8 w-8 text-muted-foreground hover:text-destructive"
                                onClick={() => deleteSolution.mutate(s.solution_id)}
                              >
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                )}
              </div>
            </Surface>
          </TabsContent>

          {/* Safety */}
          <TabsContent value="safety">
            <Surface intent="neutral" padding="lg" className="space-y-4">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <h2 className="text-sm font-semibold uppercase tracking-[0.18em] text-muted-foreground">Safety Precautions</h2>
                  <p className="text-xs text-muted-foreground">
                    Dokumentasikan prosedur keselamatan kerja, jenis bahaya, dan APD yang wajib digunakan.
                  </p>
                </div>
                <Badge variant="outline" className="text-[11px] uppercase tracking-[0.18em]">
                  <Plus className="mr-1 h-3 w-3" />
                  Add
                </Badge>
              </div>

              <form onSubmit={handleSubmitSafety((values) => createSafety.mutateAsync(values))} className="space-y-3">
                <div className="grid gap-3 md:grid-cols-3">
                  <div className="space-y-1.5">
                    <Label htmlFor="precaution_type">Tipe Safety</Label>
                    <Input
                      id="precaution_type"
                      placeholder="Mechanic Safety / Vehicle Safety / Environmental"
                      {...registerSafety("precaution_type")}
                    />
                    {safetyErrors.precaution_type && (
                      <p className="flex items-center gap-1 text-xs text-destructive">
                        <AlertCircle className="h-3 w-3" />
                        {safetyErrors.precaution_type.message}
                      </p>
                    )}
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="warning_level">Warning Level</Label>
                    <Input id="warning_level" placeholder="Caution / Warning / Danger" {...registerSafety("warning_level")} />
                    {safetyErrors.warning_level && (
                      <p className="flex items-center gap-1 text-xs text-destructive">
                        <AlertCircle className="h-3 w-3" />
                        {safetyErrors.warning_level.message}
                      </p>
                    )}
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="hazard_type">Tipe Bahaya</Label>
                    <Input
                      id="hazard_type"
                      placeholder="Electrical / Chemical / Mechanical / High Temperature"
                      {...registerSafety("hazard_type")}
                    />
                    {safetyErrors.hazard_type && (
                      <p className="flex items-center gap-1 text-xs text-destructive">
                        <AlertCircle className="h-3 w-3" />
                        {safetyErrors.hazard_type.message}
                      </p>
                    )}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="safety_description">Deskripsi Keselamatan</Label>
                  <Textarea
                    id="safety_description"
                    rows={3}
                    placeholder="Prosedur keselamatan lengkap sebelum dan selama pekerjaan"
                    {...registerSafety("safety_description")}
                  />
                  {safetyErrors.safety_description && (
                    <p className="flex items-center gap-1 text-xs text-destructive">
                      <AlertCircle className="h-3 w-3" />
                      {safetyErrors.safety_description.message}
                    </p>
                  )}
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="ppe_required">APD yang Diperlukan</Label>
                  <Input
                    id="ppe_required"
                    placeholder="Safety glasses, gloves, ear protection, dsb."
                    {...registerSafety("ppe_required")}
                  />
                  {safetyErrors.ppe_required && (
                    <p className="flex items-center gap-1 text-xs text-destructive">
                      <AlertCircle className="h-3 w-3" />
                      {safetyErrors.ppe_required.message}
                    </p>
                  )}
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="emergency_procedure">Prosedur Darurat</Label>
                  <Textarea
                    id="emergency_procedure"
                    rows={3}
                    placeholder="Langkah yang harus diambil jika terjadi kecelakaan"
                    {...registerSafety("emergency_procedure")}
                  />
                  {safetyErrors.emergency_procedure && (
                    <p className="flex items-center gap-1 text-xs text-destructive">
                      <AlertCircle className="h-3 w-3" />
                      {safetyErrors.emergency_procedure.message}
                    </p>
                  )}
                </div>

                <div className="flex items-center justify-end gap-2">
                  <Button type="submit" size="sm" variant="hero" disabled={isSubmittingSafety || createSafety.isPending}>
                    {createSafety.isPending ? "Menyimpan..." : "Simpan Safety"}
                  </Button>
                </div>
              </form>

              <div className="space-y-2">
                <h3 className="text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground">Daftar Safety Precautions</h3>
                {isLoadingSafety && <p className="text-xs text-muted-foreground">Memuat safety precautions...</p>}
                {!isLoadingSafety && (!safety || safety.length === 0) && (
                  <p className="text-xs text-muted-foreground">Belum ada safety precaution untuk problem ini.</p>
                )}

                {!isLoadingSafety && safety && safety.length > 0 && (
                  <div className="overflow-hidden rounded-xl border border-border/60 bg-background/40">
                    <Table>
                      <TableHeader>
                        <TableRow className="bg-muted/40">
                          <TableHead className="w-[150px] text-xs uppercase tracking-[0.16em]">Tipe</TableHead>
                          <TableHead className="w-[110px] text-xs uppercase tracking-[0.16em]">Warning</TableHead>
                          <TableHead className="text-xs uppercase tracking-[0.16em]">Deskripsi</TableHead>
                          <TableHead className="w-[60px] text-right text-xs uppercase tracking-[0.16em]">Aksi</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {safety.map((s) => (
                          <TableRow key={s.safety_id}>
                            <TableCell className="text-xs text-muted-foreground">{s.precaution_type}</TableCell>
                            <TableCell className="text-xs text-muted-foreground">{s.warning_level}</TableCell>
                            <TableCell className="text-xs text-muted-foreground">{s.safety_description}</TableCell>
                            <TableCell className="text-right">
                              <Button
                                variant="ghost"
                                size="icon"
                                className="h-8 w-8 text-muted-foreground hover:text-destructive"
                                onClick={() => deleteSafety.mutate(s.safety_id)}
                              >
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                )}
              </div>
            </Surface>
          </TabsContent>

          {/* Technical Theory */}
          <TabsContent value="theory">
            <Surface intent="neutral" padding="lg" className="space-y-4">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <h2 className="text-sm font-semibold uppercase tracking-[0.18em] text-muted-foreground">Technical Theory</h2>
                  <p className="text-xs text-muted-foreground">
                    Dokumentasikan teori kerja sistem, mekanisme kegagalan, dan langkah pencegahan untuk keperluan training dan AI.
                  </p>
                </div>
                <Badge variant="outline" className="text-[11px] uppercase tracking-[0.18em]">
                  <Plus className="mr-1 h-3 w-3" />
                  Add
                </Badge>
              </div>

              <form onSubmit={handleSubmitTheory((values) => createTheory.mutateAsync(values))} className="space-y-3">
                <div className="space-y-1.5">
                  <Label htmlFor="theory_title">Judul Teori</Label>
                  <Input id="theory_title" placeholder="Mis. Prinsip kerja sistem injeksi bahan bakar" {...registerTheory("theory_title")} />
                  {theoryErrors.theory_title && (
                    <p className="flex items-center gap-1 text-xs text-destructive">
                      <AlertCircle className="h-3 w-3" />
                      {theoryErrors.theory_title.message}
                    </p>
                  )}
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="technical_explanation">Penjelasan Teknis</Label>
                  <Textarea
                    id="technical_explanation"
                    rows={4}
                    placeholder="Penjelasan rinci bagaimana sistem bekerja dan bagaimana kegagalan dapat muncul."
                    {...registerTheory("technical_explanation")}
                  />
                  {theoryErrors.technical_explanation && (
                    <p className="flex items-center gap-1 text-xs text-destructive">
                      <AlertCircle className="h-3 w-3" />
                      {theoryErrors.technical_explanation.message}
                    </p>
                  )}
                </div>

                <div className="grid gap-3 md:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label htmlFor="system_operation">Cara Kerja Sistem</Label>
                    <Textarea
                      id="system_operation"
                      rows={3}
                      placeholder="Ringkasan cara kerja normal sistem terkait."
                      {...registerTheory("system_operation")}
                    />
                    {theoryErrors.system_operation && (
                      <p className="flex items-center gap-1 text-xs text-destructive">
                        <AlertCircle className="h-3 w-3" />
                        {theoryErrors.system_operation.message}
                      </p>
                    )}
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="failure_mechanism">Mekanisme Kegagalan</Label>
                    <Textarea
                      id="failure_mechanism"
                      rows={3}
                      placeholder="Bagaimana komponen gagal dan berdampak pada sistem."
                      {...registerTheory("failure_mechanism")}
                    />
                    {theoryErrors.failure_mechanism && (
                      <p className="flex items-center gap-1 text-xs text-destructive">
                        <AlertCircle className="h-3 w-3" />
                        {theoryErrors.failure_mechanism.message}
                      </p>
                    )}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="preventive_measures">Langkah Pencegahan</Label>
                  <Textarea
                    id="preventive_measures"
                    rows={3}
                    placeholder="Maintenance berkala atau kontrol sistem yang dapat mencegah kegagalan."
                    {...registerTheory("preventive_measures")}
                  />
                  {theoryErrors.preventive_measures && (
                    <p className="flex items-center gap-1 text-xs text-destructive">
                      <AlertCircle className="h-3 w-3" />
                      {theoryErrors.preventive_measures.message}
                    </p>
                  )}
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="reference_links">Referensi (link)</Label>
                  <Textarea
                    id="reference_links"
                    rows={2}
                    placeholder="Daftar URL / referensi manual pabrikan / artikel yang relevan"
                    {...registerTheory("reference_links")}
                  />
                  {theoryErrors.reference_links && (
                    <p className="flex items-center gap-1 text-xs text-destructive">
                      <AlertCircle className="h-3 w-3" />
                      {theoryErrors.reference_links.message}
                    </p>
                  )}
                </div>

                <div className="flex items-center justify-end gap-2">
                  <Button type="submit" size="sm" variant="hero" disabled={isSubmittingTheory || createTheory.isPending}>
                    {createTheory.isPending ? "Menyimpan..." : "Simpan Teori"}
                  </Button>
                </div>
              </form>

              <div className="space-y-2">
                <h3 className="text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground">Daftar Technical Theory</h3>
                {isLoadingTheories && <p className="text-xs text-muted-foreground">Memuat technical theory...</p>}
                {!isLoadingTheories && (!theories || theories.length === 0) && (
                  <p className="text-xs text-muted-foreground">Belum ada technical theory untuk problem ini.</p>
                )}

                {!isLoadingTheories && theories && theories.length > 0 && (
                  <div className="overflow-hidden rounded-xl border border-border/60 bg-background/40">
                    <Table>
                      <TableHeader>
                        <TableRow className="bg-muted/40">
                          <TableHead className="w-[200px] text-xs uppercase tracking-[0.16em]">Judul</TableHead>
                          <TableHead className="text-xs uppercase tracking-[0.16em]">Penjelasan Teknis</TableHead>
                          <TableHead className="w-[60px] text-right text-xs uppercase tracking-[0.16em]">Aksi</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {theories.map((t) => (
                          <TableRow key={t.theory_id}>
                            <TableCell className="text-xs text-muted-foreground">{t.theory_title}</TableCell>
                            <TableCell className="text-xs text-muted-foreground line-clamp-3">
                              {t.technical_explanation}
                            </TableCell>
                            <TableCell className="text-right">
                              <Button
                                variant="ghost"
                                size="icon"
                                className="h-8 w-8 text-muted-foreground hover:text-destructive"
                                onClick={() => deleteTheory.mutate(t.theory_id)}
                              >
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                )}
              </div>
            </Surface>
          </TabsContent>

          {/* Vehicle Models */}
          <TabsContent value="vehicles">
            <Surface intent="neutral" padding="lg" className="space-y-4">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <h2 className="text-sm font-semibold uppercase tracking-[0.18em] text-muted-foreground">Vehicle Models</h2>
                  <p className="text-xs text-muted-foreground">
                    Tentukan model kendaraan dan varian mana yang umum mengalami problem ini untuk analisis statistik dan filter.
                  </p>
                </div>
                <Badge variant="outline" className="text-[11px] uppercase tracking-[0.18em]">
                  <Plus className="mr-1 h-3 w-3" />
                  Add
                </Badge>
              </div>

              <form onSubmit={handleSubmitVehicle((values) => createVehicleModel.mutateAsync(values))} className="space-y-3">
                <div className="grid gap-3 md:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label htmlFor="manufacturer">Pabrikan</Label>
                    <Input id="manufacturer" placeholder="Toyota, Honda, Mitsubishi" {...registerVehicle("manufacturer")} />
                    {vehicleErrors.manufacturer && (
                      <p className="flex items-center gap-1 text-xs text-destructive">
                        <AlertCircle className="h-3 w-3" />
                        {vehicleErrors.manufacturer.message}
                      </p>
                    )}
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="model_name">Model</Label>
                    <Input id="model_name" placeholder="Avanza, Civic, Xpander" {...registerVehicle("model_name")} />
                    {vehicleErrors.model_name && (
                      <p className="flex items-center gap-1 text-xs text-destructive">
                        <AlertCircle className="h-3 w-3" />
                        {vehicleErrors.model_name.message}
                      </p>
                    )}
                  </div>
                </div>

                <div className="grid gap-3 md:grid-cols-3">
                  <div className="space-y-1.5">
                    <Label htmlFor="year_range">Rentang Tahun</Label>
                    <Input id="year_range" placeholder="2015-2023" {...registerVehicle("year_range")} />
                    {vehicleErrors.year_range && (
                      <p className="flex items-center gap-1 text-xs text-destructive">
                        <AlertCircle className="h-3 w-3" />
                        {vehicleErrors.year_range.message}
                      </p>
                    )}
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="engine_type">Tipe Mesin</Label>
                    <Input id="engine_type" placeholder="Bensin / Diesel / Hybrid / Electric" {...registerVehicle("engine_type")} />
                    {vehicleErrors.engine_type && (
                      <p className="flex items-center gap-1 text-xs text-destructive">
                        <AlertCircle className="h-3 w-3" />
                        {vehicleErrors.engine_type.message}
                      </p>
                    )}
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="transmission_type">Transmisi</Label>
                    <Input id="transmission_type" placeholder="MT / AT / CVT / DCT" {...registerVehicle("transmission_type")} />
                    {vehicleErrors.transmission_type && (
                      <p className="flex items-center gap-1 text-xs text-destructive">
                        <AlertCircle className="h-3 w-3" />
                        {vehicleErrors.transmission_type.message}
                      </p>
                    )}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="market_region">Market Region</Label>
                  <Input id="market_region" placeholder="Indonesia / Global / JDM / USDM" {...registerVehicle("market_region")} />
                  {vehicleErrors.market_region && (
                    <p className="flex items-center gap-1 text-xs text-destructive">
                      <AlertCircle className="h-3 w-3" />
                      {vehicleErrors.market_region.message}
                    </p>
                  )}
                </div>

                <div className="flex items-center justify-end gap-2">
                  <Button type="submit" size="sm" variant="hero" disabled={isSubmittingVehicle || createVehicleModel.isPending}>
                    {createVehicleModel.isPending ? "Menyimpan..." : "Simpan Model"}
                  </Button>
                </div>
              </form>

              <div className="space-y-2">
                <h3 className="text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground">Daftar Vehicle Models</h3>
                {isLoadingVehicles && <p className="text-xs text-muted-foreground">Memuat vehicle models...</p>}
                {!isLoadingVehicles && (!vehicleModels || vehicleModels.length === 0) && (
                  <p className="text-xs text-muted-foreground">Belum ada model kendaraan untuk problem ini.</p>
                )}

                {!isLoadingVehicles && vehicleModels && vehicleModels.length > 0 && (
                  <div className="overflow-hidden rounded-xl border border-border/60 bg-background/40">
                    <Table>
                      <TableHeader>
                        <TableRow className="bg-muted/40">
                          <TableHead className="w-[140px] text-xs uppercase tracking-[0.16em]">Pabrikan</TableHead>
                          <TableHead className="w-[140px] text-xs uppercase tracking-[0.16em]">Model</TableHead>
                          <TableHead className="w-[90px] text-xs uppercase tracking-[0.16em]">Tahun</TableHead>
                          <TableHead className="w-[130px] text-xs uppercase tracking-[0.16em]">Mesin</TableHead>
                          <TableHead className="w-[110px] text-xs uppercase tracking-[0.16em]">Transmisi</TableHead>
                          <TableHead className="w-[100px] text-xs uppercase tracking-[0.16em]">Region</TableHead>
                          <TableHead className="w-[60px] text-right text-xs uppercase tracking-[0.16em]">Aksi</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {vehicleModels.map((m) => (
                          <TableRow key={m.model_id}>
                            <TableCell className="text-xs text-muted-foreground">{m.manufacturer}</TableCell>
                            <TableCell className="text-xs text-muted-foreground">{m.model_name}</TableCell>
                            <TableCell className="text-xs text-muted-foreground">{m.year_range}</TableCell>
                            <TableCell className="text-xs text-muted-foreground">{m.engine_type}</TableCell>
                            <TableCell className="text-xs text-muted-foreground">{m.transmission_type}</TableCell>
                            <TableCell className="text-xs text-muted-foreground">{m.market_region}</TableCell>
                            <TableCell className="text-right">
                              <Button
                                variant="ghost"
                                size="icon"
                                className="h-8 w-8 text-muted-foreground hover:text-destructive"
                                onClick={() => deleteVehicleModel.mutate(m.model_id)}
                              >
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                )}
              </div>
            </Surface>
          </TabsContent>
        </Tabs>
      </main>
    </div>
  );
};

export default AdminProblemDetail;
