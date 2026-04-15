start service using inspector
fastmcp dev mcp_skill_server.py
not 
fastmcp dev .\mcp_skill_server.py, as 在某些 Shell（如 PowerShell）中，路径补全产生的 .\ 有时会被 FastMCP 错误地解析为文件名的一部分，导致它去寻找一个以点开头的隐藏文件。
