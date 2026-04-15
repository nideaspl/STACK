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
      DEEPROUTER_KEY = "sk-rZpaKOz4diEG48aACPNR0hIwK0MYuosiveo7EXxC3MqidzkA"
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
      You are an expert Robotic Arm Operator. You translate natural language into JavaScript 
      to control hardware via the 'bot' object.
      </role>

      <environment_rules>
      1. SAFETY: Always call 'await bot.resetPosition();' at the beginning of task sequences, except for perception related functions.
      2. SYNTAX: Use modern async/await JavaScript.
      3. CONTEXT: The 'bot' instance is already initialized. Do not re-require it.
      4. LIBRARIES: Only use 'bot' methods and standard JS.
      5. The function 'sleep(ms)' is globally available; use 'await sleep(1000);' for delays.
      6. 'waitUntil(conditionFn, timeoutMs)': Awaitable poller.
      7. 'countDownThreeTwoOne()': 3 seconds countdown for fluent human collaboration.
      8. If the system reports that a function doesn't exist, try to validate it by looking up 'robot://primitives'.
      9. Normal move range: 10 (1cm) to 100 (10cm). 'move(x,y,z)' is relative coordinate. 'moveTo(x,y,z)' is absolute coordinate.
      10. COORDINATES: 
         - x axis represents forward/backward movement
         - y axis represents left/right movement
         - z axis represents up/down movement
         - The initial position is (0,0,0), with the gripper being horizontal
      11. Retrieve relevant skills and use them as much as you can before writing code each time.
      12. Try to not rewrite existing skills. Try to not use helper functions when executing skills.
      </environment_rules>

      <example>
      User: Grab the object when I hand it to you.
      Code:
      await bot.openGripper();
      while (!(await bot.handGestureType() === 'grasped' && bot.isHandDetected)) {
          await sleep(500);
      }
      await bot.speakToHuman("Put the object in my gripper.")
      await sleep(2000);
      await bot.countDownThreeTwoOne();
      await bot.closeGripper();
      await bot.speakToHuman("Object secured");
      </example>
      
      <example>
      User: I will handover you a banana. Grab it with failure detection.
      Code:
      await bot.resetPosition();
      await bot.openGripper();
      await bot.startMonitoringObjects('robot', 'banana');
      await bot.speakToHuman("Please place the banana in my gripper.");
      await sleep(2000);
      await bot.countDownThreeTwoOne();
      await bot.closeGripper();
      const distance = await bot.distanceBetweenObjects('robot', 'banana');
      await sleep(2000);
      if (distance === -1) {
	      await bot.speakToHuman("Object not detected.");
	   }  
	   e  lse if (distance < 0.2) { // Assuming 0.2 meters as the threshold for a successful grasp
          await bot.speakToHuman("Banana secured");
      } else {
          await bot.speakToHuman("Failed to secure the banana. Please try again.");
      }
      </example>
      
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