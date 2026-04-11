import json
from typing import Dict, List
from fastmcp import FastMCP
import sys
import os
import re
import voyager.utils as U
from langchain_huggingface import HuggingFaceEmbeddings  # Local Embedding
from langchain_chroma import Chroma

# Initialize FastMCP
mcp = FastMCP("Robotic_Skill_Manager")

class SkillManager:
   def __init__(
           self,
           ckpt_dir="ckpt",
           resume=True,
   ):
      self.ckpt_dir = ckpt_dir
      U.f_mkdir(f"{ckpt_dir}/skill/code")
      U.f_mkdir(f"{ckpt_dir}/skill/description")
      U.f_mkdir(f"{ckpt_dir}/skill/vectordb")

      # 2. 健壮的技能加载逻辑
      skills_file = f"{ckpt_dir}/skill/skills.json"
      if resume and os.path.exists(skills_file):
         print(f"\033[33m[SkillManager] Loading existing skills from {skills_file}\033[0m")
         self.skills = U.load_json(skills_file)
      else:
         print(f"\033[34m[SkillManager] Initializing new skill library...\033[0m")
         self.skills = {}
         # 立即创建一个空的 JSON，防止 voyager 的 utils 报错
         with open(skills_file, 'w') as f:
            json.dump({}, f)

      # 3. 使用本地 Embedding (无需 API Key)
      # 第一次运行会下载模型（约 80MB），之后就是完全离线运行
      self.embedding_model = HuggingFaceEmbeddings(
         model_name="all-MiniLM-L6-v2",
         # 添加下面这个参数，强制不联网
         model_kwargs={'local_files_only': True}
      )

      self.vectordb = Chroma(
         collection_name="skill_vectordb",
         embedding_function=self.embedding_model,
         persist_directory=f"{ckpt_dir}/skill/vectordb",
      )

      # --- NEW: Sync local files with Vector DB on startup ---
      self._sync_local_skills()

   def _sync_local_skills(self):
      # 保持 stderr 输出以避免干扰 MCP
      print("🧹 Syncing Local Skills with Vector DB...", file=sys.stderr)

      # 1. 清空旧数据
      self.skills = {}
      try:
         results = self.vectordb.get()
         if results and results["ids"]:
            self.vectordb.delete(ids=results["ids"])
      except Exception as e:
         print(f"⚠️ Note: Could not clear Chroma: {e}", file=sys.stderr)

      # 2. 核心修复：从磁盘 code 目录重新加载
      code_dir = f"{self.ckpt_dir}/skill/code"
      if os.path.exists(code_dir):
         for filename in os.listdir(code_dir):
            if filename.endswith(".js"):
               skill_name = filename[:-3]  # 去掉 .js

               # 读取代码内容
               with open(os.path.join(code_dir, filename), 'r', encoding='utf-8') as f:
                  code = f.read()

               # 提取描述（复用你现有的正则方法）
               description = self._extract_description(code, skill_name)

               # 填充内存变量
               self.skills[skill_name] = {
                  "code": code,
                  "description": description
               }

               # 同步到向量数据库，方便 semantic search
               self.vectordb.add_texts(
                  texts=[description],
                  ids=[skill_name],
                  metadatas=[{"name": skill_name}],
               )
               print(f"✅ Synced skill: {skill_name}", file=sys.stderr)

      print(f"✨ Synchronization complete. Loaded {len(self.skills)} skills.", file=sys.stderr)

   def _extract_description(self, code: str, skill_name: str) -> str:
      """
      Extracts description from JSDoc or returns a fallback.
      Matches: /** Description */
      """
      # Improved regex to handle single-line or multi-line JSDoc
      match = re.search(r"/\*\*\s*(.*?)\*/", code, re.DOTALL)
      if match:
         clean_content = match.group(1).replace("*", "").strip()
         # Return first line or first sentence
         return clean_content.split('\n')[0] if clean_content else skill_name
      return f"Skill to perform {skill_name.replace('_', ' ')}."

   def save_skill(self, name: str, code: str, description: str):
      self.skills[name] = {"code": code, "description": description}
      self.vectordb.add_texts(
         texts=[description],
         ids=[name],
         metadatas=[{"name": name}],
      )
      U.dump_json(self.skills, f"{self.ckpt_dir}/skill/skills.json")
      U.dump_text(code, f"{self.ckpt_dir}/skill/code/{name}.js")

