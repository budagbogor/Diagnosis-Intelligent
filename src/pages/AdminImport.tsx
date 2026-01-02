import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Surface } from "@/components/Surface";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { AlertCircle, Database, Upload } from "lucide-react";
import { useQuery } from "@tanstack/react-query";

interface ProblemOption {
  problem_id: string;
  problem_code: string;
  problem_name: string;
}

const fetchProblemsForSelect = async (): Promise<ProblemOption[]> => {
  const { data, error } = await supabase
    .from("problems")
    .select("problem_id, problem_code, problem_name")
    .order("problem_code", { ascending: true });

  if (error) throw error;
  return data ?? [];
};

const parseLines = (raw: string) =>
  raw
    .split("\n")
    .map((l) => l.trim())
    .filter((l) => l.length > 0);

const AdminImport = () => {
  const { toast } = useToast();
  const [activeTab, setActiveTab] = useState("problems");
  const [problemsText, setProblemsText] = useState("");
  const [dtcText, setDtcText] = useState("");
  const [symptomsText, setSymptomsText] = useState("");
  const [solutionsText, setSolutionsText] = useState("");
  const [theoryText, setTheoryText] = useState("");
  const [safetyText, setSafetyText] = useState("");
  const [selectedProblemId, setSelectedProblemId] = useState<string>("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const { data: problemOptions, isLoading, isError, error } = useQuery({
    queryKey: ["problems-select"],
    queryFn: fetchProblemsForSelect,
  });

  const requireProblemSelected = () => {
    if (!selectedProblemId) {
      toast({
        title: "Pilih problem dahulu",
        description: "Pilih satu problem sebagai konteks sebelum melakukan import.",
        variant: "destructive",
      });
      return false;
    }
    return true;
  };

  const handleImportProblems = async () => {
    const lines = parseLines(problemsText);
    if (!lines.length) {
      toast({ title: "Tidak ada data", description: "Tempel minimal satu baris data untuk di-import." });
      return;
    }

    setIsSubmitting(true);
    try {
      const rows = lines.map((line) => {
        const [code, name, system, severity, description] = line.split(";").map((v) => v?.trim() ?? "");
        return {
          problem_code: code,
          problem_name: name,
          system_category: system,
          severity_level: severity,
          description: description || null,
        };
      });

      const { error } = await supabase.from("problems").insert(rows);
      if (error) throw error;

      toast({
        title: "Import problems berhasil",
        description: rows.length + " baris problems berhasil disimpan.",
      });
      setProblemsText("");
    } catch (e: any) {
      toast({
        title: "Gagal import problems",
        description: e?.message ?? "Terjadi kesalahan saat menyimpan data.",
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleImportDtc = async () => {
    if (!requireProblemSelected()) return;
    const lines = parseLines(dtcText);
    if (!lines.length) {
      toast({ title: "Tidak ada data", description: "Tempel minimal satu baris data DTC untuk di-import." });
      return;
    }

    setIsSubmitting(true);
    try {
      const rows = lines.map((line) => {
        const [code, description, type, standard] = line.split(";").map((v) => v?.trim() ?? "");
        return {
          dtc_code: code,
          dtc_description: description || null,
          dtc_type: type || null,
          obd_standard: standard || null,
          problem_id: selectedProblemId,
        };
      });

      const { error } = await supabase.from("dtc_codes").insert(rows);
      if (error) throw error;

      toast({
        title: "Import DTC berhasil",
        description: rows.length + " baris DTC berhasil disimpan.",
      });
      setDtcText("");
    } catch (e: any) {
      toast({
        title: "Gagal import DTC",
        description: e?.message ?? "Terjadi kesalahan saat menyimpan DTC.",
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleImportSymptoms = async () => {
    if (!requireProblemSelected()) return;
    const lines = parseLines(symptomsText);
    if (!lines.length) {
      toast({ title: "Tidak ada data", description: "Tempel minimal satu baris data gejala untuk di-import." });
      return;
    }

    setIsSubmitting(true);
    try {
      const rows = lines.map((line) => {
        const [description, type, frequency, condition] = line.split(";").map((v) => v?.trim() ?? "");
        return {
          symptom_description: description,
          symptom_type: type || null,
          frequency: frequency || null,
          occurrence_condition: condition || null,
          problem_id: selectedProblemId,
        };
      });

      const { error } = await supabase.from("symptoms").insert(rows);
      if (error) throw error;

      toast({
        title: "Import symptoms berhasil",
        description: rows.length + " baris gejala berhasil disimpan.",
      });
      setSymptomsText("");
    } catch (e: any) {
      toast({
        title: "Gagal import symptoms",
        description: e?.message ?? "Terjadi kesalahan saat menyimpan symptoms.",
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleImportSolutions = async () => {
    if (!requireProblemSelected()) return;
    const lines = parseLines(solutionsText);
    if (!lines.length) {
      toast({ title: "Tidak ada data", description: "Tempel minimal satu baris data solusi untuk di-import." });
      return;
    }

    setIsSubmitting(true);
    try {
      const rows = lines.map((line, index) => {
        const [step, estimatedTime, difficulty, notes] = line.split(";").map((v) => v?.trim() ?? "");
        return {
          solution_step: step,
          estimated_time: estimatedTime ? Number(estimatedTime) : null,
          difficulty_level: difficulty || null,
          special_notes: notes || null,
          step_order: index + 1,
          problem_id: selectedProblemId,
        };
      });

      const { error } = await supabase.from("solutions").insert(rows);
      if (error) throw error;

      toast({
        title: "Import solutions berhasil",
        description: rows.length + " langkah solusi berhasil disimpan.",
      });
      setSolutionsText("");
    } catch (e: any) {
      toast({
        title: "Gagal import solutions",
        description: e?.message ?? "Terjadi kesalahan saat menyimpan solutions.",
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleImportTheory = async () => {
    if (!requireProblemSelected()) return;
    const lines = parseLines(theoryText);
    if (!lines.length) {
      toast({ title: "Tidak ada data", description: "Tempel minimal satu baris data teori teknis untuk di-import." });
      return;
    }

    setIsSubmitting(true);
    try {
      const rows = lines.map((line) => {
        const [title, explanation, failure, preventive, systemOperation, refs] = line
          .split(";")
          .map((v) => v?.trim() ?? "");
        return {
          theory_title: title,
          technical_explanation: explanation || null,
          failure_mechanism: failure || null,
          preventive_measures: preventive || null,
          system_operation: systemOperation || null,
          reference_links: refs || null,
          problem_id: selectedProblemId,
        };
      });

      const { error } = await supabase.from("technical_theory").insert(rows);
      if (error) throw error;

      toast({
        title: "Import technical theory berhasil",
        description: rows.length + " baris teori teknis berhasil disimpan.",
      });
      setTheoryText("");
    } catch (e: any) {
      toast({
        title: "Gagal import technical theory",
        description: e?.message ?? "Terjadi kesalahan saat menyimpan technical theory.",
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleImportSafety = async () => {
    if (!requireProblemSelected()) return;
    const lines = parseLines(safetyText);
    if (!lines.length) {
      toast({ title: "Tidak ada data", description: "Tempel minimal satu baris data safety precautions untuk di-import." });
      return;
    }

    setIsSubmitting(true);
    try {
      const rows = lines.map((line) => {
        const [description, warningLevel, hazardType, ppe, emergency, precautionType] = line
          .split(";")
          .map((v) => v?.trim() ?? "");
        return {
          safety_description: description,
          warning_level: warningLevel || null,
          hazard_type: hazardType || null,
          ppe_required: ppe || null,
          emergency_procedure: emergency || null,
          precaution_type: precautionType || null,
          problem_id: selectedProblemId,
        };
      });

      const { error } = await supabase.from("safety_precautions").insert(rows);
      if (error) throw error;

      toast({
        title: "Import safety precautions berhasil",
        description: rows.length + " baris safety berhasil disimpan.",
      });
      setSafetyText("");
    } catch (e: any) {
      toast({
        title: "Gagal import safety precautions",
        description: e?.message ?? "Terjadi kesalahan saat menyimpan safety precautions.",
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[radial-gradient(circle_at_top,_hsl(var(--gradient-hero))_0,_hsl(var(--background))_55%)] pb-16">
      <main className="container space-y-8 pt-10 md:pt-12">
        <div className="flex items-start justify-between gap-4">
          <div className="space-y-2">
            <p className="text-xs font-semibold uppercase tracking-[0.24em] text-muted-foreground">Admin · Import / Seed</p>
            <h1 className="text-2xl font-semibold tracking-tight md:text-3xl">Seed Knowledge Base</h1>
            <p className="max-w-2xl text-sm text-muted-foreground">
              Tempel data dari spreadsheet (format baris dipisah titik koma) untuk mengisi tabel problems, DTC resmi, gejala,
              solusi, teori teknis, dan safety secara bertahap.
            </p>
          </div>
          <div className="hidden items-center gap-2 rounded-full border border-border/60 bg-background/80 px-3 py-1 text-xs text-muted-foreground md:inline-flex">
            <Database className="h-3.5 w-3.5 text-primary" />
            <span>Bulk seeding untuk master technician AI</span>
          </div>
        </div>

        <Surface intent="neutral" padding="lg" className="space-y-4">
          <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
            <div className="space-y-1">
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground">Konteks Problem</p>
              <p className="text-xs text-muted-foreground">
                Untuk DTC, gejala, solusi, teori, dan safety: pilih dulu satu problem yang akan diisi datanya.
              </p>
            </div>
            <div className="w-full max-w-sm space-y-1">
              <Label className="text-xs">Problem tujuan</Label>
              <Select onValueChange={(val) => setSelectedProblemId(val)} value={selectedProblemId}>
                <SelectTrigger>
                  <SelectValue placeholder={isLoading ? "Memuat problems..." : "Pilih problem (opsional untuk tab Problems)"} />
                </SelectTrigger>
                <SelectContent>
                  {isError && (
                    <div className="flex items-center gap-1 p-2 text-xs text-destructive">
                      <AlertCircle className="h-3 w-3" />
                      <span>{error instanceof Error ? error.message : "Gagal memuat daftar problems."}</span>
                    </div>
                  )}
                  {problemOptions?.map((p) => (
                    <SelectItem key={p.problem_id} value={p.problem_id}>
                      <span className="font-mono text-[11px] text-muted-foreground">{p.problem_code}</span>
                      {"  b7 "}
                      {p.problem_name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        </Surface>

        <Surface intent="primary" padding="lg" interactive className="space-y-4">
          <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
            <TabsList className="mb-4 grid w-full grid-cols-3 md:grid-cols-6">
              <TabsTrigger value="problems">Problems</TabsTrigger>
              <TabsTrigger value="dtc">DTC Codes</TabsTrigger>
              <TabsTrigger value="symptoms">Symptoms</TabsTrigger>
              <TabsTrigger value="solutions">Solutions</TabsTrigger>
              <TabsTrigger value="theory">Technical Theory</TabsTrigger>
              <TabsTrigger value="safety">Safety</TabsTrigger>
            </TabsList>

            <TabsContent value="problems" className="space-y-3">
              <p className="text-xs text-primary-foreground/80">
                Format: <code className="font-mono">problem_code; problem_name; system_category; severity_level; description</code>. Satu baris
                per problem.
              </p>
              <Textarea
                rows={8}
                value={problemsText}
                onChange={(e) => setProblemsText(e.target.value)}
                placeholder={"ENG-001; Misfire acak; Engine; High; Mesin pincang saat idle dan akselerasi"}
              />
              <div className="flex items-center justify-end gap-3">
                <Button size="sm" variant="hero" disabled={isSubmitting} onClick={handleImportProblems}>
                  <Upload className="mr-1.5 h-3.5 w-3.5" /> Import Problems
                </Button>
              </div>
            </TabsContent>

            <TabsContent value="dtc" className="space-y-3">
              <p className="text-xs text-primary-foreground/80">
                Format: <code className="font-mono">dtc_code; dtc_description; dtc_type; obd_standard</code>. Satu baris per DTC untuk
                problem yang dipilih.
              </p>
              <Textarea
                rows={8}
                value={dtcText}
                onChange={(e) => setDtcText(e.target.value)}
                placeholder={"P0301; Misfire silinder 1 terdeteksi; Powertrain; OBD-II"}
              />
              <div className="flex items-center justify-end gap-3">
                <Button size="sm" variant="hero" disabled={isSubmitting} onClick={handleImportDtc}>
                  <Upload className="mr-1.5 h-3.5 w-3.5" /> Import DTC
                </Button>
              </div>
            </TabsContent>

            <TabsContent value="symptoms" className="space-y-3">
              <p className="text-xs text-primary-foreground/80">
                Format: <code className="font-mono">symptom_description; symptom_type; frequency; occurrence_condition</code>. Satu baris
                per gejala untuk problem yang dipilih.
              </p>
              <Textarea
                rows={8}
                value={symptomsText}
                onChange={(e) => setSymptomsText(e.target.value)}
                placeholder={"Mesin pincang saat idle; Performance; Sering; Saat mesin panas"}
              />
              <div className="flex items-center justify-end gap-3">
                <Button size="sm" variant="hero" disabled={isSubmitting} onClick={handleImportSymptoms}>
                  <Upload className="mr-1.5 h-3.5 w-3.5" /> Import Symptoms
                </Button>
              </div>
            </TabsContent>

            <TabsContent value="solutions" className="space-y-3">
              <p className="text-xs text-primary-foreground/80">
                Format: <code className="font-mono">solution_step; estimated_time_menit; difficulty_level; special_notes</code>. Urutan langkah
                mengikuti urutan baris.
              </p>
              <Textarea
                rows={8}
                value={solutionsText}
                onChange={(e) => setSolutionsText(e.target.value)}
                placeholder={"Periksa busi silinder 1; 10; Medium; Ganti jika elektrode aus"}
              />
              <div className="flex items-center justify-end gap-3">
                <Button size="sm" variant="hero" disabled={isSubmitting} onClick={handleImportSolutions}>
                  <Upload className="mr-1.5 h-3.5 w-3.5" /> Import Solutions
                </Button>
              </div>
            </TabsContent>

            <TabsContent value="theory" className="space-y-3">
              <p className="text-xs text-primary-foreground/80">
                Format: <code className="font-mono">theory_title; technical_explanation; failure_mechanism; preventive_measures; system_operation; reference_links</code>.
              </p>
              <Textarea
                rows={8}
                value={theoryText}
                onChange={(e) => setTheoryText(e.target.value)}
                placeholder={"Prinsip pembakaran bensin; Penjelasan singkat...; Contoh failure; Preventif; Cara kerja umum; https://..."}
              />
              <div className="flex items-center justify-end gap-3">
                <Button size="sm" variant="hero" disabled={isSubmitting} onClick={handleImportTheory}>
                  <Upload className="mr-1.5 h-3.5 w-3.5" /> Import Technical Theory
                </Button>
              </div>
            </TabsContent>

            <TabsContent value="safety" className="space-y-3">
              <p className="text-xs text-primary-foreground/80">
                Format: <code className="font-mono">safety_description; warning_level; hazard_type; ppe_required; emergency_procedure; precaution_type</code>.
              </p>
              <Textarea
                rows={8}
                value={safetyText}
                onChange={(e) => setSafetyText(e.target.value)}
                placeholder={"Matikan mesin sebelum melepas koil; High; Electrical; Sarung tangan isolasi; Cabut aki jika perlu; Umum"}
              />
              <div className="flex items-center justify-end gap-3">
                <Button size="sm" variant="hero" disabled={isSubmitting} onClick={handleImportSafety}>
                  <Upload className="mr-1.5 h-3.5 w-3.5" /> Import Safety
                </Button>
              </div>
            </TabsContent>
          </Tabs>
        </Surface>
      </main>
    </div>
  );
};

export default AdminImport;
