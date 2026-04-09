import socket
import json
import threading
import time
import sys


# --- 模拟 RoArmManager 类，替换原本的硬件接口 ---
class RoArmManager:
   def __init__(self, port):
      print(f"\033[94m[MOCK INIT]\033[0m Initializing virtual robot on {port}...")
      # 初始坐标
      self.current_coords = {'x': 349.1, 'y': 7.0, 'z': 204.5, 't': 0.0, 'r': 0.0, 'g': 0.0}

   def reset(self):
      print("\033[94m[MOCK RESET]\033[0m Robot homing...")
      self.current_coords = {'x': 349.1, 'y': 7.0, 'z': 204.5, 't': 0.0, 'r': 0.0, 'g': 0.0}

   def get_cartesian(self):
      # 返回当前模拟坐标的拷贝
      return self.current_coords.copy()

   def move_to_coords(self, x, y, z, t, r, g, block=False):
      # 更新模拟坐标
      self.current_coords = {'x': x, 'y': y, 'z': z, 't': t, 'r': r, 'g': g}
      print(f"\033[92m[MOCK MOVE]\033[0m Executing movement:")
      print(f"    └─ Target: X:{x:.2f}, Y:{y:.2f}, Z:{z:.2f} | Gripper: {g:.2f}")

   def close(self):
      print("\033[94m[MOCK CLOSE]\033[0m Connection closed.")


# --- 以下为你的原逻辑，保持结构不变 ---

class RobotServer:
   def __init__(self, port_name='COM4', host='127.0.0.1', socket_port=12345):
      print(f"[*] Starting Debug Server (Simulation Mode)...")
      self.arm = RoArmManager(port_name)  # 使用上面的 Mock 类
      self.arm.reset()
      # 调试模式下缩短等待时间
      time.sleep(1)

      self.target = self.arm.get_cartesian()
      print(f"[*] Initial Position: {self.target}")

      self.host = host
      self.socket_port = socket_port
      self.running = True
      self.server_socket = None

   def start_server_thread(self):
      self.server_socket = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
      self.server_socket.setsockopt(socket.SOL_SOCKET, socket.SO_REUSEADDR, 1)
      self.server_socket.settimeout(1.0)
      self.server_socket.bind((self.host, self.socket_port))
      self.server_socket.listen(5)

      print(f"[*] Socket Server Listening on {self.host}:{self.socket_port}")

      while self.running:
         try:
            client_sock, _ = self.server_socket.accept()
            handler = threading.Thread(target=self.handle_client, args=(client_sock,))
            handler.daemon = True
            handler.start()
         except socket.timeout:
            continue
         except Exception as e:
            if self.running:
               print(f"[!] Server Error: {e}")
            break

      if self.server_socket:
         self.server_socket.close()
      print("[*] Socket Server Stopped.")

   def handle_client(self, client_socket):
      try:
         data = client_socket.recv(4096).decode('utf-8')
         if not data: return
         payload = json.loads(data)

         msg_type = payload.get('type')
         if msg_type == 'GET':
            response = self.process_perception(payload)
         elif msg_type == 'ACTION':
            response = self.process_action(payload)
         else:
            response = {"status": "error", "message": "Invalid type"}

         client_socket.send(json.dumps(response).encode('utf-8'))
      except Exception as e:
         print(f"[!] Request Error: {e}")
      finally:
         client_socket.close()

   def process_perception(self, payload):
      key = payload.get('key')
      current_p = self.arm.get_cartesian()
      data_map = {
         "isHandDetected": False,
         "gripperClosed": current_p['g'] > 0.5,
         "currentPos": current_p
      }
      return {"status": "success", "data": data_map.get(key, None)}

   def process_action(self, payload):
      cmd = payload.get('cmd')
      args = payload.get('args', [])
      try:
         if cmd == 'move':
            dx, dy, dz = args
            self.target['x'] += dx
            self.target['y'] += dy
            self.target['z'] += dz
            print(f"[*] Command: Incremental Move -> New Target: {self.target}")
            self._execute_move()
            return {"status": "success"}

         elif cmd == 'setGripper':
            is_closed = args[0]
            self.target['g'] = 3.14 if is_closed else 0.0
            print(f"[*] Command: Gripper {'CLOSE' if is_closed else 'OPEN'}")
            self._execute_move()
            return {"status": "success"}

         elif cmd == 'reset':
            self.arm.reset()
            self.target = self.arm.get_cartesian()
            print(f"[*] Command: Reset -> New base position: {self.target}")
            return {"status": "success"}

         elif cmd == 'turnOnLED':
            print(f"[*] Command: Turn on LED: '{args[0]}'")
            return {"status": "success"}
      except Exception as e:
         return {"status": "error", "message": str(e)}
      return {"status": "error", "message": "Cmd not found"}

   def _execute_move(self):
      self.arm.move_to_coords(
         x=self.target['x'], y=self.target['y'], z=self.target['z'],
         t=self.target['t'], r=self.target['r'], g=self.target['g']
      )

   def stop(self):
      print("\n[*] Shutting down gracefully...")
      self.running = False
      self.arm.close()
      sys.exit(0)


if __name__ == "__main__":
   server = RobotServer(port_name='DEBUG_PORT')

   srv_thread = threading.Thread(target=server.start_server_thread)
   srv_thread.daemon = True
   srv_thread.start()

   print("\n" + "=" * 40)
   print("  SIMULATION MODE ACTIVE")
   print("  Waiting for socket commands...")
   print("  Press 'q' to EXIT.")
   print("=" * 40 + "\n")

   while True:
      user_input = input().strip().lower()
      if user_input == 'q':
         server.stop()
         break