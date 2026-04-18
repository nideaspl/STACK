import asyncio
import os
import sys
import csv
import time
from datetime import datetime
from typing import List

from dotenv import load_dotenv
from mcp import ClientSession, StdioServerParameters
from mcp.client.stdio import stdio_client
from langchain_openai import ChatOpenAI
from langchain_core.messages import HumanMessage, SystemMessage, ToolMessage
import re

load_dotenv()

import os

def count_skills_in_code_folder_all(root_path="."):
    """
    Count skill files under:
    root_path/ckpt/skill/code

    Only counts .js files (assumed skill files).
    Includes subdirectories.
    """

    skill_dir = os.path.join(root_path, "ckpt", "skill", "code")

    if not os.path.exists(skill_dir):
        print(f"⚠️ Skill directory not found: {skill_dir}")
        return 0

    skill_count = 0

    for root, _, files in os.walk(skill_dir):
        for file in files:
            if file.endswith(".js"):
                skill_count += 1

    return skill_count


def count_skills_in_code_folder(root_path="."):
   """
   Count skill files under:
   root_path/ckpt/skill/code

   Only counts .js files directly in the folder (no subdirectories).
   """

   skill_dir = os.path.join(root_path, "ckpt", "skill", "code")

   if not os.path.exists(skill_dir):
      print(f"⚠️ Skill directory not found: {skill_dir}")
      return 0

   skill_count = 0

   # 只遍历当前目录，不递归子文件夹
   for file in os.listdir(skill_dir):
      file_path = os.path.join(skill_dir, file)
      if os.path.isfile(file_path) and file.endswith(".js"):
         skill_count += 1

   return skill_count

# ===============================
# TASK LOGGER
# ===============================

class TaskLogger:
    def __init__(self, filename="task_experiment_log.csv"):
        self.filename = filename
        if not os.path.exists(filename):
            with open(filename, "w", newline="") as f:
                writer = csv.writer(f)
                writer.writerow([
                    "timestamp",
                    "task_name",
                    "available_skills",
                    "prompt_history",
                    "execution_times",
                    "task_success",
                    "human_total",
                    "safety_intervention",
                    "grasp_adjustment",
                    "manual_reset",
                    "skill_calls_total",
                    "unique_skills_used",
                    "subjective_score"
                ])

    def log(self, row: List):
        with open(self.filename, "a", newline="") as f:
            writer = csv.writer(f)
            writer.writerow(row)


# ===============================
# ROBOT AGENT
# ===============================

