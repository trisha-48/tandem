# Tandem Insights

# Tandem — Experience, shared. Judgment, developed.

Build a polished, desktop-first web application called **Tandem**, an AI-powered experiential mentorship platform that captures the reasoning behind professional decisions and helps people develop independent judgment through the experiences of others.

**Tagline:** Experience, shared. Judgment, developed.

## 1. Product vision

Tandem addresses a fundamental problem in professional learning: people often learn *what* to do, but struggle to understand *why* experienced professionals make particular decisions.

Traditional training platforms, screen recordings, documentation and chatbots can explain processes, but often fail to capture the tacit judgment behind them: how professionals interpret ambiguous evidence, identify what matters, weigh alternatives, recognize uncertainty, decide when to investigate further and adapt to changing circumstances.

Tandem helps capture this contextual expertise while an experienced professional works naturally, then makes those experiences available to a junior who is independently solving a different but relevant problem.

The core principle is that **experience should inform judgment, not replace it**. An expert's previous decision is a contextual precedent, not a universal rule. A junior should be encouraged to question, adapt, disagree with and improve upon prior reasoning when circumstances differ.

Tandem should feel like a thoughtful professional mentorship environment—not a generic AI chatbot, screen recorder, task manager or corporate training dashboard.

## 2. Core user experience

The prototype should demonstrate two connected workflows:

### Expert workflow

An experienced professional works naturally in their chosen application. Tandem observes explicitly selected content, identifies potentially meaningful decisions or moments, and asks contextual questions to understand the reasoning behind them.

The expert can answer questions, defer them or dismiss them. Their explanations become structured experiences that can be reviewed, refined and eventually shared with a junior.

### Junior workflow

A junior independently works through a new case or task. Tandem helps them discover relevant expert experiences when appropriate, understand the context and rationale behind previous decisions, and reflect on how those experiences apply—or do not apply—to the current situation.

The junior should not be shown the expert's answer before having an opportunity to reason independently.

### The central learning loop

1. An expert encounters a meaningful situation and makes a decision.
2. Tandem captures relevant context and asks the expert why they made that decision.
3. The expert confirms, corrects or adds nuance to the captured reasoning.
4. Tandem stores the experience with its context, evidence, confidence and validation status.
5. A junior encounters a related but distinct situation and attempts it independently.
6. Tandem surfaces relevant precedents when useful, explains similarities and differences, and encourages reflection.
7. The junior records their reasoning and can agree, disagree or explain why a different decision is appropriate.
8. The expert can later review outcomes and refine the experience.

The prototype should make this loop understandable through its interface and mock data, even though real AI processing and persistent storage are not yet implemented.

## 3. User profiles and role-based navigation

Create two distinct mock user profiles:

* **Maya Chen — Expert:** An experienced professional who captures, reviews and validates experiences.
* **Arjun Mehta — Junior:** A developing professional who independently solves tasks, explores expert precedents and reflects on decisions.

These are fictional demo identities. They should have different profile avatars or initials, activity histories and role-specific dashboards.

Place the active user's profile in a consistent location in the application header. Clicking the profile opens a menu that displays the user's identity and selected role, and allows switching to the other mock profile.

Switching profiles should change the active identity, dashboard, navigation and relevant workflow. It should not merely change a role label. Keep the shared experience library coherent between both profiles so that an experience captured and reviewed by Maya can later be explored by Arjun.

For this prototype, simulate profile switching and state locally. Do not build authentication, registration, complex account management or backend permissions.

### Expert navigation

**Overview**
A personal dashboard containing:

* Recent observation sessions
* Captured experiences
* Unanswered contextual questions
* Experiences awaiting validation
* Recent follow-up updates
* A prominent “Start observing” action

Use meaningful sample data and status indicators to make the dashboard feel active without overcrowding it.

**Observe**
A workspace for the expert to explicitly select and observe a screen or application.

Include:

* A selected-window or selected-tab placeholder
* A visible preview area for the content being observed
* Clear observation status: inactive, observing, paused or stopped
* Microphone status and controls
* Contextual questions with Answer, Later and Dismiss actions
* A reviewable list of captured moments and explanations
* Clear Pause, Resume and Stop controls
* A prominent privacy and consent indicator

Design this workspace so it can later connect to a separate, compact, movable, always-on-top desktop companion implemented using Electron. For now, simulate the observation experience with mock content and interactions.

**Experiences**
A searchable, filterable library of captured professional experiences.

Each experience should present:

* Situation and relevant context
* What decision was made
* What was observed
* Expert-confirmed reasoning
* Evidence considered
* Alternatives considered, when available
* Constraints, assumptions and uncertainty
* Confidence, if provided
* Outcome and validation status
* Related experiences

Distinguish observed facts from expert-confirmed explanations and AI-generated inferences. Allow the expert to review and edit mock experiences and their status.