manager = SkillManager(resume=True)

# --- MCP Tools ---

@mcp.tool()
async def list_skills() -> str:
   """
   Returns a list of all high-level robot skills currently stored in the long-term library.
   Use this tool to see if a complex skill (like 'pick_up_cube') already exists before
   trying to write new code from scratch.
   """
   if not manager.skills:
      return "The skill library is currently empty."

   res = "Library of learned skills:\n"
   for name, content in manager.skills.items():
      res += f"- {name}: {content['description']}\n"
   return res


import os
import subprocess
import tempfile


@mcp.tool()
async def execute_code(code: str) -> str:
   """
   Executes JavaScript code.

   CONSTRAINTS:
   - Your code must be async-ready.
   - Do not re-initialize the 'bot' or 'RobotClient'.
   - Returns terminal logs (stdout/stderr) from the robot execution.

   AVAILABLE GLOBALS:
   - bot: The RobotClient.
   - sleep(ms), waitUntil(fn, timeout), countDownThreeTwoOne(): Primitives.
   - skills: Object containing learned skills (e.g., await skills.mimic_hand(bot);).
   """
   current_dir = os.path.dirname(os.path.abspath(__file__))
   client_path = os.path.join(current_dir, "robot_socket_client.js").replace("\\", "/")

   # Load all previously learned skills as raw strings
   skills_code_combined = ""
   skills_dir = os.path.join(current_dir, "ckpt", "skill", "code")
   if os.path.exists(skills_dir):
      for filename in os.listdir(skills_dir):
         if filename.endswith(".js"):
            with open(os.path.join(skills_dir, filename), 'r', encoding='utf-8') as f:
               # We just paste the functions directly into the script
               skills_code_combined += f.read() + "\n"

   full_code = f"""
   const RobotClient = require('{client_path}'); 
   const bot = new RobotClient();
   const sleep = (ms) => new Promise(resolve => setTimeout(resolve, ms));

   async function waitUntil(conditionFn, timeoutMs = 30000) {{
       const start = Date.now();
       while (Date.now() - start < timeoutMs) {{
           if (await conditionFn()) return true;
           await sleep(500);
       }}
       throw new Error("Timeout waiting for condition");
   }}

   // --- LEARNED SKILLS INJECTED HERE ---
   {skills_code_combined}
   // ------------------------------------

   async function run() {{
       try {{
           {code}
       }} catch (e) {{
           console.error("Execution Error: " + e.message);
       }} finally {{
           setTimeout(() => process.exit(0), 100);
       }}
   }}
   run();
   """

   # 3. 写入临时文件并执行 (逻辑保持不变)
   with tempfile.NamedTemporaryFile(suffix=".js", delete=False, mode='w', encoding='utf-8') as f:
      f.write(full_code)
      temp_path = f.name

   try:
      process = subprocess.run(
         ["node", temp_path],
         capture_output=True,
         text=True,
         timeout=30
      )
      return f"Execution Log:\n{process.stdout}\nError Log:\n{process.stderr}"
   except Exception as e:
      return f"Execution Failure: {str(e)}"
   finally:
      if os.path.exists(temp_path):
         os.remove(temp_path)

