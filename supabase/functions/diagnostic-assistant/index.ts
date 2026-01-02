import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { vehicleInfo, dtcCodes, symptoms, language } = await req.json();

    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) {
      console.error("LOVABLE_API_KEY is not configured");
      return new Response(JSON.stringify({ error: "AI backend is not configured" }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const userLang = language === "en" ? "en" : "id";

    const userContent = [
      `Bahasa jawaban: ${userLang === "id" ? "Bahasa Indonesia" : "English"}.`,
      vehicleInfo ? `Informasi kendaraan: ${vehicleInfo}` : null,
      dtcCodes ? `Kode DTC yang terbaca: ${dtcCodes}` : null,
      symptoms ? `Gejala yang dirasakan: ${symptoms}` : null,
    ]
      .filter(Boolean)
      .join("\n");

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
