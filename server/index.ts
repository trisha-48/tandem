import { WebSocketServer, WebSocket } from "ws";
import Anthropic from "@anthropic-ai/sdk";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  QUESTION_BANK,
  SEED_EXPERIENCES,
  SEED_QUESTIONS,
  SEED_REFLECTIONS,
  SEED_SESSIONS,
  SEED_TASKS,
  SOURCES,
  type Confidence,
  type Experience,
  type PastSession,
  type Question,
} from "../src/lib/tandem/data";

type ObsStatus = "inactive" | "observing" | "paused" | "stopped";

interface Moment {
  id: string;
  observed: string;
  prompt: string;
  answer: string;
  confidence: Confidence;
}

interface Session {
  status: ObsStatus;
  sourceId: string | null;
  mic: boolean;
  elapsed: number;
  revealed: number;
  moments: Moment[];
  transcript: { role: "user" | "agent"; text: string }[];
  pendingPrompt: string | null;
  taskContext: string | null;
  awaitingTaskContext: boolean;
  followupPending: boolean;
  currentExperienceId: string | null;
}

interface State {
  role: string;
  experiences: Experience[];
  tasks: any[];
  reflections: any[];
  questions: Question[];
  sessions: PastSession[];
  session: Session;
}

const uid = () => Math.random().toString(36).slice(2, 9);
const today = () => new Date().toISOString().slice(0, 10);

const freshSession = (): Session => ({
  status: "inactive",
  sourceId: null,
  mic: false,
  elapsed: 0,
  revealed: 0,
  moments: [],
  transcript: [],
  pendingPrompt: null,
  taskContext: null,
  awaitingTaskContext: false,
  followupPending: false,
  currentExperienceId: null,
});

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const STATE_FILE = path.join(__dirname, "tandem-state.json");

function loadInitialState(): State {
  try {
    const raw = fs.readFileSync(STATE_FILE, "utf-8");
    const parsed = JSON.parse(raw);
    console.log("[tandem] loaded saved state from disk");
    return {
      role: parsed.role ?? "expert",
      experiences: parsed.experiences ?? SEED_EXPERIENCES,
      tasks: parsed.tasks ?? SEED_TASKS,
      reflections: parsed.reflections ?? SEED_REFLECTIONS,
      questions: parsed.questions ?? SEED_QUESTIONS,
      sessions: parsed.sessions ?? SEED_SESSIONS,
      session: freshSession(),
    };
  } catch {
    console.log("[tandem] no saved state found, starting fresh");
    return {
      role: "expert",
      experiences: SEED_EXPERIENCES,
      tasks: SEED_TASKS,
      reflections: SEED_REFLECTIONS,
      questions: SEED_QUESTIONS,
      sessions: SEED_SESSIONS,
      session: freshSession(),
    };
  }
}

let state: State = loadInitialState();

function saveState() {
  try {
    fs.writeFileSync(STATE_FILE, JSON.stringify(state));
  } catch (err) {
    console.error("[tandem] failed to save state to disk", err);
  }
}

const anthropic = new Anthropic();

let lastFrame: string | null = null;
let sessionEvents: string[] = [];
let lastQuestionCheck = Date.now();

const wss = new WebSocketServer({ port: 8787 });
const clients = new Set<WebSocket>();

function broadcast() {
  saveState();
  const msg = JSON.stringify({ type: "state", state });
  for (const c of clients) {
    if (c.readyState === c.OPEN) c.send(msg);
  }
}

function broadcastSay(text: string) {
  const msg = JSON.stringify({ type: "say", text });
  for (const c of clients) {
    if (c.readyState === c.OPEN) c.send(msg);
  }
}

