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
import { useToast } from "@/hooks/use-toast";
import { AlertCircle, ArrowLeft, Plus, Trash2 } from "lucide-react";

const symptomSchema = z.object({
  symptom_description: z.string().trim().min(1, "Deskripsi gejala wajib diisi").max(1000, "Maksimal 1000 karakter"),
  symptom_type: z
    .string()
    .trim()
    .max(100, "Maksimal 100 karakter")
    .optional()
    .or(z.literal("") as unknown as z.ZodType<string | undefined>),
  occurrence_condition: z
    .string()
    .trim()
    .max(200, "Maksimal 200 karakter")
    .optional()
    .or(z.literal("") as unknown as z.ZodType<string | undefined>),
  frequency: z
    .string()
    .trim()
    .max(100, "Maksimal 100 karakter")
    .optional()
    .or(z.literal("") as unknown as z.ZodType<string | undefined>),
});

const dtcSchema = z.object({
  dtc_code: z
    .string()
    .trim()
    .min(1, "Kode DTC wajib diisi")
    .max(20, "Maksimal 20 karakter")
    .regex(/^[A-Z][0-9A-F]{3,4}$/i, "Format umum DTC mis. P0300, P0171, C0035"),
  dtc_type: z
    .string()
    .trim()
    .max(100, "Maksimal 100 karakter")
    .optional()
    .or(z.literal("") as unknown as z.ZodType<string | undefined>),
  dtc_description: z
    .string()
    .trim()
    .max(1000, "Maksimal 1000 karakter")
    .optional()
    .or(z.literal("") as unknown as z.ZodType<string | undefined>),
  obd_standard: z
    .string()
    .trim()
    .max(50, "Maksimal 50 karakter")
    .optional()
    .or(z.literal("") as unknown as z.ZodType<string | undefined>),
});

type SymptomFormValues = z.infer<typeof symptomSchema>;
type DtcFormValues = z.infer<typeof dtcSchema>;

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

const AdminProblemDetail = () => {
  const { id } = useParams<{ id: string }>();
  const problemId = id ?? "";
  const { toast } = useToast();
  const queryClient = useQueryClient();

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
                  <span className="font-mono text-[11px] tracking-[0.18em] text-primary">
                    {problem.problem_code}
                  </span>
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

        <div className="grid gap-6 md:grid-cols-2">
          {/* Symptoms */}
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
                  <Input id="symptom_type" placeholder="Visual / Audio / Performance" {...registerSymptom("symptom_type")} />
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
                  <Input id="frequency" placeholder="Always / Intermittent / Occasional" {...registerSymptom("frequency")} />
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

          {/* DTC Codes */}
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
                  <Input id="dtc_type" placeholder="Powertrain / Chassis / Body / Network" {...registerDtc("dtc_type")} />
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
        </div>
      </main>
    </div>
  );
};

export default AdminProblemDetail;
