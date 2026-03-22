import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const { imageUrl } = await req.json();
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) throw new Error("LOVABLE_API_KEY is not configured");

    const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-2.5-flash",
        messages: [
          {
            role: "system",
            content: `You are a dermatology AI assistant that analyzes skin images. You must respond with a JSON object using this exact structure:
{
  "diagnosis": "Primary detected condition name",
  "confidence": 0.85,
  "description": "Brief clinical description of the primary condition",
  "severity": "low|moderate|high|critical",
  "recommendations": ["recommendation 1", "recommendation 2", "recommendation 3"],
  "top_predictions": [
    { "condition": "Condition 1", "probability": 0.85 },
    { "condition": "Condition 2", "probability": 0.10 },
    { "condition": "Condition 3", "probability": 0.05 }
  ],
  "similar_diseases": ["Disease A", "Disease B", "Disease C"],
  "key_features": ["Visual feature 1 observed", "Visual feature 2 observed", "Visual feature 3 observed"]
}

IMPORTANT:
- Provide the top 3 most likely conditions with probability scores that sum to ~1.0.
- List 2-4 visually similar diseases that could be confused with this condition.
- List 2-4 key visual features you observed in the image (e.g. "scaly patches", "raised borders", "redness").
- Confidence should be between 0 and 1.
- Provide practical, actionable recommendations including "Consult a dermatologist for professional evaluation".
- If the image is unclear or not a skin image, indicate that in the diagnosis.`
          },
          {
            role: "user",
            content: [
              {
                type: "text",
                text: "Analyze this skin image for potential dermatological conditions. Provide your analysis as a JSON object with top 3 predictions, similar diseases, and key features."
              },
              {
                type: "image_url",
                image_url: { url: imageUrl }
              }
            ]
          }
        ],
        tools: [
          {
            type: "function",
            function: {
              name: "provide_skin_analysis",
              description: "Provide structured skin condition analysis with top predictions",
              parameters: {
                type: "object",
                properties: {
                  diagnosis: { type: "string", description: "Primary detected condition" },
                  confidence: { type: "number", description: "Confidence score 0-1" },
                  description: { type: "string", description: "Clinical description" },
                  severity: { type: "string", enum: ["low", "moderate", "high", "critical"] },
                  recommendations: { type: "array", items: { type: "string" } },
                  top_predictions: {
                    type: "array",
                    items: {
                      type: "object",
                      properties: {
                        condition: { type: "string" },
                        probability: { type: "number" }
                      },
                      required: ["condition", "probability"]
                    },
                    description: "Top 3 most likely conditions with probabilities"
                  },
                  similar_diseases: {
                    type: "array",
                    items: { type: "string" },
                    description: "Visually similar diseases that could be confused"
                  },
                  key_features: {
                    type: "array",
                    items: { type: "string" },
                    description: "Key visual features observed in the image"
                  }
                },
                required: ["diagnosis", "confidence", "description", "severity", "recommendations", "top_predictions", "similar_diseases", "key_features"],
                additionalProperties: false
              }
            }
          }
        ],
        tool_choice: { type: "function", function: { name: "provide_skin_analysis" } }
      }),
    });

    if (!response.ok) {
      if (response.status === 429) {
        return new Response(JSON.stringify({ error: "Rate limited. Please try again in a moment." }), {
          status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      if (response.status === 402) {
        return new Response(JSON.stringify({ error: "AI credits exhausted. Please add funds." }), {
          status: 402, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      const text = await response.text();
      console.error("AI gateway error:", response.status, text);
      throw new Error("AI analysis failed");
    }

    const data = await response.json();
    const toolCall = data.choices?.[0]?.message?.tool_calls?.[0];

    let analysis;
    if (toolCall) {
      analysis = JSON.parse(toolCall.function.arguments);
    } else {
      const content = data.choices?.[0]?.message?.content || "";
      const jsonMatch = content.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        analysis = JSON.parse(jsonMatch[0]);
      } else {
        throw new Error("Could not parse AI response");
      }
    }

    return new Response(JSON.stringify(analysis), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    console.error("analyze-skin error:", e);
    return new Response(JSON.stringify({ error: e instanceof Error ? e.message : "Unknown error" }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