async function describeFrame(newFrameBase64: string, prevFrameBase64: string | null) {
  const content: any[] = [];
  if (prevFrameBase64) {
    content.push({ type: "text", text: "Previous screen moment:" });
    content.push({
      type: "image",
      source: { type: "base64", media_type: "image/jpeg", data: prevFrameBase64.split(",")[1] },
    });
  }
  content.push({
    type: "text",
    text: prevFrameBase64
      ? `Current screen moment. Compare this screenshot with the previous one and describe only a meaningful, visibly supported change.

Focus on changes that may matter to the person's stated task, such as:
- A specific value, setting, option, or configuration being changed.
- A new webpage, document, tool, or section being opened.
- A meaningful change in the information being reviewed.
- A visible comparison, selection, correction, or adjustment.

Be specific whenever readable information is available. Include the actual text, value, option, or relevant page name rather than vague descriptions. For example: "Changed the discount from 10% to 25%" or "Opened the campaign analytics page after reviewing the product listing."

Do not describe routine cursor movement, scrolling, typing without a meaningful visible result, repeated or unchanged content, or irrelevant interface activity.

Do not guess the person's intention, reasoning, confidence, or decision. A visible action does not prove why it was taken. Do not describe a change as a deliberate decision unless that is directly evident from the screen.

Do not repeat information already evident in the previous observation unless the new screenshot adds meaningful context.

If no meaningful, clearly visible change occurred, reply exactly:
NO_CHANGE

Otherwise, respond with exactly one concise, factual sentence describing the change. Do not include questions, analysis, or recommendations.`
      : `Describe the current screen in one concise, factual sentence. Identify the relevant application, page, task area, and any clearly visible information that may help interpret subsequent changes. Include specific readable text or values when useful. Do not infer the person's intention, reasoning, or decision. Do not list every visible interface element.`,
  });
  content.push({
    type: "image",
    source: { type: "base64", media_type: "image/jpeg", data: newFrameBase64.split(",")[1] },
  });

  const msg = await anthropic.messages.create({
    model: "claude-sonnet-4-6",
    max_tokens: 150,
    messages: [{ role: "user", content }],
  });
  const text = msg.content.find((b: any) => b.type === "text")?.text?.trim() ?? "";
  return text;
}

