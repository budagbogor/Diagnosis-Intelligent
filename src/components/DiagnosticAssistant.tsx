import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { Cpu, Loader2 } from "lucide-react";

export const DiagnosticAssistant = () => {
  const { toast } = useToast();
  const [vehicleInfo, setVehicleInfo] = useState("");
  const [dtcCodes, setDtcCodes] = useState("");
  const [symptoms, setSymptoms] = useState("");
  const [answer, setAnswer] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!vehicleInfo.trim() && !dtcCodes.trim() && !symptoms.trim()) {
      toast({
        title: "Input belum lengkap",
        description: "Isi minimal salah satu: informasi kendaraan, kode DTC, atau gejala.",
      });
      return;
    }

    setIsLoading(true);
    setAnswer("");

    try {
      const { data, error } = await supabase.functions.invoke("diagnostic-assistant", {
        body: {
          vehicleInfo: vehicleInfo.trim(),
          dtcCodes: dtcCodes.trim(),
          symptoms: symptoms.trim(),
          language: "id",
        },
      });

      if (error) {
        console.error("diagnostic-assistant invoke error", error);
        toast({
          title: "Gagal memanggil AI Diagnostic Assistant",
          description: error.message ?? "Silakan coba lagi nanti.",
        });
        return;
      }

      if (data?.error) {
        toast({
          title: "AI Diagnostic Assistant bermasalah",
          description: data.error,
        });
        return;
      }

      setAnswer(typeof data?.answer === "string" ? data.answer : "");
    } catch (err) {
      console.error("diagnostic-assistant exception", err);
      toast({
        title: "Terjadi kesalahan",
        description: "Tidak dapat terhubung ke AI Diagnostic Assistant.",
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Card className="border-primary/40 bg-background/80 backdrop-blur">
      <CardHeader className="flex flex-row items-center gap-3">
        <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-primary/50 bg-primary/10">
          <Cpu className="h-4 w-4 text-primary" />
        </div>
        <div>
          <CardTitle className="text-base">AI Diagnostic Assistant</CardTitle>
          <CardDescription className="text-xs">
            Master technician virtual &gt;20 tahun pengalaman. Gunakan untuk mendapat gambaran awal diagnosa.
          </CardDescription>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <form onSubmit={handleSubmit} className="space-y-3 text-xs sm:text-sm">
          <div className="space-y-1.5">
            <label className="block text-[11px] font-medium uppercase tracking-[0.18em] text-muted-foreground">
              Informasi Kendaraan
            </label>
            <Input
              value={vehicleInfo}
              onChange={(e) => setVehicleInfo(e.target.value)}
              placeholder="Contoh: Toyota Avanza 2017 1.3L, matic"
            />
          </div>

          <div className="space-y-1.5">
            <label className="block text-[11px] font-medium uppercase tracking-[0.18em] text-muted-foreground">
              Kode DTC (opsional)
            </label>
            <Input
              value={dtcCodes}
              onChange={(e) => setDtcCodes(e.target.value)}
              placeholder="Contoh: P0301, P0171"
            />
          </div>

          <div className="space-y-1.5">
            <label className="block text-[11px] font-medium uppercase tracking-[0.18em] text-muted-foreground">
              Gejala / Keluhan
            </label>
            <Textarea
              value={symptoms}
              onChange={(e) => setSymptoms(e.target.value)}
              placeholder="Contoh: Mesin pincang saat idle, check engine menyala, konsumsi BBM boros."
              rows={4}
            />
          </div>

          <div className="flex items-center justify-between gap-3 pt-1">
            <p className="text-[11px] text-muted-foreground">
              Hasil hanya sebagai gambaran awal. Tetap lakukan pemeriksaan fisik &amp; ukur dengan alat.
            </p>
            <Button type="submit" size="sm" variant="hero" disabled={isLoading} className="shrink-0">
              {isLoading ? (
                <>
                  <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                  Menganalisa...
                </>
              ) : (
                "Analisa Sekarang"
              )}
            </Button>
          </div>
        </form>

        {answer && (
          <div className="mt-2 rounded-md border border-border/70 bg-muted/30 p-3 text-xs sm:text-sm">
            <div className="whitespace-pre-wrap leading-relaxed text-muted-foreground">{answer}</div>
          </div>
        )}
      </CardContent>
    </Card>
  );
};
