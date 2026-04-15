import os

# Change this to your target folder path
folder_path = "./base"

output_file = "output.txt"

with open(output_file, "w", encoding="utf-8") as outfile:
   for filename in os.listdir(folder_path):
      if filename.endswith(".js"):
         file_path = os.path.join(folder_path, filename)

         with open(file_path, "r", encoding="utf-8") as infile:
            outfile.write(f"\n\n// ===== {filename} =====\n\n")
            outfile.write(infile.read())

print(f"All JS files have been combined into {output_file}")