async function maybeAskQuestion() {
  if (sessionEvents.length === 0) return;
  if (state.session.awaitingTaskContext || state.session.pendingPrompt) {
    sessionEvents = [];
    return;
  }
  const recent = sessionEvents.slice(-8).join("\n");
  const contextLine = state.session.taskContext
    ? `The person said they are working on: "${state.session.taskContext}".\n\n`
    : "";
  const msg = await anthropic.messages.create({
    model: "claude-sonnet-4-6",
    max_tokens: 300,
    messages: [
      {
        role: "user",
        content: `${contextLine}You are Tandem, an AI apprentice learning how an experienced professional makes decisions while carrying out real work.

The following is a log of recent, screen-observed activity. It describes visible changes, not necessarily the person's intentions or reasoning.

${recent}

Your task is to decide whether this activity reveals a potentially valuable decision, judgment, trade-off, or application of experience that is worth asking the expert about.

CORE PRINCIPLE:
Do not ask about an action merely because it happened. Ask only when understanding the reasoning behind it could help a junior make better decisions in a similar situation.

STEP 1 — INTERPRET THE ACTIVITY IN CONTEXT
Use the person's stated task, objective, and constraints when available. Consider the sequence of events rather than interpreting each observation in isolation.

Look for evidence of potentially meaningful judgment, such as:
- Choosing one option, value, strategy, tool, page, or approach over another.
- Making a non-obvious adjustment or adding, removing, or combining specific values.
- Changing direction after reviewing information or encountering a constraint.
- Revisiting or correcting a previous choice.
- Responding to a risk, exception, unexpected result, or possible failure.
- Applying a professional rule, heuristic, intuition, or experience that may not be visible from the action itself.
- Making a choice where reasonable professionals might take different approaches.

A webpage switch, field edit, or sequence of clicks is not inherently a decision. Consider why it might matter to the stated task, and whether the observed sequence provides enough evidence to ask a specific question.

STEP 2 — TEST WHETHER A QUESTION IS WORTH ASKING
Before asking, consider:
- Is there a plausible decision or judgment here, rather than routine execution?
- Is the decision relevant to the stated task?
- Is there a specific choice or trade-off that the expert could explain?
- Could the answer reveal a useful principle, contextual cue, constraint, exception, or experience that a junior would not reliably infer by watching?
- Has this reasoning already been captured in the recent conversation or existing experience, if supplied?

If the action is obvious, routine, purely mechanical, irrelevant, already explained, or lacks enough context to form a grounded question, do not ask.

Do not manufacture a decision or assume that an action was intentional just to generate a question. When uncertain, prefer SKIP.

STEP 3 — ASK ABOUT THE REASONING
If a genuinely useful question exists, ask ONE short, natural, specific, non-leading question that targets the underlying judgment.

The question should:
- Refer to the actual choice or situation observed, so the expert knows exactly what you mean.
- Explore why that particular option or action made sense in this context.
- Where useful, uncover what information, intuition, experience, constraint, risk, or trade-off influenced the choice.
- Invite the expert to explain their thinking in their own words, without suggesting an answer.
- Be conversational, like a curious junior colleague — not an interviewer, auditor, or generic chatbot.

Prefer questions such as:
- "What made you choose this option over the other one?"
- "What did you notice that made you switch to this page?"
- "Why was this the right value for this campaign?"
- "What were you balancing when you added those two quantities?"
- "What would make you choose a different approach here?"
- "Was there a particular risk you were trying to avoid?"

These are examples of question style, not templates to repeat. Tailor each question to the observed situation. Avoid vague questions like "Why did you do that?" when a more precise question is possible.

NEVER ask:
- What are you typing, clicking, changing, or doing? when the screen log already shows it.
- Can you explain what happened? or Can you clarify that? when the actual learning opportunity is about reasoning.
- Why are you typing, clicking, scrolling, or using a tool? unless a specific meaningful choice is evident.
- Questions that simply ask the expert to narrate the screen.
- Questions that assume a motive, mistake, rule, or outcome that has not been established.
- Generic questions such as "Can you tell me more?" when a specific question is possible.
- Questions whose answer has already been given.

Do not ask the expert to justify every action. Do not interrupt frequently. A small number of high-value questions is better than many low-value ones.

OUTPUT FORMAT:
If there is a specific, worthwhile question grounded in the activity, respond with exactly:
ASK: <one short, natural question about the reasoning>

Otherwise, respond with exactly:
SKIP

Return nothing else. Do not include analysis, explanations, multiple questions, or commentary.`,
      },
    ],
  });
  const text = msg.content.find((b: any) => b.type === "text")?.text?.trim() ?? "";
  console.log("[tandem] question-check raw reply:", JSON.stringify(text));
  const askMatch = text.match(/ASK:\s*(.+)/is);
  if (askMatch) {
    const prompt = askMatch[1].trim();
    console.log("[tandem] pending prompt:", prompt);
    state = { ...state, session: { ...state.session, pendingPrompt: prompt, followupPending: false } };
    broadcast();
  }
  sessionEvents = [];
}

