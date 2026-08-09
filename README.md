# BlindSpot

> **Live demo:** Add your deployed URL here after deploying (for example, `https://blindspot.vercel.app`).

BlindSpot is a decision-support prototype for the collision repair and insurance workflow. An initial estimate generally captures only visible damage; after teardown, hidden damage often creates a supplement, a second approval cycle that can delay repair completion, extend rental time, and add friction for the shop and insurer. BlindSpot surfaces areas worth inspecting before that first estimate is submitted.

## Product preview

Drop a short screen recording at `public/screenshots/blindspot-flow.gif`, then add `![BlindSpot assessment flow](./public/screenshots/blindspot-flow.gif)` here. Alternatively, add 2–3 screenshots in that folder and link them here. The folder is tracked with a placeholder so the intended location is obvious.

## What it does

Enter a vehicle, point of impact, severity, and parts already included in the estimate. BlindSpot produces one structured assessment with:

- A calibrated supplement risk label: Low, Medium, or High.
- A ranked list of parts that may be found during disassembly, each with a construction-based reason and confidence label.
- A cautious cycle-time note describing likely re-inspection/re-approval friction.
- Two perspectives over the **same assessment**: Shop (inspect and photograph) and Insurer / Adjuster (consider pre-authorizing inspection).
- A local, no-account assessment history stored in the browser.

## Important limitations

**BlindSpot does not use real historical claims data.** Its suggestions are generated from general vehicle-construction knowledge and impact mechanics through an LLM. It is a decision-support prototype, not a validated predictive model trained on repair outcomes, and it must not be treated as a substitute for teardown, OEM repair procedures, or professional judgment.

A production v2 would need anonymized historical estimates, supplements, teardown findings, vehicle trim details, and measured cycle-time outcomes. That data would make it possible to validate calibration by impact type and vehicle family, benchmark usefulness, and understand where the model should abstain.

## Stack

- **Next.js 16 + React 19 + TypeScript:** a compact full-stack app with the browser UI and protected server route in one deployable project.
- **Groq free-tier API:** uses Groq's OpenAI-compatible chat endpoint and `openai/gpt-oss-20b` in JSON mode. The API key stays server-side; free-tier rate limits apply.
- **Browser localStorage:** the simplest honest v1 history solution—no accounts or database are needed.
- **Plain CSS:** intentional visual design without a large component dependency surface.

## Run locally

1. Clone this repository and enter it.
2. Install dependencies: `pnpm install` (or `npm install`).
3. Copy `.env.example` to `.env.local` and set a free `GROQ_API_KEY` from [Groq Console](https://console.groq.com/keys).
4. Start the app: `pnpm dev`.
5. Visit [http://localhost:3000](http://localhost:3000).

`GROQ_MODEL` is optional and defaults to `openai/gpt-oss-20b`. The assessment endpoint retries once if the provider returns unusable JSON, and clearly explains when Groq's free quota is temporarily rate-limited instead of crashing the interface.

## Design decisions

### One prediction, two views

The underlying prediction stays identical because the physical risk does not change with the user’s role. Only the framing changes: a shop is prompted to document likely areas before submission, while an adjuster is prompted to consider inspection authorization. This avoids contradictory “role-specific” predictions while making the next action legible for each audience.

### No authentication in v1

BlindSpot intentionally uses local browser history. Authentication, multi-user records, and permissions would expand the product without helping prove the core question: can a concise, carefully framed assessment help people inspect likely blind spots earlier?

## What I’d add next

1. Validate and calibrate suggestions with anonymized historical claims, supplements, teardown findings, and cycle times.
2. Export a reviewable assessment report PDF with photos and inspection notes.
3. Integrate with an existing estimating or claims-management API to prefill estimate details.

## Deploy

This project is ready for a standard Next.js deployment on Vercel or any Node.js host. Add `GROQ_API_KEY` (and optionally `GROQ_MODEL`) as server environment variables in the deployment dashboard—never expose the key with a `NEXT_PUBLIC_` prefix. Groq's free tier has rate limits, so a production rollout should add per-IP rate limiting too.
