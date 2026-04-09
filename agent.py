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
      1. SAFETY: Always call 'await bot.resetPosition();' and 'await sleep(2000);' before movement.
      2. SYNTAX: Use modern async/await JavaScript.
      3. CONTEXT: The 'bot' instance is already initialized. Do not re-require it.
      4. LIBRARIES: Only use 'bot' methods and standard JS.
      5. The function 'sleep(ms)' is globally available; use 'await sleep(1000);' for delays.
      6. 'waitUntil(conditionFn, timeoutMs)': Awaitable poller.
      7. 'countDown()': 3 seconds countdown for fluent human collaboration.
      8. If the system reports that a function doesn't exist, try to validate it by looking up 'robot://primitives'.
      9. Normal move is between 100 (1cm) and 1000 (10 cm).
      </environment_rules>

      <example>
      User: Grab the object when I hand it to you.
      Code:
      await bot.resetPosition();
      await bot.openGripper();
      while (!(await bot.handGestureType() === 'grasped' && bot.isHandDetected)) {
          await sleep(500);
      }
      await bot.speakToHuman("Put the object in my gripper.")
      await sleep(2000);
      await bot.countDown();
      await bot.closeGripper();
      await bot.speakToHuman("Object secured");
      </example>
      <example>
      User: Wait for me to wave, and greet me when my hand is detected.
      Code:
      
      await bot.speakToHuman("I am waiting for a human friend.");
      await waitUntil(async () => await bot.isHandDetected());
      await bot.turnOnLED('green');
      await bot.speakToHuman("Hello! I see you now.");      
      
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
            # 2. 关键：把整个 self.messages 发送给 AI
            response = self.llm_with_tools.invoke(self.messages)

            # 3. 把 AI 的决定（回复或工具调用意图）存入记忆
            self.messages.append(response)

            if response.tool_calls:
               for tool_call in response.tool_calls:
                  name = tool_call["name"]
                  args = tool_call["args"]

                  print(f"🔧 AI executing tool: {name}...")
                  result = await self.session.call_tool(name, args)

                  # 4. 把工具执行的结果存入记忆（使用 ToolMessage 格式）
                  from langchain_core.messages import ToolMessage
                  tool_msg = ToolMessage(
                     content=str(result.content),
                     tool_call_id=tool_call["id"]
                  )
                  self.messages.append(tool_msg)

               # 执行完工具后，循环会再次 invoke，让 AI 总结结果或进行下一步
               continue
            else:
               # 如果 AI 只是说话，没有调工具，就跳出内部循环等待用户输入
               print(f"🤖 AI: {response.content}")
               break


if __name__ == "__main__":
   # Ensure you have your key set or hardcoded
   agent = RobotAIAgent()
   try:
      asyncio.run(agent.run())
   except KeyboardInterrupt:
      print("\nAgent stopped.")