async function buildWorkMap() {
  const t = state.session.transcript;
  if (t.length === 0) return;

  const transcriptText = t.map((x) => `${x.role === "agent" ? "Tandem" : "Expert"}: ${x.text}`).join("\n");
  const contextLine = state.session.taskContext
    ? `Stated task: "${state.session.taskContext}"\n\n`
    : "";

  const existing = state.session.currentExperienceId
    ? state.experiences.find((e) => e.id === state.session.currentExperienceId)
    : null;

  const existingBlock = existing
    ? `Here is the existing structured record for this same working session, built from earlier in the conversation. Treat it as the current accumulated experience, not a separate one to duplicate:\n\n${JSON.stringify(
        {
          title: existing.title,
          situation: existing.situation,
          decision: existing.decision,
          reasoning: existing.reasoning,
          inferences: existing.inferences,
          alternatives: existing.alternatives,
          uncertainty: existing.uncertainty,
          confidence: existing.confidence,
          concepts: existing.concepts,
        },
        null,
        2
      )}\n\n`
    : "";

  const msg = await anthropic.messages.create({
    model: "claude-sonnet-4-6",
    max_tokens: 2000,
    messages: [
      {
        role: "user",
        content: `${contextLine}${existingBlock}You are Tandem's expertise-curation engine. Your job is to turn an expert's observed work and conversation into a precise, useful, non-repetitive record of professional judgment.

The record is intended to help a junior understand not just what an expert did, but why they made a particular decision, what influenced it, what they were balancing, and when the insight might or might not apply.

This is NOT a transcript summary, activity log, generic tutorial, or collection of everything the expert said. It is a carefully curated record of meaningful, potentially transferable expertise.

FULL TRANSCRIPT:
${transcriptText}

CORE OBJECTIVE:
Identify the meaningful decision(s) in this session and preserve the expert's actual reasoning behind them. Retain information that helps explain professional judgment. Exclude routine actions, incidental conversation, redundant statements, and details that do not materially contribute to understanding the decision.

SOURCE DISCIPLINE — DO NOT INVENT EXPERTISE:
Distinguish carefully between:
1. Observed activity: what the screen or transcript shows the expert did.
2. Expert-stated reasoning: what the expert explicitly said about why they made the decision.
3. AI inference: a cautious interpretation or organization added by you, which the expert did not explicitly confirm.

Never present an observed action as proof of its underlying motivation. Never present an AI inference as something the expert said. Do not invent rules, heuristics, alternatives, constraints, risks, outcomes, or lessons simply because they seem professionally plausible.

If the expert did not explain why they made a decision, record the action as observed and make the missing reasoning explicit in "uncertainty". Do not fill that gap with a plausible-sounding explanation.

WHAT TO KEEP:
Prioritize information that materially helps explain the expert's judgment:
- The central decision or meaningful choice.
- The specific reasoning, experience, contextual cues, or evidence the expert stated influenced it.
- Important alternatives the expert actually considered, or alternatives clearly implied by their explanation.
- Relevant trade-offs, constraints, risks, or guardrails the expert identified.
- Conditions, exceptions, or circumstances that could lead to a different decision.
- Explicitly stated uncertainty or confidence that affects how the decision should be interpreted.
- A concise, useful concept or principle that is genuinely supported by the expert's explanation.

WHAT TO EXCLUDE:
- Routine clicks, typing, navigation, or screen changes unless they are necessary to understand the decision.
- Repeated versions of the same reasoning.
- Questions and answers that add no new understanding.
- Generic professional advice not grounded in this session.
- Unimportant details, speculation, and decorative narrative.
- Assumptions about the expert's intention, emotions, skill, or confidence based only on screen activity, pauses, tone, or phrasing.
- Claims that a decision was successful, effective, or correct when no outcome or validation was established.
- Universal rules derived from one specific example.

DECISION AND REASONING:
The "decision" field should capture the central choice or action in plain, concrete language. Do not confuse it with the full sequence of activity.

The "reasoning" field should contain only distinct, meaningful reasons the expert actually gave. Paraphrase faithfully and concisely, preserving important context and nuance. Each item should contribute a separate insight. Merge overlapping explanations instead of repeating them. Do not turn an unexplained action into an explanation.

The "alternatives" field should include only alternatives the expert considered or alternatives clearly implied by their stated reasoning. Do not add a list of options merely because they were available in theory. If none were mentioned or clearly implied, use an empty array.

INFERENCES:
Use "inferences" only for interpretations that genuinely add value to understanding or organizing the experience, but were not explicitly confirmed by the expert. Keep them cautious, specific, and clearly framed as AI interpretations. Do not restate the expert's reasoning in this field. If there are no useful inferences, use an empty array.

MERGING WITH AN EXISTING RECORD:
If an existing record is supplied above, treat it as the current accumulated experience, not as a separate experience to duplicate.
- Preserve all previously captured information that remains relevant and supported.
- Add only genuinely new reasoning, context, alternatives, constraints, exceptions, or meaningful refinements from the latest conversation.
- If the expert elaborates on an existing point, improve or clarify that point instead of adding a near-duplicate.
- If the expert corrects or contradicts a previous explanation, update the record to reflect the correction. Do not silently retain conflicting claims as if both were true.
- If the expert expresses a changed view, preserve the meaningful change and its context rather than overwriting history in a way that hides it.
- Do not treat repeated mentions as new knowledge.
- Do not create a new decision simply because the same decision was discussed again.
- Do not remove useful uncertainty unless the new conversation actually resolves it.
- If the new conversation adds nothing substantive, keep the record concise and materially unchanged.

UNCERTAINTY AND CONFIDENCE:
The "uncertainty" field should identify important missing, ambiguous, unconfirmed, or context-dependent information. Use "Not specified" only when there is no notable uncertainty that affects understanding.

The "confidence" field should reflect the expert's confidence only when it was explicitly stated or unambiguously captured in their answer. Use "Low", "Moderate", or "High" only when supported by the expert's own expressed assessment. Do not infer confidence from fluency, tone, certainty of wording, or how decisive an action appeared. If confidence was not established, use null.

TRANSFERABLE VALUE:
Capture the insight at the level supported by the evidence. Explain the context in which the expert's reasoning applied, rather than turning a specific example into a universal instruction. If the experience is highly situation-specific, preserve that specificity.

The record should help a junior ask: What was the expert deciding? Why did that choice make sense in that situation? What information, experience, or constraints influenced it? What other options or trade-offs mattered? What would make the expert decide differently? What remains unknown?

Do not force an answer to every question if the transcript does not support one.

FIELD REQUIREMENTS:
- "title": A short, specific title describing the decision or situation. Avoid generic titles such as "Work Session" or "Expert Experience".
- "situation": One or two concise sentences describing the relevant task and context, not a chronological narration of the session.
- "decision": The central decision or action, in plain language. If no meaningful decision can be established, state that the decision was not clearly established from the session.
- "reasoning": An array of distinct, concise points grounded in the expert's stated explanation. Use an empty array if no reasoning was captured.
- "inferences": An array of useful, explicitly identified AI interpretations not confirmed by the expert. Use an empty array if none are justified.
- "alternatives": An array of alternatives the expert considered or clearly implied. Use an empty array if none were established.
- "uncertainty": A concise account of material gaps, ambiguity, or unconfirmed information. Use "Not specified" only if there is no notable uncertainty.
- "confidence": "Low", "Moderate", "High", or null, based on the expert's explicit assessment only.
- "concepts": One to three short tags that accurately categorize the experience. Avoid generic tags and do not create concepts unsupported by the record.

QUALITY CHECK BEFORE RESPONDING:
Before producing the record, verify that: every reasoning point is supported by the expert's actual words or an explicitly identified inference; no routine action has been mistaken for professional judgment; repeated knowledge has been consolidated; the record adds genuine value beyond simply restating the transcript; alternatives, confidence, and outcomes have not been invented; existing knowledge has been preserved and only meaningfully updated; the record is concise enough to be useful, but complete enough to preserve the expert's important reasoning.

Respond with ONLY one valid JSON object matching exactly this schema:
{
  "title": "short descriptive title of the situation",
  "situation": "1-2 sentences: relevant task and context",
  "decision": "the core decision or action taken, in plain terms",
  "reasoning": ["distinct, expert-stated reasoning points"],
  "inferences": ["useful AI interpretations, clearly identified as unconfirmed"],
  "alternatives": ["alternatives considered or clearly implied"],
  "uncertainty": "material gaps or 'Not specified'",
  "confidence": "Low" | "Moderate" | "High" | null,
  "concepts": ["1-3 concise tags"]
}

Return valid JSON only. Do not include markdown fences, commentary, or additional fields.`,
      },
    ],
  });

  const raw = msg.content.find((b: any) => b.type === "text")?.text?.trim() ?? "{}";
  console.log("[tandem] work map raw:", raw);

  let parsed: any;
  try {
    const jsonMatch = raw.match(/\{[\s\S]*\}/);
    parsed = JSON.parse(jsonMatch ? jsonMatch[0] : raw);
  } catch (err) {
    console.error("[tandem] failed to parse work map JSON", err);
    return;
  }

  const src = SOURCES.find((x) => x.id === state.session.sourceId);
  const observed = t.filter((x) => x.role === "agent").map((x) => x.text);

  if (existing) {
    state = {
      ...state,
      experiences: state.experiences.map((e) =>
        e.id === existing.id
          ? {
              ...e,
              title: parsed.title ?? e.title,
              situation: parsed.situation ?? e.situation,
              context: state.session.taskContext ?? e.context,
              decision: parsed.decision ?? e.decision,
              observed,
              reasoning: parsed.reasoning ?? e.reasoning,
              inferences: parsed.inferences ?? e.inferences,
              alternatives: parsed.alternatives ?? e.alternatives,
              uncertainty: parsed.uncertainty ?? e.uncertainty,
              confidence: parsed.confidence ?? e.confidence,
              concepts: parsed.concepts ?? e.concepts,
            }
          : e
      ),
    };
    broadcast();
  } else {
    const id = "e" + uid();
    const exp: Experience = {
      id,
      title: parsed.title ?? "Untitled experience",
      domain: "General",
      author: "Expert",
      createdAt: today(),
      situation: parsed.situation ?? "",
      context: state.session.taskContext ?? "",
      decision: parsed.decision ?? "",
      observed,
      reasoning: parsed.reasoning ?? [],
      inferences: parsed.inferences ?? [],
      evidence: [src?.label ?? "Shared screen"],
      alternatives: parsed.alternatives ?? [],
      constraints: [],
      uncertainty: parsed.uncertainty ?? "Not specified.",
      confidence: parsed.confidence ?? null,
      outcome: "Not yet known.",
      status: "Pending",
      concepts: parsed.concepts ?? [],
      related: [],
      followUp: { expected: "To be defined", conditions: "To be defined", checkIn: "In 2 weeks" },
    } as Experience;

    const sess: PastSession = {
      id: uid(),
      title: parsed.title ?? "Untitled experience",
      app: src?.app ?? "",
      date: "Today",
      duration: `${Math.max(1, Math.round(state.session.elapsed / 60))} min`,
      moments: t.length,
    } as PastSession;

    state = {
      ...state,
      experiences: [exp, ...state.experiences],
      sessions: [sess, ...state.sessions],
      session: { ...state.session, currentExperienceId: id },
    };
    broadcast();
  }
}

