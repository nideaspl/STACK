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
import sys
import os
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from agent import PROMPTS
load_dotenv()


# ===============================
# SKILL COUNTING
# ===============================

def count_skills_in_code_folder(root_path="."):
    skill_dir = os.path.join(root_path, "ckpt", "skill", "code")

    if not os.path.exists(skill_dir):
        print(f"⚠️ Skill directory not found: {skill_dir}")
        return 0

    skill_count = 0
    for file in os.listdir(skill_dir):
        file_path = os.path.join(skill_dir, file)
        if os.path.isfile(file_path) and file.endswith(".js"):
            skill_count += 1

    return skill_count


# ===============================
# TASK LOGGER
# ===============================
#     def __init__(self, filename="task_experiment_log_no_skill_reuse.csv"):

class TaskLogger:
    def __init__(self, filename="task_experiment_log_full.csv"):
        self.filename = filename
        if not os.path.exists(filename):
            with open(filename, "w", newline="") as f:
                writer = csv.writer(f)
                writer.writerow([
                    "timestamp",
                    "task_name",
                    "available_skills",
                    "prompt_turns",
                    "prompt_history",
                    "execution_times",

                    # token usage
                    "prompt_tokens",
                    "completion_tokens",
                    "total_tokens",

                    # tool usage
                    "tool_calls_total",
                    "execute_code_count",
                    "save_the_skill_count",
                    "delete_skill_count",
                    "get_primitive_docs_count",
                    "retrieve_relevant_skills_count",
                    "list_skills_count",

                    # skill reuse
                    "skill_calls_total",
                    "unique_skills_used",

                    # saved skills info
                    "saved_skills",

                    # human metrics
                    "task_success",
                    "human_total",
                    "safety_intervention",
                    "manual_reset",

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
        print("You can interact up to 8 rounds.")
        print("Type 'success' anytime if task is completed early.\n")

        # 然后在 run_task 方法中替换原来的三个 system_prompt 变量：
        incremental_skill_composer = PROMPTS['incremental_skill_composer']
        api_only = PROMPTS['api_only']
        no_generalization = PROMPTS['no_generalization']

        messages = [SystemMessage(content=incremental_skill_composer)]

        prompt_history = []
        execution_times = []
        skill_calls = []

        # ===============================
        # METRIC COUNTERS
        # ===============================

        prompt_turns = 0

        prompt_tokens_total = 0
        completion_tokens_total = 0
        total_tokens_total = 0

        tool_calls_total = 0
        execute_code_count = 0
        save_the_skill_count = 0
        delete_skill_count = 0
        get_primitive_docs_count = 0
        retrieve_relevant_skills_count = 0
        list_skills_count = 0

        saved_skills_log = []

        MAX_TURNS = 20

        for turn in range(MAX_TURNS):

            user_input = input(f"\n👤 Round {turn+1}: ").strip()

            if user_input.lower() == "success":
                break

            prompt_turns += 1
            prompt_history.append(user_input)
            messages.append(HumanMessage(content=user_input))

            start_time = time.time()

            response = await self.llm_with_tools.ainvoke(messages)
            messages.append(response)

            # token usage
            if hasattr(response, "response_metadata"):
                usage = response.response_metadata.get("token_usage", {})
                prompt_tokens_total += usage.get("prompt_tokens", 0)
                completion_tokens_total += usage.get("completion_tokens", 0)
                total_tokens_total += usage.get("total_tokens", 0)

            while response.tool_calls:

                for tool_call in response.tool_calls:

                    tool_calls_total += 1

                    name = tool_call["name"]
                    args = tool_call["args"]
                    call_id = tool_call["id"]

                    print(f"\n🔧 TOOL CALL: {name}")

                    # tool counters
                    if name == "execute_code":
                        execute_code_count += 1

                        code_to_run = args.get("code", "")
                        print("\n💻 Generated JS Code:\n", code_to_run)

                        existing_skills = set()
                        skill_dir = os.path.join(".", "ckpt", "skill", "code")
                        if os.path.exists(skill_dir):
                            for f in os.listdir(skill_dir):
                                if f.endswith(".js"):
                                    existing_skills.add(f[:-3])

                        matches = re.findall(r"await\s+([a-zA-Z_]\w*)\s*\(", code_to_run)

                        for skill in matches:
                            if skill in existing_skills:
                                skill_calls.append(skill)

                        confirm = input("⚠️ Execute? (yes/no): ").strip().lower()
                        if confirm not in ["yes", "y"]:
                            messages.append(
                                ToolMessage(
                                    content="Execution cancelled by user.",
                                    tool_call_id=call_id
                                )
                            )
                            continue

                    elif name == "save_the_skill":
                        save_the_skill_count += 1
                        skill_name = args.get("program_name", "unknown")
                        timestamp = datetime.now().isoformat()
                        saved_skills_log.append(f"{skill_name}@{timestamp}")

                    elif name == "delete_skill":
                        delete_skill_count += 1

                    elif name == "get_primitive_docs":
                        get_primitive_docs_count += 1

                    elif name == "retrieve_relevant_skills":
                        retrieve_relevant_skills_count += 1

                    elif name == "list_skills":
                        list_skills_count += 1

                    # ===============================
                    # TOOL EXECUTION
                    # ===============================

                    MAX_TOOL_OUTPUT_CHARS = 10000

                    result = await self.session.call_tool(name, args)
                    tool_output = str(result.content)

                    print("\n📜 TOOL RESULT (raw length):", len(tool_output))

                    # 终端显示前1000字符，避免刷屏
                    print(tool_output[:10000])
                    if len(tool_output) > 10000:
                       print("... (truncated for terminal display)")

                    # ===============================
                    # TOKEN SAFE RETURN TO LLM
                    # ===============================

                    if len(tool_output) > MAX_TOOL_OUTPUT_CHARS:
                       print("⚠️ Tool output exceeds limit. Returning last 10000 characters to LLM.")

                       truncated_output = tool_output[-MAX_TOOL_OUTPUT_CHARS:]

                       safe_content = f"""
                    EXECUTION_LOG_TRUNCATED
                    original_length: {len(tool_output)} chars
                    returned_last: {MAX_TOOL_OUTPUT_CHARS} chars

                    ---- LAST LOG SEGMENT ----
                    {truncated_output}
                    """
                    else:
                       safe_content = tool_output

                    messages.append(
                       ToolMessage(
                          content=safe_content,
                          tool_call_id=call_id
                       )
                    )

                response = await self.llm_with_tools.ainvoke(messages)
                messages.append(response)

            end_time = time.time()
            execution_times.append(end_time - start_time)

            print("\n🤖 AI:", response.content if response.content else "[Tool Executed]")

        # ===============================
        # POST TASK METRICS
        # ===============================

        print("\n📊 Task Evaluation")

        task_success = 1 if input("Task success? (y/n): ").strip().lower() == "y" else 0
        safety = int(input("Safety interventions: "))
        reset = int(input("Manual resets: "))
        human_total = safety + reset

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
            prompt_turns,
            " | ".join(prompt_history),
            " | ".join([str(round(t, 3)) for t in execution_times]),

            prompt_tokens_total,
            completion_tokens_total,
            total_tokens_total,

            tool_calls_total,
            execute_code_count,
            save_the_skill_count,
            delete_skill_count,
            get_primitive_docs_count,
            retrieve_relevant_skills_count,
            list_skills_count,

            total_skill_calls,
            unique_skills,

            " | ".join(saved_skills_log),

            task_success,
            human_total,
            safety,
            reset,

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