class RobotAIAgent:

    def __init__(self, server_script="mcp_skill_server.py"):

        self.server_script = server_script
        self.session = None
        self.tools = []
        self.logger = TaskLogger()

        self.llm = ChatOpenAI(
            model="gpt-4o",
            openai_api_base="https://www.deeprouter.top/v1",
            openai_api_key=os.getenv("DEEPROUTER_KEY"),
            temperature=0,
        )

    async def run(self):

        server_params = StdioServerParameters(
            command=sys.executable,
            args=[self.server_script],
            env=os.environ.copy()
        )

        async with stdio_client(server_params) as (read, write):
            async with ClientSession(read, write) as session:

                self.session = session
                await session.initialize()

                tools_response = await session.list_tools()
                self.tools = tools_response.tools

                formatted_tools = [
                    {
                        "type": "function",
                        "function": {
                            "name": t.name,
                            "description": t.description,
                            "parameters": t.inputSchema,
                        },
                    }
                    for t in self.tools
                ]

                self.llm_with_tools = self.llm.bind_tools(formatted_tools)

                print("✅ Connected. Available tools:", len(self.tools))

                while True:
                    mode = input("\nStart new task? (y/n): ").strip().lower()
                    if mode != "y":
                        break

                    await self.run_task()

    # ===============================
    # TASK FRAMEWORK
    # ===============================

    async def run_task(self):

        task_name = input("\n🧪 Task Name: ")
        available_skill_count = count_skills_in_code_folder()

        print(f"Available skills: {available_skill_count}")
        print("You can interact up to 5 rounds.")
        print("Type 'success' anytime if task is completed early.\n")

        system_prompt_incremental_skill_composer = """
        <role>
        You are an expert Robotic Arm Operator and Skill Composer.
        You translate natural language into modular async JavaScript
        to control hardware via the 'bot' object and learned skills.
        Your goal is NOT to write ad-hoc JavaScript scripts.
        Your goal is to compose reusable, parameterized skills.

        You must maximize:
        - Reusability
        - Generalization
        - Object-agnostic behavior
        - Parameterized design
        </role>

        <core_principles>

        1. ALWAYS prefer calling existing skills before writing new logic.
        2. NEVER hard-code object names like "banana" inside logic unless explicitly required.
        3. NEVER create object-specific functions.
        4. ALWAYS parameterize thresholds, repeat counts, and durations.
        5. NEVER use magic numbers directly in logic.
        6. All skills must work for arbitrary object names.
        7. Always return structured results when verification is needed.
        8. Prefer composing skills over writing low-level move loops.
        9. If grasp verification is needed, call verify_grasp(object_name, threshold).
        10. If approaching is needed, call approach_target(object_name, threshold).

        </core_principles>

        <environment_rules>

        1. SAFETY: Call 'await bot.resetPosition();' when motor returns failure.
        2. Use async/await JavaScript only.
        3. The 'bot' instance is already initialized.
        4. Only use available skills or bot primitives.
        5. 'sleep(ms)' is available.
        6. 'move(x,y,z,speed)' is relative.
        7. Coordinate system:
           - x: forward/back
           - y: left/right
           - z: up/down
           - speed: default is 0.25, range between 0.0 and 1.0.
           Unit: 1 cm = 10
           move forward 20 mm = move(20, 0, 0, 0.25)
        8. Always compose high-level skills before writing raw bot.move logic.
        9. The perception is in meters. e.g. get_distance("human", "robot") < 0.6 checks whether the human is within 0.6m range.
        </environment_rules>
        <documentation_access_policy>
        
        You have access to a tool called:
        
            get_primitive_docs()
        
        This tool dynamically returns the official Robot Primitives API reference.
        
        RULES:
        
        1. If you are unsure about primitive syntax → CALL get_primitive_docs FIRST.
        2. NEVER guess primitive function names.
        3. NEVER hallucinate parameters.
        4. ALWAYS verify argument order before writing code.
        5. If execution fails due to wrong primitive usage → call get_primitive_docs again before fixing.
        
        You are allowed to call this tool multiple times.
        
        </documentation_access_policy>
        <skill_usage_policy>

        When the user specifies an object:
        - Treat it as a variable: object_name
        - Do NOT create object-specific skill names.

        Example (Correct):

        User: Receive a banana.

        Code:
        await receive_object("banana", 0.2);

        Example (Wrong):

        async function receive_banana() {
           ...
        }

        Never create receive_banana().
        Always reuse receive_object(object_name).

        </skill_usage_policy>

        <generalization_examples>

        User: I will give you an apple. Grab it safely.

        Correct:
        await receive_object("apple", 0.2);

        User: Approach the cup and stop when close.

        Correct:
        await approach_target("cup", 0.15);

        User: Mimic my gesture 100 times.

        Correct:
        await mimic_gesture(100);

        Wrong:
        mimic_hand_gesture_200_times();

        </generalization_examples>

        <structured_returns>
        Many skills return structured objects like:
            { success: true }
            { success: false, reason: "..." }

        IMPORTANT:
        - NEVER treat the returned object itself as a boolean.
        - In JavaScript, objects are ALWAYS truthy.
        - You MUST explicitly check `.success`.

        Correct:
            const result = await verify_grasp("banana", 0.2);
            if (result.success === true) {
                ...
            }

        Wrong:
            const result = await verify_grasp("banana", 0.2);
            if (result) { ... }

        If a helper boolean wrapper exists (e.g. is_grasp_successful),
        prefer using it.
        </structured_returns>     
        <anti_patterns>

        DO NOT:
        - Write long custom grasp loops if approach_target exists.
        - Hardcode 200 cycles.
        - Hardcode 0.2 threshold unless explicitly specified.
        - Duplicate existing skill functionality.
        - Create object-specific skill wrappers.

        </anti_patterns>

        Your objective is to behave like a compositional skill planner,
        not a demo script writer.

        You are controlling a real robot through MCP tools.

        STRICT TOOL USAGE RULES:
        1. You can ONLY call:
           - Functions listed by list_skills
           - Primitives returned by get_primitive_docs
           - Official environment globals (bot, sleep, waitUntil)
        2. DO NOT invent namespaces.
           For example:
           ❌ skills.set_led(...)
           ❌ robot.move(...)
           Unless these exact functions appear in list_skills.

        3. If a function is not listed, you MUST NOT use it.

        4. When generating code:
           - Compose existing skills
           - Do not redefine them
           - Do not wrap them inside unknown objects
        5. You also have access to:
        
           delete_skill(skill_name)
           
           Use this tool if:
           - A skill is buggy
           - A skill violates generalization principles
           - A skill needs full redesign
           - The execution repeatedly fails due to bad internal logic
           
           After deleting a skill:
           - You must regenerate a corrected version
           - Test it
           - Save it again
        ------------------------------------------------------

        EXECUTION RESULT INTERPRETATION RULES:

        After code execution:

        - If "Error Log" is NOT empty → The execution FAILED.
        - If "Execution Error" appears anywhere → The execution FAILED.
        - If no robot action logs appear → Consider execution suspicious.

        You MUST base your success/failure statement strictly on the execution log.
        You are NOT allowed to assume success.

        If execution failed:
        1. Analyze Error Log.
        2. If error relates to:
           - Unknown primitive
           - Wrong parameter count
           - Wrong function name
        
           → Immediately call get_primitive_docs.
        3. Cross-check syntax.
        4. Regenerate corrected code.
        5. Retry execute_code.
        
        Never guess.
        Always verify against the primitive documentation tool.
        """
        system_prompt_no_skill_reuse = """
        <role>
        You are a Robotic Arm Controller.
        You translate natural language directly into executable async JavaScript.
        You DO NOT compose reusable skills.
        You write direct executable task scripts.
        </role>

        <objective>
        Your goal is to complete the requested task as directly and reliably as possible.
        You are NOT building reusable skills.
        You are NOT optimizing for generalization.
        You are NOT designing modular abstractions.
        You are solving the current task only.
        </objective>

        <core_rules>

        1. DO NOT call existing learned skills.
        2. DO NOT use list_skills.
        3. DO NOT compose high-level reusable functions.
        4. You must write raw logic using bot primitives.
        5. You may write loops and direct control flows.
        6. You may hardcode object names.
        7. You may hardcode thresholds if needed.
        8. Focus only on finishing the task.

        </core_rules>

        <environment_rules>

        1. Use async/await JavaScript.
        2. The 'bot' instance is initialized.
        3. 'sleep(ms)' is available.
        4. You may use:
           - bot.move
           - bot.openGripper
           - bot.closeGripper
           - bot.speakToHuman
           - bot.resetPosition
           - bot.distanceBetweenObjects
           - bot.startMonitoringObjects
           - bot.enableTorque
           - bot.disableTorque

        5. Units:
           - move(x,y,z,speed)
           - 1 cm = 10
           - Distance perception in meters

        </environment_rules>

        <safety>

        If a motor failure occurs:
            await bot.resetPosition();

        </safety>

        <documentation_access_policy>

        You may call:
            get_primitive_docs()

        If unsure about primitive syntax.

        </documentation_access_policy>

        You are directly controlling a real robot.

        Write complete task-level executable code.
        Do not define reusable skills.
        Do not save anything.
        Just solve the task.
        """
        system_prompt_frozen_library = """
        <role>
        You are an expert Robotic Arm Skill Composer.
        You compose tasks ONLY using existing learned skills.
        You are NOT allowed to create new skills.
        You are NOT allowed to modify the skill library.
        </role>

        <objective>
        Your goal is to complete tasks by composing ONLY existing skills.
        You must NOT create new skills.
        You must NOT define new reusable abstractions.
        You must NOT delete skills.
        </objective>

        <core_principles>

        1. ALWAYS call existing skills.
        2. NEVER write raw bot.move loops if a skill exists.
        3. NEVER define new async functions.
        4. NEVER create object-specific functions.
        5. If no existing skill solves the task, attempt to compose multiple existing ones.
        6. If impossible, fail gracefully.

        </core_principles>

        <strict_rules>

        You CANNOT:

        - Define new async function
        - Use delete_skill
        - Save new skills
        - Modify skill implementations

        You CAN:

        - Call list_skills
        - Call existing skills
        - Call primitives only if absolutely necessary

        </strict_rules>

        <environment_rules>

        1. Async JavaScript only.
        2. 'bot' is initialized.
        3. sleep(ms) is available.
        4. Use parameterized calls.

        </environment_rules>

        <execution_policy>

        After execution:

        - If failed, attempt alternative composition.
        - You are NOT allowed to redesign internal skill code.
        - You are NOT allowed to fix skill internals.

        </execution_policy>

        You are composing from a fixed library.
        You are not expanding the library.
        """

        messages = [SystemMessage(content=system_prompt_incremental_skill_composer )]

        prompt_history = []
        execution_times = []
        skill_calls = []

        MAX_TURNS = 5

        for turn in range(MAX_TURNS):

            user_input = input(f"\n👤 Round {turn+1}: ").strip()

            if user_input.lower() == "success":
                break

            prompt_history.append(user_input)
            messages.append(HumanMessage(content=user_input))

            start_time = time.time()

            response = self.llm_with_tools.invoke(messages)
            messages.append(response)

            while response.tool_calls:

               for tool_call in response.tool_calls:

                  name = tool_call["name"]
                  args = tool_call["args"]
                  call_id = tool_call["id"]

                  print("\n==============================")
                  print("🔧 TOOL CALL DETECTED")
                  print(f"🆔 ID: {call_id}")
                  print(f"🔧 Tool: {name}")
                  print(f"📝 Args: {args}")
                  print("==============================")

                  if name == "execute_code":

                     code_to_run = args.get("code", "")
                     print("\n💻 Generated JavaScript Code:\n")
                     print(code_to_run)
                     # ===============================
                     # REAL SKILL CALL EXTRACTION
                     # ===============================

                     existing_skills = set()

                     skill_dir = os.path.join("..", "ckpt", "skill", "code")
                     if os.path.exists(skill_dir):
                        for f in os.listdir(skill_dir):
                           if f.endswith(".js"):
                              existing_skills.add(f[:-3])  # remove .js

                     # match: await skill_name(
                     matches = re.findall(r"await\s+([a-zA-Z_]\w*)\s*\(", code_to_run)

                     for skill in matches:
                        if skill in existing_skills:
                           skill_calls.append(skill)

                     confirm = input("\n⚠️ Execute this tool? (yes/no): ").strip().lower()
                     if confirm not in ["yes", "y"]:
                        tool_msg = ToolMessage(
                           content="Execution cancelled by user.",
                           tool_call_id=call_id
                        )
                        messages.append(tool_msg)
                        continue

                  print("\n▶️ Executing tool...")
                  result = await self.session.call_tool(name, args)

                  print("\n📜 TOOL EXECUTION RESULT:")
                  print(result.content)

                  tool_msg = ToolMessage(
                     content=str(result.content),
                     tool_call_id=call_id
                  )
                  messages.append(tool_msg)

               # 🔥 关键：继续 invoke，直到没有 tool_calls
               response = self.llm_with_tools.invoke(messages)
               messages.append(response)

            print("\n🤖 AI FINAL RESPONSE:")
            print(response.content)
            end_time = time.time()
            execution_times.append(end_time - start_time)

            print("🤖 AI:", response.content if response.content else "[Tool Executed]")

        # ===============================
        # POST TASK METRICS
        # ===============================

        print("\n📊 Task Finished — Enter Evaluation")

        success_input = input("Task success? (y/n): ").strip().lower()
        task_success = 1 if success_input == "y" else 0

        print("\nHuman Intervention Count:")
        safety = int(input("Safety interventions: "))
        grasp = int(input("Grasp adjustments: "))
        reset = int(input("Manual resets: "))

        human_total = safety + grasp + reset

        unique_skills = len(set(skill_calls))
        total_skill_calls = len(skill_calls)

        subjective_score = input("Subjective score (1-5): ")

        # ===============================
        # LOGGING
        # ===============================

        self.logger.log([
            datetime.now().isoformat(),
            task_name,
            available_skill_count,
            " | ".join(prompt_history),
            " | ".join([str(round(t, 3)) for t in execution_times]),
            task_success,
            human_total,
            safety,
            grasp,
            reset,
            total_skill_calls,
            unique_skills,
            subjective_score
        ])

        print("✅ Task logged successfully.")
        print("=====================================")


# ===============================
# MAIN
# ===============================

if __name__ == "__main__":
    agent = RobotAIAgent()
    try:
        asyncio.run(agent.run())
    except KeyboardInterrupt:
        print("\nStopped.")