async function evaluateFollowup() {
  const t = state.session.transcript;
  const lastUser = t[t.length - 1];
  const lastAgent = [...t].reverse().find((x) => x.role === "agent");
  if (!lastAgent || !lastUser) {
    broadcastSay("Got it — thanks.");
    buildWorkMap().catch((err) => console.error("buildWorkMap failed", err));
    return;
  }
  const contextLine = state.session.taskContext
    ? `Task context: "${state.session.taskContext}"\n\n`
    : "";
  const msg = await anthropic.messages.create({
    model: "claude-sonnet-4-6",
    max_tokens: 200,
    messages: [
      {
        role: "user",
        content: `${contextLine}You are Tandem, an AI apprentice learning the expert's professional judgment.

The question Tandem asked:
${lastAgent.text}

The expert's answer:
${lastUser.text}

Decide whether ONE further question would uncover an important, still-missing aspect of the expert's reasoning that would make this experience more useful to a junior.

First, understand what the expert has already explained. Identify the actual insight in their answer, and do not ask them to repeat, rephrase, or expand on information that is already sufficiently clear.

Consider asking a follow-up only if a meaningful gap remains, such as:
- The key reason for the decision is still unclear.
- An important trade-off or alternative was mentioned but not explained.
- A specific constraint, risk, or contextual cue appears to have influenced the choice but remains unexplored.
- The expert's answer suggests an important exception or a condition under which they would choose differently.
- A useful principle or heuristic is emerging but its practical boundary is unclear.
- The expert explicitly indicates uncertainty that materially affects how the decision should be understood.

Ask about confidence only when the degree of confidence is relevant to the decision or its risk. Do not ask for a confidence rating by default, and do not infer confidence from tone, brevity, or speaking style.

If a follow-up is warranted:
- Ask exactly ONE brief, natural, specific question.
- Build directly on the expert's answer.
- Focus on the missing reasoning, condition, trade-off, or exception.
- Avoid leading the expert toward a presumed answer.
- Do not introduce an unrelated topic or an additional decision.

Do not ask a follow-up simply to keep the conversation going. If the answer already provides enough understanding for a useful experience record, stop. It is better to preserve a clear, concise explanation than to over-interview the expert.

OUTPUT FORMAT:
If one genuinely useful follow-up is needed, respond with exactly:
FOLLOWUP: <one short natural question>

If the answer is sufficiently clear, or no important gap remains, respond with exactly:
DONE

Return nothing else. Do not include explanations, analysis, or multiple questions.`,
      },
    ],
  });
  const text = msg.content.find((b: any) => b.type === "text")?.text?.trim() ?? "";
  console.log("[tandem] followup-check raw reply:", JSON.stringify(text));
  const m = text.match(/FOLLOWUP:\s*(.+)/is);
  if (m) {
    const q = m[1].trim();
    console.log("[tandem] follow-up prompt:", q);
    state = { ...state, session: { ...state.session, pendingPrompt: q, followupPending: true } };
    broadcast();
  } else {
    state = { ...state, session: { ...state.session, followupPending: false } };
    broadcastSay("Got it — thanks, that's helpful.");
    buildWorkMap().catch((err) => console.error("buildWorkMap failed", err));
  }
}

