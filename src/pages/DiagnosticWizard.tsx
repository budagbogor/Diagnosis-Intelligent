import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Surface } from "@/components/Surface";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useToast } from "@/hooks/use-toast";
import { CheckCircle2, ChevronLeft, ChevronRight, Cpu, Loader2, Search } from "lucide-react";
import { Link } from "react-router-dom";

interface SymptomRow {
  symptom_id: string;
  symptom_description: string;
  symptom_type: string | null;
}

interface DtcRow {
  dtc_id: string;
  dtc_code: string;
  dtc_description: string | null;
}

interface ProblemCandidate {
  problem_id: string;
  problem_code: string;
  problem_name: string;
  system_category: string;
  severity_level: string;
}

const fetchSymptoms = async (): Promise<SymptomRow[]> => {
  const { data, error } = await supabase
    .from("symptoms")
    .select("symptom_id, symptom_description, symptom_type")
    .order("symptom_description", { ascending: true })
    .limit(100);

  if (error) throw error;
  return data ?? [];
};

const fetchDtcs = async (): Promise<DtcRow[]> => {
  const { data, error } = await supabase
    .from("dtc_codes")
    .select("dtc_id, dtc_code, dtc_description")
    .order("dtc_code", { ascending: true })
    .limit(100);

  if (error) throw error;
  return data ?? [];
};

