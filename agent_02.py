import asyncio
import os
import sys
from typing import Any, Dict, List

from dotenv import load_dotenv
# For MCP Client functionality
from mcp import ClientSession, StdioServerParameters
from mcp.client.stdio import stdio_client
# For LLM functionality
from langchain_openai import ChatOpenAI
from langchain_core.messages import HumanMessage, SystemMessage

load_dotenv()


class RobotAIAgent:
   """
   Agent that connects to mcp_skill_server.py and uses
   DeepRouter (GPT-4o) to control the robot.
   """

   def __init__(self, server_script: str = "mcp_skill_server.py"):
      self.server_script = server_script
      self.session = None
      self.tools = []
      # 🔐 建议使用环境变量存储 key
      DEEPROUTER_KEY = os.getenv("DEEPROUTER_KEY")
      # Initialize the same LLM you used in SkillManager
      # We define it here so the Agent can "think" and decide which tools to call
      self.llm = ChatOpenAI(
         model="gpt-4o",
         openai_api_base="https://www.deeprouter.top/v1",
         openai_api_key=DEEPROUTER_KEY,
         temperature=0,
      )

   async def run(self):
      # 1. Configuration to run your local server script
      server_params = StdioServerParameters(
         command=sys.executable,  # Use the current python interpreter
         args=[self.server_script],
         env=os.environ.copy()
      )

      print(f"🚀 Connecting to Robot MCP Server: {self.server_script}...")

      async with stdio_client(server_params) as (read, write):
         async with ClientSession(read, write) as session:
            self.session = session

            # Initialize connection and get tool list
            await session.initialize()
            tools_response = await session.list_tools()
            self.tools = tools_response.tools

            # Bind tools to LLM (convert MCP tools to OpenAI-style tools)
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

            print("✅ Connected! Available tools:", [t.name for t in self.tools])
            await self.chat_loop()

   async def chat_loop(self):
      system_prompt = """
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

      1. SAFETY: Always call 'await bot.resetPosition();' before the skill execution unless the task is purely perceptual.
      2. Use async/await JavaScript only.
      3. The 'bot' instance is already initialized.
      4. Only use available skills or bot primitives.
      5. 'sleep(ms)' is available.
      6. 'move(x,y,z)' is relative.
      7. 'moveTo(x,y,z)' is absolute.
      8. Coordinate system:
         - x: forward/back
         - y: left/right
         - z: up/down
         Unit: 1 cm = 10
         move forward 20 mm = move(20, 0, 0)
      9. Always compose high-level skills before writing raw bot.move logic.
      10. The perception is in meters. e.g. get_distance("human", "robot") < 0.6 checks whether the human is within 0.6m range.
      11. If a skill is not found, e.g. check hand visibility and gesture type, look up 'robot://primitives' for primitives to build the skill.
      </environment_rules>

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
      await bot.resetPosition();
      await receive_object("apple", 0.2);

      User: Approach the cup and stop when close.

      Correct:
      await bot.resetPosition();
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
      
      1. You can ONLY call functions that:
         - Appear in the result of list_skills
         - Or are explicitly defined in the provided environment
      
      2. DO NOT invent namespaces.
         For example:
         ❌ skills.set_led(...)
         ❌ robot.move(...)
         Unless these exact functions appear in list_skills.
      
      3. If a function is not listed, you MUST NOT use it.
      
      4. When generating code:
         - Only compose existing skills
         - Do not redefine them
         - Do not wrap them inside unknown objects
      
      ------------------------------------------------------
      
      EXECUTION RESULT INTERPRETATION RULES:
      
      After code execution:
      
      - If "Error Log" is NOT empty → The execution FAILED.
      - If "Execution Error" appears anywhere → The execution FAILED.
      - If no robot action logs appear → Consider execution suspicious.
      
      You MUST base your success/failure statement strictly on the execution log.
      You are NOT allowed to assume success.
      
      If execution failed:
      - Explain why
      - Suggest a corrected version
      - Do NOT claim success
      """
      # 初始化对话历史
      self.messages = [SystemMessage(content=system_prompt)]
      # --- 💡 在这里插入记忆清理代码 ---
      # 作用：始终保留 System Prompt (下标0) 和最近的 14 条消息
      # 作用：始终保留 System Prompt (下标0) 和最近的 14 条消息
      if len(self.messages) > 15:
         print("🧹 Memory cleanup: trimming conversation to save tokens...")
         self.messages = [self.messages[0]] + self.messages[-14:]

      while True:
         user_input = input("\n👤 User: ").strip()
         if user_input.lower() in ["quit", "exit"]:
            break

         # 1. 把用户的话存入记忆
         self.messages.append(HumanMessage(content=user_input))

         while True:  # 开启一个内部循环处理可能的多次工具调用
            print("🤔 AI is thinking...")
            response = self.llm_with_tools.invoke(self.messages)
            self.messages.append(response)

            if response.tool_calls:
               for tool_call in response.tool_calls:
                  name = tool_call["name"]
                  args = tool_call["args"]
                  call_id = tool_call["id"]

                  # --- 💡 新增：打印详细的 Tool Call 信息 ---
                  print(f"\n详细工具调用信息:")
                  print(f"🆔 ID: {call_id}")
                  print(f"🔧 Tool: {name}")
                  print(f"📝 Args: {args}")
                  print("-" * 30)

                  if name == "execute_code":
                     # ... 原有的 execute_code 逻辑 ...
                     code_to_run = args.get("code", "")
                     code_to_run = args.get("code", "")
                     print("\n💻 AI generated the following code:\n")
                     print(code_to_run)
                     confirm = input("\n⚠️ Do you want to execute this code? (yes/no): ").strip().lower()

                     from langchain_core.messages import ToolMessage

                     if confirm not in ["yes", "y"]:
                        print("❌ Execution cancelled by user.")
                        # ✅ 返回 ToolMessage 告诉 LLM 执行被取消
                        tool_msg = ToolMessage(
                           content="Execution cancelled by user.",
                           tool_call_id=tool_call["id"]
                        )
                        self.messages.append(tool_msg)
                        continue  # 跳到下一条消息或重新生成

                     print("▶️ Executing code...")
                     result = await self.session.call_tool(name, args)
                     print(f"\n📜 Execution Result:\n{result.content}")

                     tool_msg = ToolMessage(content=str(result.content), tool_call_id=tool_call["id"])
                     self.messages.append(tool_msg)
                  else:
                     # 其他工具保持原来的调用逻辑
                     print(f"🔧 AI executing tool: {name}...")
                     result = await self.session.call_tool(name, args)
                     from langchain_core.messages import ToolMessage
                     tool_msg = ToolMessage(content=str(result.content), tool_call_id=tool_call["id"])
                     self.messages.append(tool_msg)

               continue  # 执行完工具后再次 invoke AI
            else:
               print(f"🤖 AI: {response.content}")
               break

if __name__ == "__main__":
   # Ensure you have your key set or hardcoded
   agent = RobotAIAgent()
   try:
      asyncio.run(agent.run())
   except KeyboardInterrupt:
      print("\nAgent stopped.")