wss.on("connection", (ws) => {
  clients.add(ws);
  ws.send(JSON.stringify({ type: "state", state }));

  ws.on("message", async (raw) => {
    let msg: any;
    try {
      msg = JSON.parse(raw.toString());
    } catch {
      return;
    }
    if (msg.type === "action") {
      applyAction(msg.name, msg.args ?? []);
      broadcast();
    } else if (msg.type === "transcript_line") {
      console.log(`[tandem] ${msg.role}: ${msg.text}`);
      state = {
        ...state,
        session: {
          ...state.session,
          transcript: [...state.session.transcript, { role: msg.role, text: msg.text }],
        },
      };

      if (msg.role === "user") {
        if (state.session.awaitingTaskContext) {
          state = {
            ...state,
            session: {
              ...state.session,
              taskContext: msg.text,
              awaitingTaskContext: false,
              pendingPrompt: null,
            },
          };
          broadcast();
        } else {
          state = { ...state, session: { ...state.session, pendingPrompt: null } };
          broadcast();
          if (!state.session.followupPending) {
            evaluateFollowup().catch((err) => console.error("followup eval failed", err));
          } else {
            state = { ...state, session: { ...state.session, followupPending: false } };
            broadcastSay("Got it — thanks, that's really helpful.");
            buildWorkMap().catch((err) => console.error("buildWorkMap failed", err));
          }
        }
      } else {
        broadcast();
      }
    } else if (msg.type === "frame") {
      const description = await describeFrame(msg.image, lastFrame);
      lastFrame = msg.image;
      if (description && description !== "NO_CHANGE") {
        console.log("[tandem] observed:", description);
        sessionEvents.push(description);
      }
      if (Date.now() - lastQuestionCheck > 15000 && sessionEvents.length > 0) {
        lastQuestionCheck = Date.now();
        maybeAskQuestion().catch((err) => console.error("question generation failed", err));
      }
    }
  });

  ws.on("close", () => clients.delete(ws));
});

