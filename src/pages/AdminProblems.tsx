import { useEffect } from "react";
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
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useToast } from "@/hooks/use-toast";
import { AlertCircle, Plus, Trash2, ArrowRight, Upload } from "lucide-react";
import { Link } from "react-router-dom";

const severityOptions = ["Low", "Medium", "High", "Critical"] as const;

const systemCategories = [
  "Engine",
  "Transmission",
  "Brake",
  "Suspension",
  "Electrical",
  "Cooling",
  "Fuel",
  "Exhaust",
  "HVAC",
  "Body",
] as const;

const problemSchema = z.object({
  problem_code: z
    .string()
    .trim()
    .min(1, "Kode wajib diisi")
    .max(50, "Maksimal 50 karakter")
    .regex(/^[A-Z0-9\-_.]+$/, "Gunakan huruf kapital, angka, dan tanda -_."),
  problem_name: z.string().trim().min(1, "Nama masalah wajib diisi").max(200, "Maksimal 200 karakter"),
  system_category: z.enum(systemCategories, { message: "Pilih kategori sistem" }),
  severity_level: z.enum(severityOptions, { message: "Pilih tingkat keparahan" }),
  description: z.string().trim().max(4000, "Maksimal 4000 karakter").optional(),
});

type ProblemFormValues = z.infer<typeof problemSchema>;

type ProblemRow = {
  problem_id: string;
  problem_code: string;
  problem_name: string;
  system_category: string;
  severity_level: string;
  created_at: string | null;
};

const fetchProblems = async (): Promise<ProblemRow[]> => {
  const { data, error } = await supabase
    .from("problems")
    .select("problem_id, problem_code, problem_name, system_category, severity_level, created_at")
    .order("created_at", { ascending: false });

  if (error) throw error;
  return data ?? [];
};