const DiagnosticWizard = () => {
  const { toast } = useToast();
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [vehicleInfo, setVehicleInfo] = useState("");
  const [freeSymptoms, setFreeSymptoms] = useState("");
  const [freeDtcs, setFreeDtcs] = useState("");
  const [selectedSymptomIds, setSelectedSymptomIds] = useState<string[]>([]);
  const [selectedDtcCodes, setSelectedDtcCodes] = useState<string[]>([]);
  const [aiAnswer, setAiAnswer] = useState("");
  const [candidates, setCandidates] = useState<ProblemCandidate[]>([]);
  const [isAnalyzing, setIsAnalyzing] = useState(false);

  const {
    data: symptoms,
    isLoading: loadingSymptoms,
    isError: errorSymptoms,
  } = useQuery({ queryKey: ["wizard-symptoms"], queryFn: fetchSymptoms });

  const { data: dtcs, isLoading: loadingDtcs, isError: errorDtcs } = useQuery({
    queryKey: ["wizard-dtcs"],
    queryFn: fetchDtcs,
  });

  const toggleSymptom = (id: string) => {
    setSelectedSymptomIds((prev) => (prev.includes(id) ? prev.filter((s) => s !== id) : [...prev, id]));
  };

  const toggleDtc = (code: string) => {
    setSelectedDtcCodes((prev) => (prev.includes(code) ? prev.filter((c) => c !== code) : [...prev, code]));
  };

  const goNextFromStep1 = () => {
    if (!freeSymptoms.trim() && selectedSymptomIds.length === 0) {
      toast({
        title: "Gejala belum diisi",
        description: "Isi minimal satu gejala (bebas atau pilih dari daftar) sebelum lanjut.",
      });
      return;
    }
    setStep(2);
  };

  const goNextFromStep2 = () => {
    if (!freeDtcs.trim() && selectedDtcCodes.length === 0) {
      toast({
        title: "DTC belum diisi",
        description: "Anda tetap bisa lanjut tanpa DTC, tetapi hasil mungkin kurang spesifik.",
      });
    }
    setStep(3);
  };

  const handleAnalyze = async () => {
    if (isAnalyzing) return;

    if (!freeSymptoms.trim() && selectedSymptomIds.length === 0 && !freeDtcs.trim() && selectedDtcCodes.length === 0) {
      toast({
        title: "Data belum lengkap",
        description: "Isi minimal gejala atau kode DTC sebelum menjalankan analisa.",
      });
      return;
    }

    setIsAnalyzing(true);
    setAiAnswer("");
    setCandidates([]);

    try {
      const selectedSymptomTexts = (symptoms ?? [])
        .filter((s) => selectedSymptomIds.includes(s.symptom_id))
        .map((s) => s.symptom_description);

      const combinedSymptoms = [freeSymptoms.trim(), ...selectedSymptomTexts]
        .filter((t) => t.length > 0)
        .join("; ");

      const dtcFromFree = freeDtcs
        .split(/[ ,;\n]+/)
        .map((t) => t.trim().toUpperCase())
        .filter((t) => t.length > 0);

      const allDtcCodes = Array.from(new Set([...selectedDtcCodes, ...dtcFromFree]));

      const [aiResult, problemsResult] = await Promise.all([
        supabase.functions.invoke("diagnostic-assistant", {
          body: {
            vehicleInfo: vehicleInfo.trim(),
            dtcCodes: allDtcCodes.join(", "),
            symptoms: combinedSymptoms,
            language: "id",
          },
        }),
        allDtcCodes.length
          ? supabase
              .from("dtc_codes")
              .select(
                "dtc_code, problem_id, problems:problems ( problem_id, problem_code, problem_name, system_category, severity_level )",
              )
              .in("dtc_code", allDtcCodes)
          : Promise.resolve({ data: null, error: null }),
      ]);

      if (aiResult.error) {
        console.error("diagnostic-assistant invoke error", aiResult.error);
        toast({
          title: "Gagal memanggil AI Diagnostic Assistant",
          description: aiResult.error.message ?? "Silakan coba lagi nanti.",
          variant: "destructive",
        });
      } else if (aiResult.data?.error) {
        toast({
          title: "AI Diagnostic Assistant bermasalah",
          description: aiResult.data.error,
          variant: "destructive",
        });
      } else {
        setAiAnswer(typeof aiResult.data?.answer === "string" ? aiResult.data.answer : "");
      }

      const problemsData = (problemsResult as any).data as
        | { dtc_code: string; problem_id: string | null; problems: ProblemCandidate | null }[]
        | null
        | undefined;

      if (problemsData && problemsData.length > 0) {
        const map = new Map<string, ProblemCandidate>();
        for (const row of problemsData) {
          if (row.problems && row.problems.problem_id) {
            map.set(row.problems.problem_id, row.problems);
          }
        }
        setCandidates(Array.from(map.values()));
      }
    } catch (err) {
      console.error("wizard analyze error", err);
      toast({
        title: "Terjadi kesalahan",
        description: "Tidak dapat menjalankan analisa. Coba lagi beberapa saat lagi.",
        variant: "destructive",
      });
    } finally {
      setIsAnalyzing(false);
    }
  };

  return (
    <div className="min-h-screen bg-[radial-gradient(circle_at_top,_hsl(var(--gradient-hero))_0,_hsl(var(--background))_55%)] pb-16">
      <main className="container space-y-8 pt-10 md:pt-12">
        <div className="flex items-start justify-between gap-4">
          <div className="space-y-2">
            <p className="text-xs font-semibold uppercase tracking-[0.24em] text-muted-foreground">Diagnostic Wizard</p>
            <h1 className="text-2xl font-semibold tracking-tight md:text-3xl">Gejala → DTC → Rekomendasi</h1>
            <p className="max-w-2xl text-sm text-muted-foreground">
              Wizard tiga langkah yang memandu teknisi dari gejala &amp; DTC menuju kandidat masalah dan rekomendasi langkah kerja
              dari master technician AI.
            </p>
          </div>
          <div className="hidden items-center gap-2 rounded-full border border-border/60 bg-background/80 px-3 py-1 text-xs text-muted-foreground md:inline-flex">
            <Cpu className="h-3.5 w-3.5 text-primary" />
            <span>AI + Knowledge Base Bengkel</span>
          </div>
        </div>

        <Surface intent="neutral" padding="lg" className="space-y-4">
          <div className="flex flex-wrap items-center gap-3 text-xs">
            <div className="flex items-center gap-2">
              <Badge variant={step === 1 ? "default" : "outline"}>1. Gejala</Badge>
              <span className="hidden text-muted-foreground sm:inline">Kumpulkan keluhan &amp; kondisi munculnya masalah.</span>
            </div>
            <div className="flex items-center gap-2">
              <Badge variant={step === 2 ? "default" : "outline"}>2. DTC</Badge>
              <span className="hidden text-muted-foreground sm:inline">Masukkan kode DTC dari scanner.</span>
            </div>
            <div className="flex items-center gap-2">
              <Badge variant={step === 3 ? "default" : "outline"}>3. Analisa</Badge>
              <span className="hidden text-muted-foreground sm:inline">Lihat kandidat masalah &amp; rekomendasi AI.</span>
            </div>
          </div>
        </Surface>

        {step === 1 && (
          <Surface intent="primary" padding="lg" interactive className="space-y-4">
            <div className="space-y-2">
              <h2 className="text-sm font-semibold uppercase tracking-[0.18em] text-primary-foreground/80">Langkah 1 · Gejala</h2>
              <p className="text-xs text-primary-foreground/80">
                Tulis gejala utama dengan bahasa teknisi/pelanggan, lalu (opsional) pilih gejala yang mirip dari database untuk
                membantu AI memetakan ke kasus yang sudah terdokumentasi.
              </p>
            </div>

            <div className="grid gap-4 md:grid-cols-[3fr,2fr]">
              <div className="space-y-2">
                <label className="block text-[11px] font-medium uppercase tracking-[0.18em] text-primary-foreground/80">
                  Gejala / Keluhan Bebas
                </label>
                <Textarea
                  rows={5}
                  value={freeSymptoms}
                  onChange={(e) => setFreeSymptoms(e.target.value)}
                  placeholder="Contoh: Mesin pincang saat idle, getaran saat akselerasi, konsumsi BBM meningkat, check engine menyala."
                />
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between text-[11px] font-medium uppercase tracking-[0.18em] text-primary-foreground/80">
                  <span>Gejala dari Database (opsional)</span>
                  <span className="text-[10px] text-primary-foreground/70">Maks 100 gejala pertama</span>
                </div>
                {loadingSymptoms && <p className="text-xs text-primary-foreground/80">Memuat daftar gejala...</p>}
                {errorSymptoms && (
                  <p className="flex items-center gap-1 text-xs text-destructive">
                    <Search className="h-3 w-3" /> Gagal memuat gejala.
                  </p>
                )}
                {!loadingSymptoms && !errorSymptoms && symptoms && symptoms.length > 0 && (
                  <div className="max-h-56 space-y-1 overflow-y-auto rounded-md border border-primary/30 bg-background/40 p-2 text-xs">
                    {symptoms.map((s) => {
                      const selected = selectedSymptomIds.includes(s.symptom_id);
                      return (
                        <button
                          key={s.symptom_id}
                          type="button"
                          onClick={() => toggleSymptom(s.symptom_id)}
                          className={`flex w-full items-start gap-2 rounded-md px-2 py-1 text-left transition-colors hover:bg-primary/10 ${selected ? "bg-primary/15" : ""}`}
                        >
                          <CheckCircle2
                            className={`mt-0.5 h-3.5 w-3.5 flex-shrink-0 ${selected ? "text-primary" : "text-muted-foreground/50"}`}
                          />
                          <div>
                            <p className="text-[11px] font-medium text-primary-foreground">{s.symptom_description}</p>
                            {s.symptom_type && (
                              <p className="text-[10px] uppercase tracking-[0.18em] text-primary-foreground/70">{s.symptom_type}</p>
                            )}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>

            <div className="flex items-center justify-between pt-2 text-xs text-primary-foreground/80">
              <div className="space-y-1">
                <label className="block text-[11px] font-medium uppercase tracking-[0.18em]">Informasi Kendaraan (opsional)</label>
                <Input
                  value={vehicleInfo}
                  onChange={(e) => setVehicleInfo(e.target.value)}
                  placeholder="Contoh: Toyota Avanza 2017 1.3L matic, odometer 120.000 km"
                />
              </div>
              <Button variant="hero" size="sm" className="ml-4" onClick={goNextFromStep1}>
                Lanjut ke DTC
                <ChevronRight className="ml-1.5 h-3.5 w-3.5" />
              </Button>
            </div>
          </Surface>
        )}

        {step === 2 && (
          <Surface intent="primary" padding="lg" interactive className="space-y-4">
            <div className="space-y-2">
              <h2 className="text-sm font-semibold uppercase tracking-[0.18em] text-primary-foreground/80">Langkah 2 · DTC</h2>
              <p className="text-xs text-primary-foreground/80">
                Masukkan kode DTC dari scanner secara bebas, lalu (opsional) tandai DTC yang sesuai dari database agar wizard dapat
                memetakan ke problems yang relevan.
              </p>
            </div>

            <div className="grid gap-4 md:grid-cols-[3fr,2fr]">
              <div className="space-y-2">
                <label className="block text-[11px] font-medium uppercase tracking-[0.18em] text-primary-foreground/80">
                  Kode DTC dari Scanner
                </label>
                <Textarea
                  rows={4}
                  value={freeDtcs}
                  onChange={(e) => setFreeDtcs(e.target.value)}
                  placeholder="Contoh: P0301, P0171 (pisahkan dengan koma, spasi, atau baris baru)"
                />
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between text-[11px] font-medium uppercase tracking-[0.18em] text-primary-foreground/80">
                  <span>DTC dari Database (opsional)</span>
                  <span className="text-[10px] text-primary-foreground/70">Maks 100 kode pertama</span>
                </div>
                {loadingDtcs && <p className="text-xs text-primary-foreground/80">Memuat daftar DTC...</p>}
                {errorDtcs && (
                  <p className="flex items-center gap-1 text-xs text-destructive">
                    <Search className="h-3 w-3" /> Gagal memuat DTC.
                  </p>
                )}
                {!loadingDtcs && !errorDtcs && dtcs && dtcs.length > 0 && (
                  <div className="max-h-56 space-y-1 overflow-y-auto rounded-md border border-primary/30 bg-background/40 p-2 text-xs">
                    {dtcs.map((d) => {
                      const selected = selectedDtcCodes.includes(d.dtc_code);
                      return (
                        <button
                          key={d.dtc_id}
                          type="button"
                          onClick={() => toggleDtc(d.dtc_code)}
                          className={`flex w-full items-start gap-2 rounded-md px-2 py-1 text-left transition-colors hover:bg-primary/10 ${selected ? "bg-primary/15" : ""}`}
                        >
                          <CheckCircle2
                            className={`mt-0.5 h-3.5 w-3.5 flex-shrink-0 ${selected ? "text-primary" : "text-muted-foreground/50"}`}
                          />
                          <div>
                            <p className="font-mono text-[11px] text-primary-foreground">{d.dtc_code}</p>
                            {d.dtc_description && (
                              <p className="text-[10px] text-primary-foreground/80">{d.dtc_description}</p>
                            )}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>

            <div className="flex items-center justify-between pt-2">
              <Button variant="outline" size="sm" onClick={() => setStep(1)}>
                <ChevronLeft className="mr-1.5 h-3.5 w-3.5" />
                Kembali ke Gejala
              </Button>
              <Button variant="hero" size="sm" onClick={goNextFromStep2}>
                Lanjut ke Analisa
                <ChevronRight className="ml-1.5 h-3.5 w-3.5" />
              </Button>
            </div>
          </Surface>
        )}

        {step === 3 && (
          <Surface intent="primary" padding="lg" interactive className="space-y-4">
            <div className="space-y-2">
              <h2 className="text-sm font-semibold uppercase tracking-[0.18em] text-primary-foreground/80">Langkah 3 · Hasil Analisa</h2>
              <p className="text-xs text-primary-foreground/80">
                Sistem akan menggabungkan data gejala, DTC, dan knowledge base internal untuk menampilkan kandidat masalah serta
                rekomendasi langkah kerja.
              </p>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="text-xs text-primary-foreground/80">
                <p>
                  <span className="font-semibold">Ringkasan input:</span>{" "}
                  {vehicleInfo && <span>Kendaraan: {vehicleInfo}. </span>}
                  {selectedSymptomIds.length > 0 && <span>{selectedSymptomIds.length} gejala dipilih dari database. </span>}
                  {selectedDtcCodes.length > 0 && <span>{selectedDtcCodes.length} DTC dipilih dari database. </span>}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <Button variant="outline" size="sm" onClick={() => setStep(2)}>
                  <ChevronLeft className="mr-1.5 h-3.5 w-3.5" />
                  Ubah Input
                </Button>
                <Button variant="hero" size="sm" onClick={handleAnalyze} disabled={isAnalyzing}>
                  {isAnalyzing ? (
                    <>
                      <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" /> Menganalisa...
                    </>
                  ) : (
                    "Jalankan Analisa AI"
                  )}
                </Button>
              </div>
            </div>

            {candidates.length > 0 && (
              <div className="space-y-2 rounded-md border border-primary/40 bg-background/50 p-3">
                <div className="flex items-center justify-between text-xs">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-primary-foreground/80">
                    Kandidat Problems dari Database
                  </p>
                  <p className="text-[11px] text-primary-foreground/70">Berbasis mapping DTC ke problems</p>
                </div>
                <div className="overflow-hidden rounded-md border border-primary/30 bg-background/60">
                  <Table>
                    <TableHeader>
                      <TableRow className="bg-primary/10">
                        <TableHead className="w-[110px] text-[11px] uppercase tracking-[0.16em]">Kode</TableHead>
                        <TableHead className="text-[11px] uppercase tracking-[0.16em]">Nama Masalah</TableHead>
                        <TableHead className="w-[120px] text-[11px] uppercase tracking-[0.16em]">Sistem</TableHead>
                        <TableHead className="w-[110px] text-[11px] uppercase tracking-[0.16em]">Severity</TableHead>
                        <TableHead className="w-[90px] text-right text-[11px] uppercase tracking-[0.16em]">Detail</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {candidates.map((p) => (
                        <TableRow key={p.problem_id}>
                          <TableCell className="font-mono text-xs text-muted-foreground">{p.problem_code}</TableCell>
                          <TableCell className="text-xs text-primary-foreground">{p.problem_name}</TableCell>
                          <TableCell className="text-xs text-muted-foreground">{p.system_category}</TableCell>
                          <TableCell>
                            <Badge
                              variant="outline"
                              className="border-border/60 text-[10px] font-medium uppercase tracking-[0.16em]"
                            >
                              {p.severity_level}
                            </Badge>
                          </TableCell>
                          <TableCell className="text-right text-xs">
                            <Button asChild variant="outline" size="sm" className="h-7 px-2 text-[11px]">
                              <Link to={`/admin/problems/${p.problem_id}`}>Lihat Detail</Link>
                            </Button>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              </div>
            )}

            {aiAnswer && (
              <div className="space-y-2 rounded-md border border-primary/40 bg-background/60 p-3 text-xs sm:text-sm">
                <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-primary-foreground/80">
                  Rekomendasi Master Technician AI
                </p>
                <div className="whitespace-pre-wrap leading-relaxed text-primary-foreground/90">{aiAnswer}</div>
              </div>
            )}

            {!aiAnswer && !isAnalyzing && (
              <p className="text-xs text-primary-foreground/70">
                Klik "Jalankan Analisa AI" untuk mendapatkan ringkasan diagnosa, penjelasan teknis, langkah pemeriksaan, dan
                perhatian keselamatan.
              </p>
            )}
          </Surface>
        )}
      </main>
    </div>
  );
};

export default DiagnosticWizard;
