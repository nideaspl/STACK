import os


def load_control_primitives():
   """
   加载所有感知和动作原语的文档。
   返回格式: { "function_name": { "code": "...", "description": "..." } }
   """
   base_path = os.path.dirname(__file__)
   code_dir = os.path.join(base_path, "code")
   desc_dir = os.path.join(base_path, "description")

   primitives = {}

   # 确保目录存在
   if not os.path.exists(code_dir):
      return primitives

   for filename in os.listdir(code_dir):
      if filename.endswith(".js"):
         name = filename[:-3]  # 去掉 .js

         # 读取代码
         with open(os.path.join(code_dir, filename), "r", encoding="utf-8") as f:
            code = f.read()

         # 读取描述 (如果存在)
         desc_file = os.path.join(desc_dir, f"{name}.txt")
         description = ""
         if os.path.exists(desc_file):
            with open(desc_file, "r", encoding="utf-8") as f:
               description = f.read()

         primitives[name] = {
            "code": code,
            "description": description
         }

   return primitives