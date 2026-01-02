import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.48.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const SUPABASE_URL = Deno.env.get("SUPABASE_URL");
const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");

const supabase =
  SUPABASE_URL && SUPABASE_SERVICE_ROLE_KEY
    ? createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY)
    : null;

function parseDtcCodes(raw: unknown): string[] {
  if (!raw || typeof raw !== "string") return [];
  const tokens = raw
    .split(/[ ,;\n]+/)
    .map((t) => t.trim().toUpperCase())
    .filter((t) => t.length > 0);
  // Unik
  return Array.from(new Set(tokens));
}

async function buildInternalContext({
  dtcCodes,
}: {
  dtcCodes: string[];
}): Promise<string> {
  if (!supabase) {
    console.warn("Supabase client is not configured in diagnostic-assistant function");
    return "";
  }

  const parts: string[] = [];

  try {
    let problemIds: string[] = [];

    if (dtcCodes.length > 0) {
      const { data: dtcs, error: dtcError } = await supabase
        .from("dtc_codes")
        .select("dtc_code, dtc_description, dtc_type, obd_standard, problem_id")
        .in("dtc_code", dtcCodes)
        .limit(50);

      if (dtcError) {
        console.error("Error fetching dtc_codes", dtcError);
      } else if (dtcs && dtcs.length > 0) {
        parts.push("DTC dari database internal (maks 50 baris):");
        for (const d of dtcs) {
          parts.push(
            `- ${d.dtc_code} | tipe: ${d.dtc_type ?? "-"} | standar: ${d.obd_standard ?? "-"} | deskripsi: ${
              d.dtc_description ?? "-"
            }`,
          );
        }
        problemIds = Array.from(
          new Set(
            dtcs
              .map((d: any) => d.problem_id as string | null)
              .filter((id): id is string => typeof id === "string" && id.length > 0),
          ),
        );
      }
    }

    if (problemIds.length === 0) {
      return parts.join("\n");
    }

    const limitedProblemIds = problemIds.slice(0, 10);

    const [problemsRes, symptomsRes, solutionsRes, theoryRes, safetyRes] = await Promise.all([
      supabase
        .from("problems")
        .select("problem_id, problem_code, problem_name, system_category, severity_level, description")
        .in("problem_id", limitedProblemIds),
      supabase
        .from("symptoms")
        .select("problem_id, symptom_description, symptom_type, frequency, occurrence_condition")
        .in("problem_id", limitedProblemIds)
        .limit(100),
      supabase
        .from("solutions")
        .select("problem_id, step_order, solution_step, estimated_time, difficulty_level, special_notes")
        .in("problem_id", limitedProblemIds)
        .order("step_order", { ascending: true })
        .limit(100),
      supabase
        .from("technical_theory")
        .select("problem_id, theory_title, technical_explanation, failure_mechanism, preventive_measures, system_operation")
        .in("problem_id", limitedProblemIds)
        .limit(50),
      supabase
        .from("safety_precautions")
        .select("problem_id, safety_description, warning_level, hazard_type, ppe_required, emergency_procedure")
        .in("problem_id", limitedProblemIds)
        .limit(50),
    ]);

    if (problemsRes.error) console.error("Error fetching problems", problemsRes.error);
    if (symptomsRes.error) console.error("Error fetching symptoms", symptomsRes.error);
    if (solutionsRes.error) console.error("Error fetching solutions", solutionsRes.error);
    if (theoryRes.error) console.error("Error fetching technical_theory", theoryRes.error);
    if (safetyRes.error) console.error("Error fetching safety_precautions", safetyRes.error);

    const problems = problemsRes.data ?? [];
    const symptoms = symptomsRes.data ?? [];
    const solutions = solutionsRes.data ?? [];
    const theories = theoryRes.data ?? [];
    const safety = safetyRes.data ?? [];

    if (problems.length > 0) {
      parts.push("\nRingkasan problems terkait dari database internal:");
      for (const p of problems) {
        parts.push(
          `- [${p.problem_code}] ${p.problem_name} | sistem: ${p.system_category} | severity: ${p.severity_level} | deskripsi: ${
            p.description ?? "-"
          }`,
        );
      }
    }

    if (symptoms.length > 0) {
      parts.push("\nGejala yang tercatat untuk problems terkait:");
      for (const s of symptoms.slice(0, 80)) {
        parts.push(
          `- ${s.symptom_description} | tipe: ${s.symptom_type ?? "-"} | frekuensi: ${
            s.frequency ?? "-"
          } | kondisi: ${s.occurrence_condition ?? "-"}`,
        );
      }
    }

    if (solutions.length > 0) {
      parts.push("\nLangkah solusi yang direkomendasikan di database internal (urut dari langkah 1):");
      for (const sol of solutions.slice(0, 80)) {
        parts.push(
          `- Langkah ${sol.step_order}: ${sol.solution_step} | estimasi waktu (menit): ${
            sol.estimated_time ?? "-"
          } | tingkat kesulitan: ${sol.difficulty_level ?? "-"} | catatan: ${sol.special_notes ?? "-"}`,
        );
      }
    }

    if (theories.length > 0) {
      parts.push("\nCatatan teori teknis singkat (diambil dari technical_theory):");
      for (const t of theories.slice(0, 30)) {
        parts.push(
          `- ${t.theory_title}: penjelasan=${t.technical_explanation ?? "-"}; mekanisme gagal=${
            t.failure_mechanism ?? "-"
          }; pencegahan=${t.preventive_measures ?? "-"}; operasi sistem=${t.system_operation ?? "-"}`,
        );
      }
    }

    if (safety.length > 0) {
      parts.push("\nSafety precautions yang relevan:");
      for (const s of safety.slice(0, 30)) {
        parts.push(
          `- ${s.safety_description} | level peringatan: ${s.warning_level ?? "-"} | hazard: ${
            s.hazard_type ?? "-"
          } | APD: ${s.ppe_required ?? "-"} | prosedur darurat: ${s.emergency_procedure ?? "-"}`,
        );
      }
    }
  } catch (err) {
    console.error("Error building internal diagnostic context", err);
  }

  return parts.join("\n");
}

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { vehicleInfo, dtcCodes: rawDtcCodes, symptoms, language } = await req.json();

    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) {
      console.error("LOVABLE_API_KEY is not configured");
      return new Response(JSON.stringify({ error: "AI backend is not configured" }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const userLang = language === "en" ? "en" : "id";
    const dtcCodes = parseDtcCodes(rawDtcCodes);

    const [internalContext] = await Promise.all([
      buildInternalContext({ dtcCodes }),
    ]);

    const userContentParts = [
      `Bahasa jawaban: ${userLang === "id" ? "Bahasa Indonesia" : "English"}.`,
      vehicleInfo ? `Informasi kendaraan: ${vehicleInfo}` : null,
      dtcCodes.length ? `Kode DTC yang terbaca: ${dtcCodes.join(", ")}` : null,
      symptoms ? `Gejala yang dirasakan: ${symptoms}` : null,
    ].filter(Boolean) as string[];

    if (internalContext) {
      userContentParts.push(
        "\nBerikut adalah ringkasan data internal dari basis data troubleshooting bengkel (gunakan sebagai sumber utama):\n" +
          internalContext,
      );
    }

    const userContent = userContentParts.join("\n");

    const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        // default model: google/gemini-2.5-flash
        messages: [
          {
            role: "system",
            content:
              "Anda adalah master technician otomotif dengan pengalaman lebih dari 20 tahun di bengkel resmi dan independen. " +
              "Gunakan gaya bahasa instruktur bengkel senior, jelas dan terstruktur. " +
              "Anda TIDAK boleh mengarang spesifikasi pabrikan jika tidak yakin – jelaskan keterbatasan dengan jujur. " +
              "Fokus pada diagnosa sistematis, keselamatan kerja, dan efisiensi biaya. " +
              "Anda memiliki akses ke ringkasan basis data internal (problems, symptoms, dtc_codes, solutions, technical_theory, safety_precautions). " +
              "Utamakan data internal tersebut sebagai sumber utama. " +
              "Struktur jawaban SELALU dalam 5 bagian: 1) Ringkasan diagnosa awal, 2) Penjelasan teknis singkat, 3) Langkah diagnosa step-by-step, 4) Perhatian keselamatan kerja, 5) Perkiraan biaya & waktu (jika memungkinkan).",
          },
          {
            role: "user",
            content:
              "Gunakan informasi berikut untuk membantu diagnosa kerusakan kendaraan. " +
              "Jika informasi belum cukup, sebutkan data tambahan apa yang idealnya dibutuhkan (misalnya data live sensor, riwayat servis).\n\n" +
              userContent,
          },
        ],
      }),
    });

    if (!response.ok) {
      const text = await response.text();
      console.error("AI gateway error", response.status, text);

      if (response.status === 429) {
        return new Response(
          JSON.stringify({ error: "Batas permintaan AI terlampaui. Coba lagi beberapa saat lagi." }),
          {
            status: 429,
            headers: { ...corsHeaders, "Content-Type": "application/json" },
          },
        );
      }

      if (response.status === 402) {
        return new Response(
          JSON.stringify({ error: "Kredit AI habis. Tambahkan kredit di pengaturan Lovable AI." }),
          {
            status: 402,
            headers: { ...corsHeaders, "Content-Type": "application/json" },
          },
        );
      }

      return new Response(JSON.stringify({ error: "Gagal menghubungi AI Diagnostic Assistant" }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const data = await response.json();
    const answer = data?.choices?.[0]?.message?.content ?? "";

    return new Response(JSON.stringify({ answer }), {
      status: 200,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    console.error("diagnostic-assistant error", e);
    return new Response(
      JSON.stringify({ error: e instanceof Error ? e.message : "Terjadi kesalahan di AI Diagnostic Assistant" }),
      {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      },
    );
  }
});