const AdminProblems = () => {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<ProblemFormValues>({
    resolver: zodResolver(problemSchema),
    defaultValues: {
      severity_level: "Medium",
    },
  });

  const { data: problems, isLoading, isError, error } = useQuery({
    queryKey: ["problems"],
    queryFn: fetchProblems,
  });

  const createMutation = useMutation({
    mutationFn: async (values: ProblemFormValues) => {
      const payload = {
        problem_code: values.problem_code.trim(),
        problem_name: values.problem_name.trim(),
        system_category: values.system_category,
        severity_level: values.severity_level,
        description: values.description?.trim() || null,
      };

      const { error } = await supabase.from("problems").insert(payload);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["problems"] });
      toast({ title: "Problem ditambahkan", description: "Entry baru berhasil disimpan." });
      reset({ problem_code: "", problem_name: "", system_category: undefined as any, severity_level: "Medium", description: "" });
    },
    onError: (err: any) => {
      toast({
        title: "Gagal menyimpan",
        description: err?.message ?? "Terjadi kesalahan saat menyimpan masalah.",
        variant: "destructive",
      });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (problem_id: string) => {
      const { error } = await supabase.from("problems").delete().eq("problem_id", problem_id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["problems"] });
      toast({ title: "Problem dihapus", description: "Entry berhasil dihapus dari basis data." });
    },
    onError: (err: any) => {
      toast({
        title: "Gagal menghapus",
        description: err?.message ?? "Terjadi kesalahan saat menghapus masalah.",
        variant: "destructive",
      });
    },
  });

  const onSubmit = (values: ProblemFormValues) => {
    return createMutation.mutateAsync(values);
  };

  // Ensure default system_category on first load
  useEffect(() => {
    setValue("system_category", "Engine");
  }, [setValue]);

  return (
    <div className="min-h-screen bg-[radial-gradient(circle_at_top,_hsl(var(--gradient-hero))_0,_hsl(var(--background))_55%)] pb-16">
      <main className="container space-y-8 pt-10 md:pt-12">
        <div className="space-y-2">
          <p className="text-xs font-semibold uppercase tracking-[0.24em] text-muted-foreground">Admin · Knowledge Base</p>
          <h1 className="text-2xl font-semibold tracking-tight md:text-3xl">Problems Master Table</h1>
          <p className="max-w-2xl text-sm text-muted-foreground">
            Kelola daftar masalah utama yang menjadi pusat graph diagnostik: setiap entry akan dihubungkan ke symptoms,
            DTC, sensor, aktuator, teori teknis, dan estimasi biaya.
          </p>
        </div>

        <Surface intent="primary" padding="lg" interactive className="space-y-4">
          <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
            <div>
              <h2 className="text-sm font-semibold uppercase tracking-[0.18em] text-primary-foreground/80">Tambah Problem</h2>
              <p className="text-xs text-primary-foreground/80">
                Gunakan format kode konsisten (mis. ENG-001, TRANS-002) untuk memudahkan pencarian dan integrasi alat scan.
              </p>
            </div>
            <Button asChild variant="outline" size="sm" className="gap-1.5 border-primary/50 text-[11px] uppercase tracking-[0.18em]">
              <Link to="/admin/import">
                <Upload className="h-3 w-3" />
                Import / Seed Data
              </Link>
            </Button>
          </div>

          <form onSubmit={handleSubmit(onSubmit)} className="grid gap-4 md:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="problem_code">Kode Problem</Label>
              <Input id="problem_code" placeholder="ENG-001" {...register("problem_code")} />
              {errors.problem_code && (
                <p className="flex items-center gap-1 text-xs text-destructive">
                  <AlertCircle className="h-3 w-3" />
                  {errors.problem_code.message}
                </p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="problem_name">Nama Masalah</Label>
              <Input id="problem_name" placeholder="Misfire silinder acak" {...register("problem_name")} />
              {errors.problem_name && (
                <p className="flex items-center gap-1 text-xs text-destructive">
                  <AlertCircle className="h-3 w-3" />
                  {errors.problem_name.message}
                </p>
              )}
            </div>

            <div className="space-y-2">
              <Label>Sistem</Label>
              <Select onValueChange={(val) => setValue("system_category", val as ProblemFormValues["system_category"])}>
                <SelectTrigger>
                  <SelectValue placeholder="Pilih kategori sistem" />
                </SelectTrigger>
                <SelectContent>
                  {systemCategories.map((cat) => (
                    <SelectItem key={cat} value={cat}>
                      {cat}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {errors.system_category && (
                <p className="flex items-center gap-1 text-xs text-destructive">
                  <AlertCircle className="h-3 w-3" />
                  {errors.system_category.message}
                </p>
              )}
            </div>

            <div className="space-y-2">
              <Label>Tingkat Keparahan</Label>
              <Select onValueChange={(val) => setValue("severity_level", val as ProblemFormValues["severity_level"])} defaultValue="Medium">
                <SelectTrigger>
                  <SelectValue placeholder="Pilih severity" />
                </SelectTrigger>
                <SelectContent>
                  {severityOptions.map((sev) => (
                    <SelectItem key={sev} value={sev}>
                      {sev}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {errors.severity_level && (
                <p className="flex items-center gap-1 text-xs text-destructive">
                  <AlertCircle className="h-3 w-3" />
                  {errors.severity_level.message}
                </p>
              )}
            </div>

            <div className="md:col-span-2 space-y-2">
              <Label htmlFor="description">Deskripsi Teknis (opsional)</Label>
              <Textarea
                id="description"
                rows={3}
                placeholder="Ringkas akar masalah, gejala utama, dan konteks umum (mis. hanya muncul saat cold start)."
                {...register("description")}
              />
              {errors.description && (
                <p className="flex items-center gap-1 text-xs text-destructive">
                  <AlertCircle className="h-3 w-3" />
                  {errors.description.message}
                </p>
              )}
            </div>

            <div className="md:col-span-2 flex items-center justify-end gap-3">
              <Button type="submit" variant="hero" size="sm" disabled={isSubmitting || createMutation.isPending}>
                {createMutation.isPending ? "Menyimpan..." : "Simpan Problem"}
              </Button>
            </div>
          </form>
        </Surface>

        <Surface intent="neutral" padding="lg" className="space-y-4">
          <div className="flex items-center justify-between gap-4">
            <h2 className="text-sm font-semibold uppercase tracking-[0.18em] text-muted-foreground">Daftar Problems</h2>
            <p className="text-xs text-muted-foreground">{problems?.length ? `${problems.length} entry` : "Belum ada data"}</p>
          </div>

          {isLoading && <p className="text-sm text-muted-foreground">Memuat data problems...</p>}
          {isError && (
            <p className="flex items-center gap-1 text-sm text-destructive">
              <AlertCircle className="h-4 w-4" />
              {error instanceof Error ? error.message : "Gagal memuat data problems."}
            </p>
          )}

          {!isLoading && !isError && problems && problems.length > 0 && (
            <div className="overflow-hidden rounded-xl border border-border/60 bg-background/40">
              <Table>
                <TableHeader>
                  <TableRow className="bg-muted/40">
                    <TableHead className="w-[120px] text-xs uppercase tracking-[0.16em]">Kode</TableHead>
                    <TableHead className="text-xs uppercase tracking-[0.16em]">Nama Masalah</TableHead>
                    <TableHead className="w-[130px] text-xs uppercase tracking-[0.16em]">Sistem</TableHead>
                    <TableHead className="w-[120px] text-xs uppercase tracking-[0.16em]">Severity</TableHead>
                    <TableHead className="w-[80px] text-right text-xs uppercase tracking-[0.16em]">Detail</TableHead>
                    <TableHead className="w-[60px] text-right text-xs uppercase tracking-[0.16em]">Aksi</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {problems.map((p) => (
                    <TableRow key={p.problem_id} className="group">
                      <TableCell className="font-mono text-xs text-muted-foreground">{p.problem_code}</TableCell>
                      <TableCell className="text-sm">
                        <Button asChild variant="ghost" size="sm" className="h-7 px-0 text-sm text-foreground">
                          <Link to={`/admin/problems/${p.problem_id}`} className="inline-flex items-center gap-1">
                            <span className="truncate">{p.problem_name}</span>
                            <ArrowRight className="h-3 w-3 text-muted-foreground group-hover:text-primary" />
                          </Link>
                        </Button>
                      </TableCell>
                      <TableCell className="text-xs text-muted-foreground">{p.system_category}</TableCell>
                      <TableCell>
                        <Badge
                          variant="outline"
                          className="border-border/60 text-[11px] font-medium uppercase tracking-[0.16em]"
                        >
                          {p.severity_level}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right text-xs">
                        <Button asChild variant="outline" size="sm" className="h-7 px-2 text-[11px]">
                          <Link to={`/admin/problems/${p.problem_id}`}>Lihat Detail</Link>
                        </Button>
                      </TableCell>
                      <TableCell className="text-right">
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8 text-muted-foreground hover:text-destructive"
                          onClick={() => deleteMutation.mutate(p.problem_id)}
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

          {!isLoading && !isError && (!problems || problems.length === 0) && (
            <p className="text-sm text-muted-foreground">
              Belum ada problems. Mulai dengan menambahkan satu kasus kerusakan di formulir di atas.
            </p>
          )}
        </Surface>
      </main>
    </div>
  );
};

export default AdminProblems;