Include a simple, visually engaging Work Map that connects related experiences, decisions and concepts. Keep the map readable and useful rather than making it a complex technical graph.

**Follow-ups**
A dedicated space for experiences whose outcomes are not yet known or validated.

Include:

* Pending decisions
* Expected outcomes and conditions
* Scheduled check-ins
* Reported outcomes
* Expert reflections
* Updated or refined lessons

Show clear statuses such as Pending, Reviewed and Refined. An experience should not be presented as a proven lesson simply because a decision was made.

### Junior navigation

**Overview**
A personal dashboard containing:

* Active tasks
* Recent learning sessions
* Relevant experiences explored
* Recent decisions and reflections
* Suggested next actions

Avoid numerical performance scores, leaderboards or competitive rankings.

**My Tasks**
A case-based workspace where the junior independently investigates a new situation and records:

* Their observations
* Relevant evidence
* Their interpretation
* Possible alternatives
* Their decision and rationale
* Uncertainties or information they would investigate further

Do not reveal the expert's answer or complete reasoning before the junior has had an opportunity to think independently.

Provide a way for the junior to request or explore relevant experiences after recording an initial analysis.

**Explore Experiences**
A searchable library of expert experiences relevant to the junior's tasks.

For each experience, show:

* The original situation
* The expert's decision
* Expert-confirmed reasoning
* Supporting evidence, where available
* Constraints and limitations
* Similarities to the junior's current situation
* Important contextual differences
* Validation status

Make it clear that a similar situation does not necessarily require the same decision. Encourage the junior to consider whether the precedent applies before adopting it.

**My Reflections**
A personal learning journal where the junior can record:

* Their original decision and reasoning
* Which precedents they considered
* Where they agreed or disagreed with an expert
* What was different about their situation
* What they learned
* What they would do differently next time

The interface should support reflection and independent development rather than grading the junior against an expert's answer.

## 4. Shared experience memory

Both profiles should interact with the same underlying mock experience library.

An expert can capture, review, edit and validate experiences. A junior can explore and reflect on relevant experiences. Changes to a shared mock experience should be reflected in both role views.

Each experience should preserve its provenance. Use distinct labels or visual treatments for:

* **Observed:** Information visible in the selected screen or provided context.
* **Expert-confirmed:** Reasoning or details explicitly confirmed by the expert.
* **AI inference:** A possible interpretation generated by AI, not yet confirmed.
* **Pending:** An outcome or claim awaiting follow-up.
* **Reviewed:** An experience that has been revisited.
* **Refined:** An experience updated based on additional information or reflection.

Never portray an AI-generated interpretation as an expert-confirmed fact. Do not automatically treat a past decision as correct, generalize a single outcome into a universal rule, or assume that an observed correlation proves causation.

## 5. Contextual question experience

Contextual questions are one of Tandem's defining features.

Design question cards that ask about the reasoning behind a meaningful moment rather than simply describing an action.

Examples:

* “What made you investigate this metric instead of the others?”
* “What were you expecting to find here?”
* “What evidence would have changed your decision?”
* “Were there other options you considered?”
* “What would make this approach unsuitable in a different situation?”
* “How confident are you in this conclusion?”
* “Is this something you have validated, or is it still an assumption?”

Questions should feel concise, relevant, thoughtful and respectful of the expert's workflow. Avoid generic questions that interrupt work without adding value.

In the prototype, use realistic, pre-authored contextual questions. Structure the UI so that AI-generated questions can be connected later.

Questions should support three primary actions:

* **Answer:** Open an inline or expanded response interface.
* **Later:** Defer the question without losing it.
* **Dismiss:** Remove the question from the active queue.

Do not assume that an expert is ready to answer simply because they stop moving their mouse or pause typing. If readiness cues are introduced in a future version, use them only to help time a suggestion, never to infer a person's mental state. Keep the expert in control of when questions appear and when they are answered.

## 6. Desktop companion concept

Tandem will eventually have a separate desktop companion window that can remain visible while a professional works in applications such as spreadsheets, presentations and browsers.

Design the companion as a compact, elegant and movable panel, with the ability to expand when more detail is needed.

For the Expert, it should show:

* Whether observation is active
* Which selected content is being observed
* Microphone status
* Contextual questions
* Answer, Later and Dismiss actions
* Pause, Resume and Stop controls

For the Junior, it should support:

* Relevant contextual precedents
* Short reflection prompts
* A way to open the full experience or task in the main application

The companion should not look like a generic chatbot. It should feel like a quiet, helpful presence that does not compete with the user's primary work.

For this web prototype, represent the companion visually within the interface. It will be implemented separately as an Electron window later.

## 7. Privacy, transparency and user control

Privacy is a core product principle, not an optional settings page.

Make user control visible throughout the observation workflow:

* Observation must be explicitly initiated by the user.
* The interface should clearly show which content is selected for observation.
* Provide an actual content-preview area, not a misleading representation of what is being shared.
* Clearly show whether screen observation and microphone input are active.
* Include accessible Pause, Resume and Stop controls.
* Make it easy to review, correct and delete captured experiences.
* Avoid implying that the application monitors every desktop application or continuously records everything.
* Do not present a screen observation placeholder as a real capture integration.

The prototype should use mock data and simulated observation interactions. Do not request real screen access, record audio, silently monitor applications or send actual captured data to external services.

## 8. Visual identity and design language

Tandem should feel **warm, human, editorial, intellectual, thoughtful and professionally credible**.

It should combine the clarity of a modern enterprise application with the character of a considered journal or professional knowledge library.

### Palette

Use a warm, restrained palette:

* Warm ivory and soft off-white for primary backgrounds
* Charcoal or deep warm grey for primary text
* Muted sage and forest green for selected states and natural accents
* Subtle warm secondary accents for highlights and status indicators
* Soft neutral borders and understated surfaces

Avoid excessive saturation, high-contrast neon colours, flashy gradients and futuristic AI aesthetics.

### Typography

Use refined, highly legible typography. Pair a distinctive but restrained heading style with a clean interface font for body text and controls. Establish a clear hierarchy through size, weight, spacing and line length.

### Components

Use:

* Calm, well-spaced layouts
* Elegant cards with subtle borders
* Thoughtful empty states
* Clear, restrained status indicators
* Simple line icons
* Carefully designed forms and question cards
* Subtle, purposeful transitions
* Consistent navigation and profile controls

Avoid:

* Generic AI dashboard templates
* Excessive rounded cards everywhere
* Decorative charts that do not convey meaningful information
* Unnecessary animations
* Robot mascots or glowing AI imagery
* Overloaded sidebars and cluttered dashboards

The application should feel coherent and intentionally designed across both roles. Use the same brand identity, shared component system and interaction patterns, while giving each role a clear purpose.

## 9. Prototype interactions and mock data

Create a functional frontend prototype using realistic mock data. Make the major navigation and interaction elements work, including:

* Switching between Maya Chen and Arjun Mehta through the profile menu
* Updating navigation and dashboard based on the selected profile
* Navigating between all role-specific sections
* Starting, pausing, resuming and stopping a simulated observation session
* Showing and dismissing contextual question cards
* Answering a question through a response form
* Saving a mock experience to the shared library
* Searching and filtering experiences
* Opening an experience's details
* Editing or reviewing an experience
* Updating a mock follow-up or validation status
* Creating and saving a junior task analysis
* Recording a junior reflection
* Exploring a relevant precedent from a task

Provide a small but coherent set of fictional experiences and tasks so the full expert-to-junior journey can be demonstrated. Use realistic professional scenarios, but keep the product industry-agnostic and the sample content replaceable.

All mock actions should provide clear visual feedback. Keep local prototype state coherent as the user navigates and switches profiles. Where practical, use local state or browser-local persistence, but do not build a complex backend.

## 10. Technical scope

Build a polished, responsive, desktop-first web frontend that can later be incorporated into an Electron desktop application.

Use a maintainable component-based architecture and reusable design components. Prioritize clean structure and reliable navigation over unnecessary technical complexity.

For this phase:

* Build the UI and simulated interactions only.
* Do not implement authentication.
* Do not implement real screen capture or microphone recording.
* Do not integrate external AI APIs.
* Do not implement a production database or complex backend.
* Do not claim that mock AI outputs are generated by a real model.
* Keep the architecture clear enough to add an Electron wrapper, contextual question generation, voice interaction and persistent experience memory later.

Design with future integration in mind, but do not overengineer the prototype.

## 11. Demo narrative

The interface should support a clear demonstration of the following story:

An experienced professional, Maya, works through a situation and records the rationale behind a meaningful decision. Tandem helps her turn that moment into a contextual experience, preserving what she observed, what she thought, what remains uncertain and what should be revisited later.

The demo then switches to Arjun, a junior facing a related but different task. Arjun first forms an independent interpretation and records a decision. Tandem then makes a relevant expert experience available, showing both what is similar and what is different. Arjun reflects on whether the precedent applies and records their own reasoning.

The product should make visible that Tandem is not transferring an answer; it is helping transfer the context and reasoning that support better independent judgment.

## 12. Overall instruction

Prioritize a coherent, beautiful, usable application over a large collection of incomplete features. Make the Expert-to-Junior knowledge-transfer loop the centre of the experience. The result should feel like a credible early-stage product that could be shown to judges, professionals and potential users—not a static landing page or a generic dashboard.

Start by building the complete frontend experience with the mock profiles, role-specific navigation, shared sample experiences and working prototype interactions described above.

This project was built with [Lovable](https://lovable.dev).

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/938438e4-0456-4edd-aa69-4edd48fe6b9b).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