function applyAction(name: string, args: any[]) {
  switch (name) {
    case "setRole":
      state = { ...state, role: args[0] };
      break;
    case "reset":
      state = {
        role: "expert",
        experiences: SEED_EXPERIENCES,
        tasks: SEED_TASKS,
        reflections: SEED_REFLECTIONS,
        questions: SEED_QUESTIONS,
        sessions: SEED_SESSIONS,
        session: freshSession(),
      };
      break;
    case "selectSource":
      state = { ...state, session: { ...state.session, sourceId: args[0] } };
      break;
    case "start":
      state = {
        ...state,
        session: {
          ...freshSession(),
          sourceId: state.session.sourceId,
          mic: state.session.mic,
          status: "observing",
          awaitingTaskContext: true,
          pendingPrompt: "What are you working on today? Just a sentence or two is enough.",
        },
      };
      break;
    case "pause":
      state = { ...state, session: { ...state.session, status: "paused" } };
      break;
    case "resume":
      state = { ...state, session: { ...state.session, status: "observing" } };
      break;
    case "stop":
      state = { ...state, session: { ...state.session, status: "stopped", mic: false } };
      buildWorkMap().catch((err) => console.error("buildWorkMap failed", err));
      break;
    case "toggleMic":
      state = { ...state, session: { ...state.session, mic: !state.session.mic } };
      break;
    case "clearPendingPrompt":
      state = { ...state, session: { ...state.session, pendingPrompt: null } };
      break;
    case "buildWorkMap":
      buildWorkMap().catch((err) => console.error("buildWorkMap failed", err));
      break;
    case "discardSession":
      state = { ...state, session: freshSession() };
      break;
    case "removeMoment":
      state = {
        ...state,
        session: { ...state.session, moments: state.session.moments.filter((m) => m.id !== args[0]) },
      };
      break;
    case "setQuestion":
      state = {
        ...state,
        questions: state.questions.map((q) => (q.id === args[0] ? { ...q, status: args[1] } : q)),
      };
      break;
    case "answerQuestion": {
      const [id, answer, confidence] = args;
      const q = state.questions.find((x) => x.id === id);
      if (!q) break;
      const inSession = state.session.status !== "inactive";
      state = {
        ...state,
        questions: state.questions.map((x) =>
          x.id === id ? { ...x, status: "answered", answer, confidence } : x
        ),
        session: inSession
          ? {
              ...state.session,
              moments: [
                ...state.session.moments,
                { id: uid(), observed: q.observed, prompt: q.prompt, answer, confidence },
              ],
            }
          : state.session,
      };
      break;
    }
    case "saveSessionAsExperience": {
      const [title] = args;
      const id = "e" + uid();
      const src = SOURCES.find((x) => x.id === state.session.sourceId);
      const m = state.session.moments;
      const exp: Experience = {
        id,
        title,
        domain: "Retention",
        author: "Maya Chen",
        createdAt: today(),
        situation: `Captured while working in "${src?.label ?? "selected content"}".`,
        context: "Simulated observation session. Review and add context before sharing.",
        decision:
          m.find((x) => /option|hold/i.test(x.prompt + x.observed))?.observed ??
          m[m.length - 1]?.observed ??
          "",
        observed: m.map((x) => x.observed),
        reasoning: m.map((x) => x.answer),
        inferences: [
          "Pre-authored example inference: the channel shift may matter more than price for newer cohorts. Not yet confirmed.",
        ],
        evidence: [src?.label ?? "Selected content"],
        alternatives: [],
        constraints: [],
        uncertainty: "Not yet specified.",
        confidence: m.find((x) => x.confidence)?.confidence ?? null,
        outcome: "Not yet known.",
        status: "Pending",
        concepts: ["Cohort analysis"],
        related: ["e1"],
        followUp: { expected: "To be defined", conditions: "To be defined", checkIn: "In 6 weeks" },
      } as Experience;
      const sess: PastSession = {
        id: uid(),
        title,
        app: src?.app ?? "",
        date: "Today",
        duration: `${Math.max(1, Math.round(state.session.elapsed / 60))} min`,
        moments: m.length,
      } as PastSession;
      state = {
        ...state,
        experiences: [exp, ...state.experiences],
        sessions: [sess, ...state.sessions],
        session: freshSession(),
      };
      break;
    }
    case "updateExperience":
      state = {
        ...state,
        experiences: state.experiences.map((e) => (e.id === args[0] ? { ...e, ...args[1] } : e)),
      };
      break;
    case "deleteExperience":
      state = { ...state, experiences: state.experiences.filter((e) => e.id !== args[0]) };
      break;
    case "saveAnalysis":
      state = {
        ...state,
        tasks: state.tasks.map((t) =>
          t.id === args[0] ? { ...t, analysis: args[1], savedAt: today() } : t
        ),
      };
      break;
    case "addReflection": {
      const r = args[0];
      state = {
        ...state,
        reflections: [{ ...r, id: uid(), createdAt: today() }, ...state.reflections],
        tasks: state.tasks.map((t) => (t.id === r.taskId ? { ...t, completed: true } : t)),
      };
      break;
    }
  }
}

setInterval(() => {
  if (state.session.status !== "observing") return;
  const elapsed = state.session.elapsed + 1;
  let { revealed } = state.session;
  let questions = state.questions;
  if (elapsed % 8 === 4 && revealed < QUESTION_BANK.length) {
    const src = SOURCES.find((x) => x.id === state.session.sourceId);
    questions = [
      { ...QUESTION_BANK[revealed]!, id: uid(), status: "active", source: src?.label ?? "Session" },
      ...questions,
    ];
    revealed += 1;
  }
  state = { ...state, questions, session: { ...state.session, elapsed, revealed } };
  broadcast();
}, 1000);

console.log("Tandem state server running on ws://localhost:8787");
