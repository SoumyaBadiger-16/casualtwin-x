# ⚙️ FixWize — Dynamic Causal Digital Twin AI

### Beyond Prediction. Discover the Cause. Fix What Matters.

FixWize (CausalTwin-X) is an interactive causal intelligence platform designed to investigate industrial machine failures, identify potential root causes, simulate interventions, and recommend evidence-backed corrective actions.

Unlike conventional predictive maintenance systems that focus on predicting failures, FixWize investigates why failures occur and evaluates which actions could prevent them.

**Don't just predict the failure. Change the outcome.**

## 🚀 Live Demo

[Launch FixWize — Interactive Application](https://soumyaBadiger-16.github.io/casualtwin-x/)

The application runs using a deterministic local simulator and mock API, without requiring backend credentials.

## 🎯 Problem Statement

Traditional predictive maintenance systems face several limitations:

- Predicting failures without identifying their root causes.
- Confusing statistical correlation with causal relationships.
- Recommending actions without evaluating their effectiveness.
- Limited transparency behind maintenance recommendations.
- Difficulty testing interventions without disrupting industrial operations.

FixWize addresses these challenges through causal intelligence, digital twin simulation, controlled experimentation, and intervention optimization.

## 💡 Proposed Solution

FixWize transforms industrial telemetry into actionable insights through an integrated decision-making workflow.

**Data → Monitoring → Causal Discovery → Root Cause Investigation → Experimentation → Intervention → Optimization → Verification**

The platform helps engineers answer five critical questions:

1. What is happening?
2. Why is it happening?
3. What happens if we change something?
4. What is the smallest effective intervention?
5. What evidence supports the recommendation?

## ✨ Key Features

| Module | Functionality |
|---|---|
| Data Center | Telemetry inspection, dataset management, sensor mapping and data quality analysis |
| Digital Twin | Virtual machine monitoring, failure-risk estimation, telemetry and regime drift visualization |
| Causal Graph | Interactive causal relationships, temporal dependencies and supporting evidence |
| Incident Investigation | Root cause hypotheses, correlation traps and competing explanations |
| Experiment Lab | Controlled virtual experiments and causal hypothesis validation |
| What-if Simulator | Counterfactual simulation and downstream intervention analysis |
| Action Optimizer | Cost-aware intervention recommendations under operational constraints |
| Evidence & Reports | Recommendation validation, supporting evidence and decision traceability |

## 🧠 AI and Causal Intelligence

FixWize combines multiple approaches to industrial decision intelligence:

- Causal inference
- Structural causal modelling
- Time-series analysis
- Predictive maintenance
- Counterfactual reasoning
- Root cause analysis
- Controlled experimentation
- Constrained optimization
- Explainable AI
- Evidence-driven decision support

### Correlation vs. Causation

A highly predictive sensor is not necessarily responsible for machine failure.

FixWize investigates this distinction by comparing competing causal explanations and testing interventions inside a simulated digital twin.

This helps distinguish potentially effective corrective actions from misleading correlations.

## 🏗️ System Architecture

```mermaid
flowchart TD
    A[Industrial Telemetry] --> B[Data Center]
    B --> C[Digital Twin]
    C --> D[Causal Analysis Engine]
    D --> E[Incident Investigation]
    E --> F[Experiment Lab]
    F --> G[What-if Simulator]
    G --> H[Action Optimizer]
    H --> I[Evidence and Reports]
    I --> J[Human Decision Support]
```

The architecture separates interactive product modules, simulation logic, causal analysis and API interfaces, supporting maintainability and future backend integration.

## 🛠️ Technology Stack

| Category | Technology |
|---|---|
| Development environment | Node.js |
| Build tool | Vite |
| Simulation | Deterministic local simulation engine |
| Intelligence | Causal analysis and counterfactual reasoning |
| API layer | Local mock API and service interfaces |
| Visualization | Interactive dashboards and causal graphs |
| Deployment | GitHub Pages |
| CI/CD | GitHub Actions |
| Version control | Git and GitHub |

## 📊 Industrial Applications

FixWize is designed around industrial machine monitoring, with potential applications in:

- Manufacturing and production plants
- Industrial pump monitoring
- Predictive equipment maintenance
- Energy and utility infrastructure
- HVAC and cooling systems
- Reliability engineering
- Industrial process optimization
- Smart factories and Industry 4.0

## 💰 Business and Operational Impact

FixWize aims to support:

- Reduced unnecessary maintenance interventions.
- Improved equipment reliability.
- Better root cause identification.
- Cost-effective operational decisions.
- Reduced potential unplanned downtime.
- Improved transparency and accountability.
- Safer intervention testing through virtual simulation.

Financial estimates and intervention outcomes generated by the prototype represent simulated scenarios rather than validated real-world plant savings.

## 🎥 Guided Demo Workflow

For hackathon judges, recruiters and developers:

1. Start the guided Judge Tour.
2. Explore telemetry and data quality in the Data Center.
3. Monitor equipment behaviour in the Digital Twin.
4. Inspect relationships in the Causal Graph.
5. Compare root cause hypotheses in Incident Investigation.
6. Validate hypotheses through the Experiment Lab.
7. Test interventions using the What-if Simulator.
8. Review optimized recommendations in the Action Optimizer.
9. Inspect supporting evidence in Evidence & Reports.

## 📁 Project Structure

```text
CausalTwin-X/
├── src/
│   ├── modules/
│   │   └── Eight interactive product areas
│   ├── sim/
│   │   └── Simulation and causal analysis engine
│   └── services/
│       └── API interfaces and local mock implementation
├── demo/
│   └── Voice-over and demonstration plan
└── README.md
```

## ⚡ Getting Started

### Prerequisites

- Node.js 20.19+ or 22.12+
- npm
- Git

### Installation

Clone the repository:

```bash
git clone https://github.com/soumyaBadiger-16/casualtwin-x.git
cd casualtwin-x
```

Install dependencies:

```bash
npm ci
```

Start the development server:

```bash
npm run dev
```

Open the local URL displayed in the terminal.

### Production Build

```bash
npm run build
```

Preview the production build:

```bash
npm run preview
```

## 🌐 Deployment

FixWize is deployed using GitHub Pages.

[Access the deployed application](https://soumyaBadiger-16.github.io/casualtwin-x/)

To enable deployment:

1. Open the GitHub repository settings.
2. Navigate to Pages.
3. Select GitHub Actions as the build and deployment source.
4. Push changes to the main branch.

Subsequent pushes trigger the configured deployment workflow.

## 🔒 Responsible AI and Transparency

FixWize emphasizes responsible industrial decision support through:

- Reproducible simulations.
- Evidence-backed recommendations.
- Explicit causal assumptions.
- Intervention testing before implementation.
- Transparent decision-making.
- Human review of recommended actions.

The current prototype operates in a simulated environment and does not directly control physical industrial equipment.

## 🔮 Future Roadmap

- Real-time industrial IoT integration
- MQTT and OPC-UA connectivity
- Production backend and persistent database
- Multi-asset digital twins
- Advanced causal discovery algorithms
- Real-world industrial dataset validation
- Cloud-native deployment
- Enterprise authentication and access control
- Industrial pilot testing

## 🏆 Hackathon Information

| Field | Details |
|---|---|
| Project | FixWize |
| Technical name | CausalTwin-X |
| Track | Artificial Intelligence |
| Project ID | SNH-AI-01 |
| Domain | Industrial AI and Intelligent Maintenance |
| Approach | Causal Digital Twin and Decision Intelligence |

## 👩‍💻 Developer

**Soumya Narayan Badiger**

Artificial Intelligence and Machine Learning

[GitHub Profile](https://github.com/soumyaBadiger-16) · [Live Project](https://soumyaBadiger-16.github.io/casualtwin-x/)

## ⭐ Conclusion

Traditional AI tells us what might go wrong.

FixWize investigates why it goes wrong, what needs to change, and whether that change could work.

Because the future of artificial intelligence is not just prediction.

**It is prevention.**

### FixWize — Beyond Prediction. Discover the Cause. Fix What Matters.
