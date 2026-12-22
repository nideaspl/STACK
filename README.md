# STACK

### Symbolic Task Acquisition and Compositional Kernel

**Learning reusable robot skills through language, execution feedback and persistent executable memory.**

[![Python](https://img.shields.io/badge/Python-Backend-3776AB?logo=python&logoColor=white)](https://www.python.org/)
[![JavaScript](https://img.shields.io/badge/JavaScript-Skill%20Runtime-F7DF1E?logo=javascript&logoColor=black)](https://nodejs.org/)
[![MCP](https://img.shields.io/badge/MCP-Agent%20Interface-555555)](https://modelcontextprotocol.io/)
[![Research](https://img.shields.io/badge/Status-Research%20Prototype-8A5A44)](#limitations-and-future-work)

**Undergraduate research · Computer Science with Artificial Intelligence · University of Nottingham Ningbo China · September 2025–2026**

STACK investigates how a language-model-driven robot can acquire executable skills from interaction, persist them beyond the conversation context, and compose them into more complex behaviours. It brings the idea of an accumulating skill library from agentic learning research into physical human–robot collaboration.

| Level-4 task success | API-only baseline | Absolute improvement |
| :---: | :---: | :---: |
| **91.7% (11/12)** | 50.0% (6/12) | **+41.7 percentage points** |

_Evaluated on a physical 5-DoF RoArm-M3 manipulator under an eight-prompt-iteration budget. See [experimental evaluation](#experimental-evaluation) for scope and evidence._

---

## Research motivation

A robot controlled by a language model can reason about natural-language instructions, but an agent that starts from primitive actions on every task repeatedly spends effort reconstructing behaviours it has already discovered.

**What if successful robot behaviours could become new, reusable tools?**

Inspired by the original [Voyager (2023)](https://arxiv.org/abs/2305.16291) skill-learning framework, STACK explores an alternative to regenerating every individual action:

- Represent acquired skills as readable, parameterised JavaScript functions.
- Use semantic retrieval to recall relevant behaviours across tasks and conversation resets.
- Execute programs through a dedicated robot interface and use the resulting feedback to refine them.
- Compose existing behaviours into more complex capabilities without updating the LLM's weights.

The conceptual design began in September 2025, and the framework was developed and evaluated on a physical robotic arm as part of an undergraduate final-year research project.

## System architecture

STACK separates high-level reasoning, executable skill representation and low-level robot control.

```mermaid
flowchart TD
    H["Human instruction / corrective feedback"] <--> A["GPT-4o agent<br/>Reasoning + tool selection"]
    A <--> M["FastMCP server"]
    M <--> V["Semantic retrieval<br/>MiniLM + ChromaDB"]
    V -. indexes .-> S["Persistent JS skill library"]
    M -->|"Save / update skills"| S
    M -->|"Execute generated program"| J["Node.js execution process"]
    S -->|"Inject reusable functions"| J
    J --> C["RobotClient<br/>Action and perception interfaces"]
    C <--> R["Python actuator + serial robot manager"]
    R <--> P["Physical RoArm-M3"]
    C <--> E["External perception / speech services"]
    J -->|"Execution logs + errors"| M
```

The diagram describes the logical research architecture. The public repository includes the core agent, execution, memory and robot-control components; parts of the experimental perception deployment are external to this repository.

### The skill acquisition loop

```mermaid
flowchart LR
    T["New task"] --> R["Retrieve relevant skills"]
    R --> G["Generate / compose program"]
    G --> X["Execute"]
    X --> F["Observe outcome"]
    F -->|"Revise with feedback"| G
    F -->|"Successful behaviour"| S["Persist skill"]
    S -. reusable in future tasks .-> R
```

1. The human describes a task.
2. The agent consults the robot's available primitives and retrieves relevant previously saved skills.
3. It writes a program or combines existing functions.
4. A Node.js subprocess executes the program through the robot client, returning logs and errors.
5. Execution evidence and human feedback guide iterative refinement.
6. The agent can save a successful behaviour as a named, reusable function.

This is **program-level skill acquisition**, rather than neural-network weight updates or reinforcement learning of a low-level motor policy.

## Key engineering contributions

| Component | Implementation |
| --- | --- |
| Agent orchestration | GPT-4o with MCP tool discovery, iterative reasoning and human feedback |
| Executable memory | JavaScript functions with descriptive metadata, stored as persistent files |
| Semantic search | Local all-MiniLM-L6-v2 embeddings and ChromaDB; returns up to three matching skills |
| Skill composition | Automatically loads stored functions into the execution context for reuse |
| Execution feedback | Captures subprocess output, errors and execution timeouts |
| Hardware integration | Python TCP actuator service, serial robot manager and JavaScript client |
| Experimental instrumentation | CSV logging for task outcomes, prompts, token usage, timing, tool calls, skill reuse and interventions |

### MCP tool interface

The main [skill-enabled server](mcp_skill_server.py) exposes:

| Tool | Purpose |
| --- | --- |
| `get_primitive_docs` | Generate the robot primitive API reference from the JavaScript client. |
| `execute_code` | Execute an asynchronous JavaScript program and return its output. |
| `retrieve_relevant_skills` | Retrieve relevant executable skill source by semantic similarity. |
| `save_the_skill` | Persist a named function and associated task description. |
| `list_skills` | Inspect the current skill library. |
| `delete_skill` | Remove a stored skill and its index entry. |

The active source of truth is `ckpt/skill/code/`. At server startup the skill manager synchronises its in-memory registry and vector index from the saved code files. The repository also contains archived skill-library snapshots from experimental tasks.

### From primitives to compositional skills

| Task level | Capability | Example |
| --- | --- | --- |
| L1 | Individual API primitive | Turn on an LED |
| L2 | Parameterised function | Blink an LED at a specified frequency |
| L3 | Perception-driven behaviour | Respond to a hand gesture or verify a grasp |
| L4 | Long-horizon skill composition | Receive an object with failure detection or log a human-guided motion sequence |

The agent can call earlier functions directly inside new programs, making them available as building blocks rather than merely recalling a natural-language description.

## Experimental evaluation

### Setup

The dissertation compares two agent configurations using the same physical robot and underlying action primitives:

- **API-only baseline:** [agent 04](experiment_logging_agent_04.py) with the [no-skill-reuse MCP server](mcp_skill_server_no_skill_reuse.py).
- **STACK:** [agent 05](experiment_logging_agent_05.py) with the [skill-enabled MCP server](mcp_skill_server.py).

The research tasks cover four complexity levels, with repeated trials and environmental or parameter variations. The evaluation uses a maximum of eight prompting iterations per trial. Independent experimental runs were designed to control cold-start skill-library conditions.

### Results

| Complexity level | API-only | STACK |
| --- | ---: | ---: |
| L1 — Primitive API | 100% | 100% |
| L2 — Function | 100% | 100% |
| L3 — Perception-driven action | 100% | ~89% |
| L4 — Long-horizon task | 50.0% | **91.7%** |

_These are the dissertation-reported results (Figure 7.1; L3 rounded). The public CSV logs contain some inconsistently labelled or repeated L3 entries, so the L3 value above is retained as the reported figure rather than treated as a cleaned-log reanalysis._

The principal L4 result is directly reproducible from the published trial records:

| Configuration | Successful L4 trials | Total L4 trials | Success rate |
| --- | ---: | ---: | ---: |
| API-only | 6 | 12 | 50.0% |
| STACK | 11 | 12 | 91.7% |

This represents a **41.7-percentage-point absolute improvement** for the most complex task category evaluated.

The dissertation also reports lower prompting effort and cumulative token usage for complex tasks with skill reuse, and acquired functions averaging approximately 30 lines of code and 1.38 parameters. The L3 failure highlights the importance of hardware initialisation and reliable perception, even when high-level reasoning and skill reuse are available.

These findings are specific to the tested tasks, robot and interaction budget; they do not establish general-purpose robot autonomy.

### Available research artefacts

- [STACK experiment logs](task_experiment_log_full.csv)
- [API-only baseline logs](task_experiment_log_no_skill_reuse.csv)
- [Skill library snapshots and executable functions](ckpt/skill/)
- [Agent prompts](agent/prompts/)

The logs include task names, success indicators, prompt history, timing, token usage, tool calls, saved and reused skills, human interventions and reset counts. Review trial labels and repeated records before conducting additional statistical analysis.

## Technology stack

| Layer | Technologies |
| --- | --- |
| Reasoning | GPT-4o, LangChain, MCP |
| Tool server | Python, FastMCP |
| Program execution | JavaScript, Node.js |
| Semantic memory | ChromaDB, all-MiniLM-L6-v2, JSDoc metadata |
| Robotics | RoArm-M3 5-DoF manipulator, Python serial and TCP communication |
| Experimental perception | Intel RealSense D435 RGB-D, YOLO-World, MediaPipe hand landmarks, ROS 2 |
| Human interaction | Natural-language instructions, gestures, execution feedback and speech output |
| Research evaluation | CSV trial logs and quantitative performance metrics |

## Repository structure

```text
STACK/
├── mcp_skill_server.py                # Skill-enabled MCP server
├── mcp_skill_server_no_skill_reuse.py # API-only comparison server
├── experiment_logging_agent_05.py     # STACK experimental agent
├── experiment_logging_agent_04.py     # Baseline experimental agent
├── robot_socket_client.js            # JS action/perception interfaces
├── actuator.py                       # Physical robot TCP service
├── actuator_mock.py                  # Mock actuator for interface testing
├── robot_manager.py                  # Low-level serial robot interface
├── agent/prompts/                    # Agent prompt variants
├── ckpt/skill/                       # Skill files and research snapshots
├── voyager/utils/                    # Supporting utilities
└── task_experiment_log*.csv           # Recorded experimental results
```

## Getting started

> **Research code:** The repository is not a turnkey deployment. The instructions below are based on the source entry points, not a freshly reproduced installation. Start with the mock actuator, use an isolated development environment, and review generated code before running it.

### 1. Prepare the development environment

Clone the repository and create a dedicated Python environment:

```bash
git clone https://github.com/nideaspl/STACK.git
cd STACK
python -m venv .venv
```

Activate the environment using your operating system's shell, then install the dependencies identified from the Python imports:

```bash
python -m pip install fastmcp mcp langchain-openai langchain-core langchain-huggingface langchain-chroma sentence-transformers chromadb python-dotenv pyserial
```

Install Node.js with support for the CommonJS subprocess invocation used by the server. Dependencies are not currently pinned, and compatibility across package versions has not been verified.

The skill server loads all-MiniLM-L6-v2 with `local_files_only=True`; make sure the expected embedding model is available in the local cache before launching it.

### 2. Configure the agent

The provided experiment drivers use a GPT-4o-compatible provider configured in their `ChatOpenAI` initialisation and read the credential from `DEEPROUTER_KEY`. Review and configure the provider endpoint for your own trusted account before use. Supply credentials via your local environment or a private secret store; never use or commit credentials from a public repository.

### 3. Start with the mock actuator

In an isolated test environment, launch:

```bash
python actuator_mock.py
```

This provides a mock robot state and action interface without commanding the physical arm. It is **not** a physics simulator and does not reproduce the external perception services.

Before loading the agent, examine the active JavaScript skill directory and review its contents. Stored functions may be injected into the execution process automatically.

### 4. Inspect or launch the MCP server

The skill server can be launched as a stdio MCP process:

```bash
python mcp_skill_server.py
```

For the full experiment driver, the agent starts this server as a subprocess automatically:

```bash
python experiment_logging_agent_05.py
```

For the API-only configuration, the corresponding entry point is:

```bash
python experiment_logging_agent_04.py
```

Keep the mock actuator running when testing the action interface. Full perception-dependent tasks require the original or compatible external perception services; they cannot be assumed to work with the mock actuator alone.

### 5. Physical hardware integration

The experimental hardware configuration depends on the local serial device, robot controller and perception deployment. The real actuator uses a configurable serial connection, and the JavaScript client uses separate action and perception endpoints.

Physical experiments require an appropriate workspace, verified joint/workspace limits, qualified supervision and independent emergency-stop capability. Validate the controller and each intended motion separately before allowing an agent to issue physical commands. The mock interface is the recommended starting point for reviewing software behaviour.

## Limitations and future work

- **Execution isolation:** The current Node.js runtime creates a temporary program and invokes a subprocess with a timeout. It is not a hardened security sandbox; generated code can access host resources subject to the process's permissions. Do not run untrusted programs or saved skills on a sensitive host.
- **Robot safety:** Software workspace and joint checks do not constitute a certified safety system. Physical deployment requires independent safeguards.
- **Skill reliability:** Saved functions may carry forward mistakes. Automated verification, dependency tracking and versioning are important future directions.
- **Retrieval overhead:** Simple tasks may not benefit from semantic retrieval. More selective retrieval could improve efficiency.
- **Generalisation:** The reported evaluation uses one physical robot platform and a limited set of tasks. Cross-embodiment transfer and larger-scale independent evaluation remain open.
- **Reproducibility:** The full perception stack and a pinned software environment are not supplied as a complete deployment package. The repository includes experiment artefacts and a mock action interface, but not a fully hardware-free reproduction of the original physical experiments.

## Research and attribution

**Xinyi Chen**  
BSc (Hons) Computer Science with Artificial Intelligence  
University of Nottingham Ningbo China

**Supervisors:** Dr Qian Zhang and Dr Heng Yu

STACK is based on the undergraduate dissertation *STACK: Symbolic Task Acquisition and Compositional Kernel* (2026), with conceptual work initiated in September 2025. It draws inspiration from the original Voyager framework and code-based agent skill acquisition, adapting those ideas to physical human–robot interaction.

**Related literature:** Wang et al., [Voyager: An Open-Ended Embodied Agent with Large Language Models](https://arxiv.org/abs/2305.16291) (2023).

---

**STACK** · Neuro-symbolic robotic skill learning · Research prototype · 2025–2026