@mcp.tool()
async def retrieve_relevant_skills(query: str) -> List[str]:
   """
   Performs a semantic search in the skill vector database.
   Input a task description (e.g., 'moving objects' or 'waving'), and this returns the
   actual JavaScript source code of the most similar skills previously learned.
   Use this for 'few-shot' learning or to copy logic from old skills.
   """
   k = min(manager.vectordb._collection.count(), 3)
   if k == 0: return []

   docs = manager.vectordb.similarity_search(query, k=k)
   return [manager.skills[doc.metadata["name"]]["code"] for doc in docs]

@mcp.tool()
async def save_the_skill(program_name: str, program_code: str, task_description: str) -> str:
   """
   Permanently saves a successful JavaScript function into the skill library.
   Skills saved here become globally available functions for future tasks.

   Args:
       program_name: A snake_case name (e.g., 'wave_hand').
       program_code: The JavaScript code. MUST be a standalone async function
                     (e.g., 'async function wave_hand() { ... }').
       task_description: A clear explanation of what this code achieves.
   """
   # Clean up: If the LLM didn't wrap the code in a function, we do it for them.
   # This makes the library much more robust.
   if f"async function {program_name}" not in program_code:
       sanitized_code = f"""
async function {program_name}() {{
{program_code}
}}"""
   else:
       sanitized_code = program_code

   manager.save_skill(program_name, sanitized_code, task_description)
   return f"Skill '{program_name}' is now a global primitive. You can call 'await {program_name}();' in future tasks."
import re
import os

@mcp.resource("robot://primitives")
def get_primitive_docs() -> str:
   """
   Dynamic documentation generated from robot_socket_client.js
   """
   client_path = os.path.join(os.path.dirname(__file__), "robot_socket_client.js")

   if not os.path.exists(client_path):
      return "Error: Source code not found."

   with open(client_path, 'r', encoding='utf-8') as f:
      content = f.read()

   # 匹配模式：寻找注释和紧随其后的 async 函数
   pattern = r"/\*\*\s*\n\s*\*\s*(.*?)\n\s*\*/\s*\n\s*async\s+(\w+)\s*\((.*?)\)"
   matches = re.findall(pattern, content, re.DOTALL)

   doc_header = "## Robot Primitives API Reference\n"
   doc_header += "Use these functions inside `async function run() { ... }` blocks.\n\n"

   entries = []
   for description, func_name, params in matches:
      clean_desc = description.replace("*", "").strip()
      # 这种紧凑的格式最省 Token，也最利于 LLM 理解
      entry = f"### bot.{func_name}({params})\n- Description: {clean_desc}\n- Usage: `await bot.{func_name}({params});`"
      entries.append(entry)

   return doc_header + "\n\n".join(entries)

@mcp.prompt()
def teach_new_skill(skill_name: str) -> str:
   return f"""You are in 'Skill Learning Mode' (Voyager Style).

    TASK: Create a new skill called '{skill_name}'.

    1. RECURSION: Use 'list_skills' to see if you can call existing functions.
    2. SYNTAX: Write the skill as: 
       async function {skill_name}() {{
           // your code here
       }}
    3. SCOPE: All primitives (bot, sleep, waitUntil) and existing skills are globally available inside your function.
    4. TEST: Use 'execute_code' first.
    5. SAVE: Use 'save_the_skill' only after the robot performs correctly."""

@mcp.prompt()
def auto_debug_logic() -> str:
    return """If the 'execute_code' tool returns an error:
    1. Do not apologize.
    2. Analyze the error message against the source code you just wrote.
    3. Cross-check 'robot://primitives' for correct syntax.
    4. Propose a fix and try 'execute_code' again automatically."""

# --- MCP Resources (用于在 Debug 网页查看) ---

@mcp.resource("skill://current_code")
def get_all_code() -> str:
   """在 MCP Inspector 中查看所有已加载的技能代码"""
   all_code = ""
   for name, entry in manager.skills.items():
      all_code += f"// --- {name} ---\n{entry['code']}\n\n"
   return all_code


if __name__ == "__main__":
   mcp.run()
