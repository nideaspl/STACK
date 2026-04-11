# agent.py

import asyncio
import os
import sys
from dotenv import load_dotenv
from mcp import ClientSession, StdioServerParameters
from mcp.client.stdio import stdio_client
from langchain_openai import ChatOpenAI
from langchain_core.messages import HumanMessage, SystemMessage, ToolMessage

load_dotenv()


class RobotAIAgent:
    """
    Agent that connects to mcp_skill_server.py and uses
    DeepRouter (GPT-4o) to control the robot.

    Includes Human-in-the-Loop approval before executing any 'execute_code' tool call.
    """

    def __init__(self, server_script: str = "mcp_skill_server.py"):
        self.server_script = server_script
        self.session = None
        self.tools = []

        DEEPROUTER_KEY = os.getenv("DEEPROUTER_KEY")
        if not DEEPROUTER_KEY:
            raise ValueError("DEEPROUTER_KEY not found in environment variables!")

        # Initialize LLM
        self.llm = ChatOpenAI(
            model="gpt-4o",
            openai_api_base="https://www.deeprouter.top/v1",
            openai_api_key=DEEPROUTER_KEY,
            temperature=0,
        )

    async def run(self):
        """
        Connect to MCP server and start chat loop.
        """
        server_params = StdioServerParameters(
            command=sys.executable,
            args=[self.server_script],
            env=os.environ.copy()
        )

        print(f"🚀 Connecting to Robot MCP Server: {self.server_script}...")

        async with stdio_client(server_params) as (read, write):
            async with ClientSession(read, write) as session:
                self.session = session

                # Initialize MCP session
                await session.initialize()
                tools_response = await session.list_tools()
                self.tools = tools_response.tools

                # Convert MCP tools into OpenAI function-calling format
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
        """
        Main interactive chat loop.
        """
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
        5. The function 'sleep(ms)' is globally available.
        6. 'waitUntil(conditionFn, timeoutMs)': Awaitable poller.
        7. 'countDownThreeTwoOne()': 3 seconds countdown for collaboration.
        8. If a function doesn't exist, validate via 'robot://primitives'.
        9. Normal move range: 10 (1cm) to 100 (10cm).
        10. COORDINATES: 
            - x axis represents forward/backward movement
            - y axis represents left/right movement
            - z axis represents up/down movement
            - The initial position is (0,0,0), with the gripper being horizontal
        </environment_rules>
        """

        # Initialize conversation history
        self.messages = [SystemMessage(content=system_prompt)]

        while True:
            user_input = await self.async_input("\n👤 User: ")

            if user_input.lower() in ["quit", "exit"]:
                print("👋 Exiting agent.")
                break

            self.messages.append(HumanMessage(content=user_input))

            # Trim conversation memory
            if len(self.messages) > 15:
                self.messages = [self.messages[0]] + self.messages[-14:]

            await self.handle_llm_response()

    async def handle_llm_response(self):
       """
       Handle AI responses including tool calls.
       """
       while True:
          print("🤔 AI is thinking...")
          # 调用 LLM（同步方法，不用 await）
          response = self.llm_with_tools.invoke(self.messages)
          self.messages.append(response)

          if getattr(response, "tool_calls", None):
             for tool_call in response.tool_calls:
                await self.handle_tool_call(tool_call)
             # 继续循环让 AI 可以根据工具结果回复
             continue
          else:
             print(f"🤖 AI: {response.content}")
             break

    async def handle_tool_call(self, tool_call):
        """
        Handle execution of a single tool call with optional Human-in-the-Loop approval.
        """
        name = tool_call.get("name")
        args = tool_call.get("args", {})

        # Human approval for code execution
        if name == "execute_code":
            code_to_run = args.get("code", "")
            print("\n📝 Generated Code:")
            print("=" * 60)
            print(code_to_run)
            print("=" * 60)

            approval = await self.async_input("\n⚠️ Approve execution? (yes/no): ")
            if approval.strip().lower() not in ["yes", "y"]:
                print("❌ Execution cancelled by user.")
                return  # skip this tool

        # Execute the tool
        print(f"🔧 Executing tool: {name}...")
        result = await self.session.call_tool(name, args)

        # Store tool result in conversation memory
        tool_msg = ToolMessage(
            content=str(result.content),
            tool_call_id=tool_call.get("id")
        )
        self.messages.append(tool_msg)

        # Post-execution: offer saving skill if appropriate
        if name == "execute_code":
            print("\n📋 Execution Result:")
            print(result.content)

            if "Execution Error" not in result.content and "Execution Failure" not in result.content:
                save_approval = await self.async_input("\n💾 Save this as a reusable skill? (yes/no): ")
                if save_approval.strip().lower() in ["yes", "y"]:
                    skill_name = await self.async_input("Enter skill name (snake_case): ")
                    task_description = await self.async_input("Enter skill description: ")

                    if skill_name.strip():
                        print(f"\n💾 Saving skill '{skill_name}'...")
                        save_result = await self.session.call_tool(
                            "save_the_skill",
                            {
                                "program_name": skill_name.strip(),
                                "program_code": code_to_run,
                                "task_description": task_description.strip() or f"Skill to perform {skill_name.strip()}"
                            }
                        )
                        print("✅", save_result.content)
                    else:
                        print("❌ Invalid skill name. Skill not saved.")

    async def async_input(self, prompt: str) -> str:
        """
        Async wrapper for input(), so it doesn't block the event loop.
        """
        loop = asyncio.get_event_loop()
        return await loop.run_in_executor(None, lambda: input(prompt))


if __name__ == "__main__":
    agent = RobotAIAgent()
    try:
        asyncio.run(agent.run())
    except KeyboardInterrupt:
        print("\n🛑 Agent stopped manually.")