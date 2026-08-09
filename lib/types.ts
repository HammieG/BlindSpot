export type ImpactZone = "front-end" | "rear-end" | "side/quarter panel" | "undercarriage" | "roof";
export type Severity = "Minor" | "Moderate" | "Severe";
export type View = "shop" | "insurer";
export type Confidence = "Common finding for this impact type" | "Possible but less certain";

export interface AssessmentInput {
  vehicleYear: string;
  vehicleMake: string;
  vehicleModel: string;
  impactZone: ImpactZone;
  severity: Severity;
  listedParts: string;
}

export interface LikelyPart { part_name: string; reason: string; confidence: Confidence; }
export interface Assessment { risk_level: "Low" | "Medium" | "High"; likely_parts: LikelyPart[]; cycle_time_note: string; }
export interface HistoryItem { id: string; createdAt: string; input: AssessmentInput; assessment: Assessment; }
