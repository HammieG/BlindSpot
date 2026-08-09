import { NextResponse } from "next/server";
import type { Assessment, AssessmentInput } from "@/lib/types";

export const runtime = "nodejs";

const schema = {
  type: "object", additionalProperties: false,
  properties: {
    risk_level: { type: "string", enum: ["Low", "Medium", "High"] },
    likely_parts: { type: "array", minItems: 3, maxItems: 6, items: { type: "object", additionalProperties: false, properties: {
      part_name: { type: "string" }, reason: { type: "string" },
      confidence: { type: "string", enum: ["Common finding for this impact type", "Possible but less certain"] }
    }, required: ["part_name", "reason", "confidence"] } },
    cycle_time_note: { type: "string" }
  }, required: ["risk_level", "likely_parts", "cycle_time_note"]
};

function isInput(value: unknown): value is AssessmentInput {
  if (!value || typeof value !== "object") return false;
  const input = value as Record<string, unknown>;
  return ["vehicleYear", "vehicleMake", "vehicleModel", "impactZone", "severity", "listedParts"].every((key) => typeof input[key] === "string") &&
    ["front-end", "rear-end", "side/quarter panel", "undercarriage", "roof"].includes(input.impactZone as string) &&
    ["Minor", "Moderate", "Severe"].includes(input.severity as string);
}

function prompt(input: AssessmentInput) {
  return `You are BlindSpot, a conservative decision-support prototype for collision repair estimates. Assess potential hidden damage from general vehicle-construction knowledge and impact mechanics only. You do NOT have historical claims data and must not invent data, prices, probabilities, OEM procedures, or guarantees. Think through the impact zone, severity, energy path, common layered construction, and the parts already listed privately before answering. Do not reveal chain-of-thought.\n\nVehicle: ${input.vehicleYear} ${input.vehicleMake} ${input.vehicleModel}\nPoint of impact: ${input.impactZone}\nDamage severity: ${input.severity}\nAlready listed on estimate: ${input.listedParts || "None provided"}\n\nReturn only the requested schema. Rank 3–6 parts that are plausibly missed and are not clearly already listed. Each reason must be one concrete, plain-English sentence grounded in physical location or attachment. Use “Common finding for this impact type” only for directly adjacent or structurally coupled parts; otherwise use “Possible but less certain.” Keep risk level calibrated (not dramatic). The cycle-time note must be a cautious plain-English range and mention re-inspection/re-approval, without asserting it is based on a dataset.`;
}

async function requestAssessment(input: AssessmentInput): Promise<Assessment> {
  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey) throw new Error("BlindSpot needs a free Groq API key to generate a live assessment.");
  const response = await fetch("https://api.groq.com/openai/v1/chat/completions", {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${apiKey}` },
    body: JSON.stringify({
      model: process.env.GROQ_MODEL || "openai/gpt-oss-20b",
      temperature: 0.2,
      response_format: { type: "json_schema", json_schema: { name: "blindspot_assessment", strict: false, schema } },
      messages: [
        { role: "system", content: "Return JSON only. Follow the requested schema exactly." },
        { role: "user", content: prompt(input) },
      ],
    })
  });
  if (response.status === 429) throw new Error("The free AI quota is busy right now. Please try again in a moment.");
  if (!response.ok) throw new Error("The assessment service could not complete the request.");
  const data = await response.json() as { choices?: { message?: { content?: string } }[] };
  const output = data.choices?.[0]?.message?.content;
  if (!output) throw new Error("The assessment service returned no usable result.");
  const assessment = JSON.parse(output) as Assessment;
  if (!["Low", "Medium", "High"].includes(assessment.risk_level) || !Array.isArray(assessment.likely_parts) || !assessment.cycle_time_note) throw new Error("The assessment service returned an incomplete result.");
  return assessment;
}

export async function POST(request: Request) {
  let input: AssessmentInput;
  try { const body = await request.json(); if (!isInput(body)) throw new Error(); input = body; }
  catch { return NextResponse.json({ error: "Please complete the vehicle and impact details." }, { status: 400 }); }
  for (let attempt = 0; attempt < 2; attempt++) {
    try { return NextResponse.json(await requestAssessment(input)); }
    catch (error) {
      if (attempt === 1) return NextResponse.json({ error: error instanceof Error ? error.message : "Unable to generate an assessment right now." }, { status: 502 });
    }
  }
}
