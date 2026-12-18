# STACK — Symbolic Task Acquisition and Compositional Kernel

**A neuro-symbolic framework for LLM-driven robotic skill acquisition, persistent memory, and compositional task execution.**

STACK enables an LLM-powered robot to build a library of executable skills from interaction, retrieve them when needed, and compose them into increasingly complex behaviours. Instead of regenerating every action from scratch, the agent learns reusable programs through execution feedback and human correction.

Developed as an undergraduate Computer Science and Artificial Intelligence research project at the University of Nottingham Ningbo China, STACK was evaluated on a physical 5-DoF robotic arm across four levels of human–robot collaboration tasks.

**Level-4 task success: 91.7% with STACK vs. 50.0% with an API-only agent (+41.7 percentage points).**

## Motivation

LLMs can interpret natural-language instructions, but direct robotic control presents several challenges: repeated code generation, limited context windows, unreliable execution, and difficulty carrying knowledge from one task to the next.

STACK explores a complementary approach to end-to-end robot policies: use an LLM for high-level reasoning and symbolic programs for execution. Successful behaviours can be stored as inspectable JavaScript functions, rather than remaining implicit in a conversation history.

The objective is to make robotic agents more **reusable, interpretable and reliable** as task complexity increases.

## Key features

- **MCP heartbeat loop:** exposes robot primitives, documentation, code execution and skill management through a standardised tool interface.
- **Executable skill synthesis:** generates and executes JavaScript programs inside a managed Node.js runtime.
- **Persistent semantic memory:** indexes skill descriptions with MiniLM embeddings and ChromaDB, enabling retrieval across conversation resets.
- **Hierarchical skill composition:** dynamically injects previously saved skills into the execution environment so higher-level behaviours can build on lower-level functions.
- **Feedback-driven refinement:** uses execution logs, errors, perception and human feedback to revise generated code.
- **Multimodal robot interaction:** integrates RGB-D object detection, hand gestures and speech output through ROS 2.
- **Measurable evaluation:** records task success, prompt turns, token usage, tool calls, skill reuse and safety interventions.

## Architecture

STACK separates high-level inference, program execution and physical control. The skill library connects these layers by making accumulated experience available for future tasks.

```mermaid
flowchart TD
    U["Human instruction / corrective feedback"] --> L["LLM reasoning agent (GPT-4o)"]
    L --> M["MCP server (FastMCP)"]
    M --> R["Skill retrieval"]
    R <--> V["ChromaDB + MiniLM embeddings"]
    V -. "Indexes skill descriptions" .-> S["Persistent JavaScript skill library"]
    R --> M
    M --> J["Managed Node.js execution sandbox"]
    S -->|"Inject reusable functions"| J
    J --> P["Robot primitives + joint-limit checks"]
    P --> H["RoArm-M3 · 5-DoF robot"]
    H --> F["Execution logs / environmental feedback"]
    A["RGB-D vision / hand gestures / ROS 2"] --> P
    F --> J
    J --> M
    M --> L
    M -. "Save reusable skill" .-> S
```

*Conceptual architecture based on the dissertation; arrows indicate information flow rather than a literal repository layout.*

### The skill acquisition loop

1. A user provides a natural-language instruction.
2. The LLM retrieves relevant skills and primitive API documentation through MCP.
3. The agent generates a JavaScript program or composes existing functions.
4. The managed runtime executes the program via the robot's exposed primitives.
5. Execution logs and human feedback provide evidence for subsequent refinement.
6. A successful behaviour can be saved through MCP as a parameterised skill and added to semantic memory.
7. Future tasks retrieve and reuse that skill, including after the conversation context has been reset.

Unlike conventional retrieval-augmented generation that retrieves text for a response, STACK's memory retrieves **executable behaviours** that become available to the agent as reusable functions. This is program-level skill acquisition, not online fine-tuning of the LLM's weights.

### Core MCP capabilities

| Capability | Role |
|---|---|
| `get_primitive_docs` | Look up the available robot primitives and their interfaces. |
| `execute_code` | Run generated JavaScript in the managed execution environment. |
| `retrieve_relevant_skills` | Search the persistent skill library semantically. |
| `save_the_skill` | Persist reusable code and associated metadata. |
| Skill listing and deletion | Inspect or remove stored behaviours. |

The dissertation implementation stores generated skill code under `ckpt/skill/code/`. JSDoc metadata provides descriptions for semantic indexing, while the executable source remains the reference for each skill.

## Example: from primitive to compositional skill

An illustrative progression is:

| Level | What the agent learns | Example |
|---|---|---|
| L1 | Use individual API primitives | Query distance or toggle an LED |
| L2 | Combine primitives into functions | Blink an LED at a specified frequency |
| L3 | Integrate perception and feedback | Respond to a detected hand gesture |
| L4 | Compose multiple skills into a task | Receive an object and verify the outcome |

A skill acquired at one level becomes a building block for later levels. For example, a parameterised blinking function can be reused without regenerating the sequence of individual LED commands. The same principle extends to perception-aware and long-horizon tasks.

## Experimental results

The study compares two agent configurations on a physical RoArm-M3:

- **API-only baseline:** access to robot primitives and their documentation, without persistent high-level skills.
- **STACK:** access to the same primitives, augmented by skill storage, semantic retrieval and compositional reuse.

Each task is evaluated over three independent trials with environmental or parameter variation, using a maximum of eight prompting iterations per trial. The skill library is reset at the start of each independent trial to control cold-start conditions.

| Task level | API-only baseline | STACK |
|---|---:|---:|
| L1 — Primitive API | 100% | 100% |
| L2 — Function | 100% | 100% |
| L3 — Perception-driven action | 100% | ~89% |
| L4 — Long-horizon task | 50.0% | **91.7%** |

*Source: dissertation, Figure 7.1. L3 is rounded from the plotted result.*

### Findings

- **+41.7 percentage points** in L4 task success under the same eight-turn interaction budget.
- For complex tasks, skill reuse reduced prompt iterations and cumulative token usage relative to the baseline.
- The learned skills averaged approximately **30 lines of code and 1.38 parameters**, demonstrating a compact functional representation.
- The skill-compositional agent required fewer interventions and manual resets in the more complex scenarios evaluated.
- STACK did not outperform the baseline at every level: L3 exposed a hardware-initialisation issue during a perception-driven task.

The results suggest that persistent skill composition is particularly useful for long-horizon tasks, rather than universally improving every individual robot operation.

## Technology stack

| Layer | Technologies |
|---|---|
| Agent | GPT-4o, Model Context Protocol (MCP), FastMCP |
| Execution | Python, JavaScript, Node.js |
| Skill memory | ChromaDB, all-MiniLM-L6-v2, JSDoc metadata |
| Vision | YOLO-World, Intel RealSense D435 RGB-D camera |
| Human interaction | MediaPipe hand landmarks, gesture classification, speech output |
| Communication | ROS 2, TCP bridge |
| Hardware | RoArm-M3 5-DoF arm, Windows host, Apple Mac Mini M4 for perception |

## Getting started

Clone the repository:

```bash
git clone https://github.com/nideaspl/STACK.git
cd STACK
```

The research deployment uses a Python/FastMCP backend, a Node.js execution runtime, a persistent ChromaDB skill library, and an MCP-compatible LLM client. Hardware experiments additionally require the robot controller, perception modules and the ROS 2 communication bridge.

Before connecting the agent to a physical robot, configure the local hardware interface and applicable joint constraints and check that the perception and control components operate correctly.

> The exact installation, environment configuration and launch steps depend on the current repository and hardware setup. A hardware-free simulation mode is not assumed.

<!-- Maintainer: Add tested dependency installation commands, supported versions, configuration example, and the exact MCP server launch command here. Add a short demo GIF or video link above the Motivation section once its repository path is confirmed. -->

## Limitations and future work

STACK is a research prototype, not a production or safety-certified robot controller.

- Semantic retrieval introduces overhead for simple tasks where a direct API call is sufficient.
- The eight-turn budget constrains the conclusions to the evaluated interaction conditions.
- Incorrectly saved skills can propagate errors to later tasks; stronger validation before persistence is needed.
- Results were obtained on a single robot platform. Cross-embodiment transfer and larger-scale evaluation remain open research questions.
- Improved retrieval gating, skill verification and recovery from hardware failures are natural next steps.

## Research and attribution

**Xinyi Chen**  
BSc (Hons) Computer Science with Artificial Intelligence, University of Nottingham Ningbo China  
Supervisors: Dr Qian Zhang and Dr Heng Yu

This repository is based on the undergraduate dissertation *STACK: Symbolic Task Acquisition and Compositional Kernel* (2026). The approach draws inspiration from code-as-policies and agentic skill-learning research, including Voyager, while investigating persistent executable skill composition in physical human–robot collaboration.

The experimental figures are dissertation results, not a claim of a general-purpose or independently replicated robotics benchmark.
