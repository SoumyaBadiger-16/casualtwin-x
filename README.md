# CausalTwin-X

CausalTwin-X is an interactive causal intelligence console for investigating industrial machine failures. Explore a simulated digital twin, inspect causal relationships, compare competing explanations, test interventions, and review evidence behind recommended actions.

## Judge demo

Start with the guided tour in the app, then follow the workflow:

1. **Data Center** — inspect telemetry quality and data readiness.
2. **Digital Twin** — explore machine signals, risk, and drift over time.
3. **Causal Graph** — inspect the learned causal structure and evidence.
4. **Incident Investigation** — compare candidate root causes.
5. **Experiment Lab** and **What-if Simulator** — test causal hypotheses and interventions.
6. **Action Optimizer** and **Evidence & Reports** — review recommended changes, costs, and supporting evidence.

The demo uses a deterministic local simulator and mock API, so it can run without backend credentials.

## Run locally

Requires Node.js 20.19+ or 22.12+.

```bash
npm ci
npm run dev
```

Open the local URL printed by Vite. To create a production build:

```bash
npm run build
npm run preview
```

## Deploy

The GitHub Actions workflow builds the app and publishes it to GitHub Pages. After the first successful deployment, the judges' link is:

**https://soumyaBadiger-16.github.io/casualtwin-x/**

If Pages has not been enabled for the repository, open **Settings → Pages** and set the build and deployment source to **GitHub Actions**. Subsequent pushes to `main` publish automatically.

## Project structure

- `src/modules/` — the eight interactive product areas
- `src/sim/` — deterministic simulation and causal analysis engine
- `src/services/` — API interface and local mock implementation
- `demo/` — presentation voiceover and recording plan

