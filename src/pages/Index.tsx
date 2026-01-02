import { Surface } from "@/components/Surface";
import { Button } from "@/components/ui/button";
import { ArrowRight, Database, Search, Cpu, Workflow, Gauge } from "lucide-react";
import { Link } from "react-router-dom";
import { DiagnosticAssistant } from "@/components/DiagnosticAssistant";

const Index = () => {
  return (
    <div className="min-h-screen bg-[radial-gradient(circle_at_top,_hsl(var(--gradient-hero))_0,_hsl(var(--background))_55%)] text-foreground">
      <header className="sticky top-0 z-20 border-b border-border/60 bg-background/80 backdrop-blur-xl">
        <div className="container flex h-[var(--nav-height)] items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-primary/40 bg-primary/10 shadow-[0_0_30px_hsl(var(--glow-primary)/0.55)]">
              <Cpu className="h-4 w-4 text-primary" />
            </div>
            <div className="leading-tight">
              <p className="text-xs uppercase tracking-[0.18em] text-muted-foreground">Workshop Intelligence</p>
              <p className="text-sm font-semibold">AutoDiag Knowledge Graph</p>
            </div>
          </div>
          <nav className="hidden items-center gap-6 text-sm text-muted-foreground md:flex">
            <a href="#schema" className="transition-colors hover:text-primary">
              Skema Database
            </a>
            <a href="#features" className="transition-colors hover:text-primary">
              Fitur Aplikasi
            </a>
            <a href="#next" className="transition-colors hover:text-primary">
              Langkah Berikutnya
            </a>
            <Link to="/wizard" className="transition-colors hover:text-primary">
              Diagnostic Wizard
            </Link>
            <Link to="/admin/problems" className="transition-colors hover:text-primary">
              Admin Problems
            </Link>
          </nav>
          <div className="flex items-center gap-3">
            <Button variant="outline" size="sm" className="hidden md:inline-flex">
              Dokumentasi
            </Button>
            <Button asChild variant="hero" size="sm">
              <Link to="/admin/problems">
                Mulai Rancang Skema
                <ArrowRight className="ml-1.5 h-3.5 w-3.5" />
              </Link>
            </Button>
          </div>
        </div>
      </header>

      <main className="container pb-16 pt-10 md:pt-16">
        {/* Hero */}
        <section className="grid gap-10 md:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] md:items-center">
          <div className="space-y-7">
            <p className="inline-flex items-center gap-2 rounded-full border border-primary/40 bg-primary/10 px-3 py-1 text-xs font-medium tracking-[0.22em] text-primary/90">
              DIAGNOSTIC GRAPH · RDBMS FIRST
            </p>
            <div className="space-y-4">
              <h1 className="text-balance text-3xl font-semibold tracking-tight sm:text-4xl md:text-5xl">
                Satu skema terpadu untuk semua <span className="text-primary">diagnostik kerusakan kendaraan</span>.
              </h1>
              <p className="max-w-xl text-sm leading-relaxed text-muted-foreground sm:text-base">
                Rancang basis data komprehensif yang menghubungkan masalah, gejala, DTC, sensor, aktuator, biaya, hingga teori
                teknis. Fondasi untuk wizard diagnostik, AI assistant, dan dashboard bengkel modern.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <Button asChild variant="hero" size="lg" className="gap-2">
                <Link to="/admin/problems">
                  Lihat Peta Relasi
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </Button>
              <Button asChild variant="ghost" size="lg" className="gap-2">
                <Link to="/wizard">
                  Jalankan Diagnostic Wizard
                  <Workflow className="h-4 w-4" />
                </Link>
              </Button>
            </div>
            <div className="grid gap-3 text-xs text-muted-foreground sm:grid-cols-3">
              <div className="space-y-1">
                <p className="font-semibold text-foreground">14 tabel domain otomotif</p>
                <p>Problems menjadi pusat graph: symptoms, DTC, sensors, actuators, biaya, &amp; teori.</p>
              </div>
              <div className="space-y-1">
                <p className="font-semibold text-foreground">Siap AI &amp; search semantik</p>
                <p>Dirancang untuk vector search, full-text search, dan assistant diagnostik.</p>
              </div>
              <div className="space-y-1">
                <p className="font-semibold text-foreground">Optimasi bengkel</p>
                <p>Estimasi biaya, SOP perbaikan, dan laporan pelanggan dari satu sumber data.</p>
              </div>
            </div>
          </div>

          {/* Signature interaction: orbiting badges */}
          <div className="relative flex h-[320px] items-center justify-center md:h-[360px]">
            <div className="absolute inset-0 rounded-full bg-[radial-gradient(circle_at_top,_hsl(var(--glow-primary)/0.18),_transparent_60%)]" />
            <Surface
              intent="primary"
              padding="lg"
              interactive
              className="relative z-10 flex h-[220px] w-[220px] flex-col items-center justify-center gap-3 text-center md:h-[260px] md:w-[260px]"
            >
              <div className="inline-flex items-center gap-2 rounded-full bg-background/60 px-3 py-1 text-[10px] uppercase tracking-[0.22em] text-muted-foreground">
                <Gauge className="h-3 w-3 text-primary" />
                REAL-WORLD WORKSHOP
              </div>
              <p className="text-xs font-medium text-muted-foreground">Node Pusat</p>
              <p className="text-base font-semibold">problems</p>
              <p className="max-w-[13rem] text-xs text-muted-foreground">
                Setiap case kerusakan direlasikan ke gejala, DTC, komponen, biaya, dan model kendaraan.
              </p>
            </Surface>

            <div className="pointer-events-none absolute h-[260px] w-[260px] animate-hero-orbit rounded-full border border-dashed border-primary/25 md:h-[320px] md:w-[320px]" />

            <Surface
              intent="outline"
              padding="sm"
              interactive
              className="pointer-events-none absolute -top-3 right-4 flex w-[160px] flex-col gap-1 text-xs md:-top-4 md:right-10 md:w-[170px]"
            >
              <p className="flex items-center gap-1 text-[10px] font-medium uppercase tracking-[0.16em] text-muted-foreground">
                <Search className="h-3 w-3 text-primary" /> Symptom Search
              </p>
              <p className="text-[11px] text-muted-foreground">
                Input gejala seperti getaran, bau, atau lampu warning untuk memicu pencarian problems.
              </p>
            </Surface>

            <Surface
              intent="accent"
              padding="sm"
              interactive
              className="pointer-events-none absolute bottom-3 left-0 flex w-[170px] flex-col gap-1 text-xs md:bottom-6 md:-left-4"
            >
              <p className="flex items-center gap-1 text-[10px] font-medium uppercase tracking-[0.16em] text-accent-foreground/80">
                <Database className="h-3 w-3" /> DTC &amp; Sensor Graph
              </p>
              <p className="text-[11px] text-accent-foreground/80">
                Hubungkan DTC, sensor, dan aktuator untuk tracing akar masalah secara sistematis.
              </p>
            </Surface>
          </div>
        </section>

        {/* Schema overview */}
        <section id="schema" className="mt-14 space-y-6">
          <div className="flex items-center justify-between gap-4">
            <div>
              <h2 className="text-lg font-semibold tracking-tight md:text-xl">Ringkasan Skema Database</h2>
              <p className="mt-1 max-w-2xl text-sm text-muted-foreground">
                Problems bertindak sebagai hub utama. Tabel-tabel lain merepresentasikan dimensi gejala, eksekusi perbaikan,
                biaya, dan konteks kendaraan.
              </p>
            </div>
            <Button variant="outline" size="sm" className="hidden md:inline-flex">
              Lihat Detail ERD
            </Button>
          </div>

          <div className="grid gap-4 md:grid-cols-[2fr,3fr]">
            <Surface intent="neutral" padding="lg" className="space-y-4">
              <h3 className="text-sm font-semibold uppercase tracking-[0.18em] text-muted-foreground">Node Inti</h3>
              <ul className="grid gap-3 text-sm text-muted-foreground">
                <li>
                  <span className="font-semibold text-foreground">problems</span> — master daftar masalah dengan kode, severity,
                  dan kategori sistem.
                </li>
                <li>
                  <span className="font-semibold text-foreground">symptoms, dtc_codes, sensors, actuators</span> — domain data
                  untuk input diagnostik.
                </li>
                <li>
                  <span className="font-semibold text-foreground">solutions, tools, safety_precautions</span> — SOP eksekusi
                  perbaikan yang aman dan terukur.
                </li>
                <li>
                  <span className="font-semibold text-foreground">labor_rates, cost_estimation, parts_factors</span> — dimensi
                  biaya untuk estimasi transparan.
                </li>
              </ul>
            </Surface>

            <Surface
              intent="primary"
              padding="lg"
              className="relative overflow-hidden border-primary/40 bg-gradient-to-br from-background/80 via-card to-primary/10"
            >
              <div className="pointer-events-none absolute -right-10 -top-10 h-44 w-44 rounded-full bg-primary/10 blur-3xl" />
              <div className="pointer-events-none absolute -bottom-16 -left-10 h-48 w-48 rounded-full bg-accent/15 blur-3xl" />

              <div className="relative grid gap-4 text-xs text-muted-foreground sm:grid-cols-2">
                <div className="space-y-1">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-primary/80">Optimasi Query</p>
                  <p>Indeks untuk pencarian cepat berdasarkan:</p>
                  <ul className="mt-1 list-disc space-y-1 pl-4">
                    <li>system_category pada problems</li>
                    <li>dtc_code pada dtc_codes</li>
                    <li>manufacturer &amp; model pada vehicle_models</li>
                  </ul>
                </div>
                <div className="space-y-1">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-primary/80">Siap AI &amp; Vector</p>
                  <p>Rancang kolom panjang (description, technical_explanation, symptoms) untuk di-embed ke vector store.</p>
                </div>
                <div className="space-y-1">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-primary/80">Keamanan &amp; Multi-tenant</p>
                  <p>
                    Tambahkan kolom owner/workshop_id &amp; RLS agar setiap bengkel hanya melihat data miliknya.
                  </p>
                </div>
                <div className="space-y-1">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-primary/80">Integrasi IoT / Scanner</p>
                  <p>Struktur dtc_codes &amp; sensors memungkinkan integrasi dengan OBD scanner dan logger sensor.</p>
                </div>
              </div>
            </Surface>
          </div>
        </section>

        {/* Features roadmap */}
        <section id="features" className="mt-14 space-y-6">
          <div>
            <h2 className="text-lg font-semibold tracking-tight md:text-xl">Roadmap Fitur Aplikasi</h2>
            <p className="mt-1 max-w-2xl text-sm text-muted-foreground">
              Versi pertama fokus pada fondasi data &amp; antarmuka. Dari sini, kita bisa menambahkan wizard diagnostik, kalkulator
              biaya, sampai AI assistant.
            </p>
          </div>

          <div className="grid gap-4 md:grid-cols-3">
            <Surface intent="neutral" padding="lg" interactive className="animate-card-float">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground">
                <Workflow className="h-4 w-4 text-primary" /> Diagnostic Wizard
              </div>
              <p className="mt-3 text-sm text-muted-foreground">
                Step-by-step wizard yang menavigasi gejala, DTC, dan hasil pengukuran sensor untuk sampai ke problems yang paling
                mungkin.
              </p>
            </Surface>

            <Surface intent="neutral" padding="lg" interactive>
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground">
                <Search className="h-4 w-4 text-primary" /> Symptom &amp; DTC Search
              </div>
              <p className="mt-3 text-sm text-muted-foreground">
                Form pencarian yang menggabungkan gejala naratif, kode DTC, dan model kendaraan untuk mengusulkan beberapa kandidat
                problems.
              </p>
            </Surface>

            <Surface intent="neutral" padding="lg" interactive>
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground">
                <Database className="h-4 w-4 text-primary" /> Cost &amp; Report Engine
              </div>
              <p className="mt-3 text-sm text-muted-foreground">
                Gunakan labor_rates &amp; cost_estimation untuk menghitung estimasi biaya, kemudian generate laporan PDF untuk
                pelanggan.
              </p>
            </Surface>
          </div>
        </section>

        {/* Next steps */}
        <section id="next" className="mt-14 grid gap-4 md:grid-cols-[3fr,2fr]">
          <Surface intent="outline" padding="lg" interactive className="space-y-4">
            <h2 className="text-lg font-semibold tracking-tight md:text-xl">Langkah berikutnya untuk implementasi nyata</h2>
            <ol className="list-decimal space-y-2 pl-4 text-sm text-muted-foreground">
              <li>Buat tabel-tabel di Lovable Cloud (PostgreSQL) sesuai skema di atas, dengan UUID &amp; relasi FK.</li>
              <li>Tambahkan kolom audit &amp; RLS rule untuk tiap bengkel/customer.</li>
              <li>Bangun admin dashboard untuk CRUD Problems &amp; relasi-relasinya.</li>
              <li>Tambahkan modul pencarian (text + vector) dan endpoint untuk AI assistant.</li>
              <li>Iterasi UX untuk teknisi bengkel: mobile-first, input cepat, minim ketik.</li>
            </ol>
          </Surface>

          <Surface intent="primary" padding="lg" interactive className="relative overflow-hidden">
            <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top,_hsl(var(--glow-primary)/0.22),_transparent_60%)]" />
            <div className="relative space-y-4 text-sm">
              <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-primary/80">Signature Use Case</p>
              <p className="text-base font-semibold text-foreground">AI Diagnostic Assistant</p>
              <p className="text-muted-foreground">
                Gunakan struktur problems, symptoms, technical_theory, dan vehicle_models sebagai knowledge graph yang diakses AI
                Diagnostic Assistant. Mulai uji alur diagnosa awal langsung dari beranda.
              </p>
              {/* Inline AI Diagnostic Assistant panel */}
              {/* eslint-disable-next-line @typescript-eslint/ban-ts-comment */}
              {/* @ts-ignore - imported via relative path to avoid circular deps */}
              <DiagnosticAssistant />
            </div>
          </Surface>
        </section>
      </main>
    </div>
  );
};

export default Index;
