import socket
import json
import threading
import time
import sys
from robot_manager import RoArmManager


class RobotServer:
   def __init__(self, port_name='COM4', host='127.0.0.1', socket_port=12345):
      print(f"[*] Connecting to RoArm on {port_name}...")
      self.arm = RoArmManager(port_name)
      self.arm.disable_esp_now()
      self.arm.reset()

      self.target = self.arm.get_cartesian()
      print(f"[*] Initial Position: {self.target}")

      self.host = host
      self.socket_port = socket_port
      self.running = True
      self.server_socket = None

   def start_server_thread(self):
      """启动 Socket 服务线程"""
      self.server_socket = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
      self.server_socket.setsockopt(socket.SOL_SOCKET, socket.SO_REUSEADDR, 1)
      # 设置超时时间，允许循环检查 self.running 状态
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
            continue  # 超时则重新进入循环，检查 self.running
         except Exception as e:
            if self.running:
               print(f"[!] Server Error: {e}")
            break

      if self.server_socket:
         self.server_socket.close()
      print("[*] Socket Server Stopped.")

   def handle_client(self, client_socket):
      # ... (保持原有的 handle_client 逻辑不变) ...
      try:
         request = client_socket.recv(4096).decode('utf-8')
         if not request: return
         payload = json.loads(request)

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
      # ... (保持原有逻辑不变) ...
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
            # 关键修改：将赋值改为加法赋值 (+=) 实现增量移动
            dx, dy, dz, spd = args
            self.target['x'] += dx
            self.target['y'] += dy
            self.target['z'] += dz

            print(f"[*] Incremental Move: dX={dx}, dY={dy}, dZ={dz} -> New Target: {self.target}")
            if not self._execute_move(speed=spd):
               self.target['x'] -= dx
               self.target['y'] -= dy
               self.target['z'] -= dz
               return False
            return {"status": "success"}

         elif cmd == 'setGripper':
            # 夹爪通常还是建议使用状态控制（开/关）
            is_closed = args[0]
            self.target['g'] = 3.14 if is_closed else 0.0
            self._execute_move()
            return {"status": "success"}

         elif cmd == 'reset':
            self.arm.reset()
            # 重置后务必重新获取真实的绝对坐标作为后续增量的基准
            self.target = self.arm.get_cartesian()
            print(f"[*] Robot Reset. New base position: {self.target}")
            return {"status": "success"}
         elif cmd == 'turnOnLED':
            self.arm.turn_on_led()
            print(f"[*] Turn on LED")
         elif cmd == 'turnOffLED':
            self.arm.turn_off_led()
            print(f"[*] Turn off LED")
         elif cmd == 'enableTorque':
            self.arm.enable_torque()
            # 重置后务必重新获取真实的绝对坐标作为后续增量的基准
            self.target = self.arm.get_cartesian()
            print(f"[*] Robot Enable Torque. New base position: {self.target}")
            return {"status": "success"}
         elif cmd == 'disableTorque':
            self.arm.disable_torque()
            print(f"[*] Disable Torque")
      except Exception as e:
         return {"status": "error", "message": str(e)}
      return {"status": "error", "message": "Cmd not found"}

   # def _execute_move(self):
   #    if not ( self.arm.move_to_coords(
   #       x=self.target['x'], y=self.target['y'], z=self.target['z'],
   #       t=self.target['t'], r=self.target['r'], g=self.target['g'],
   #    )):
   #       return {"status": "error", "message": "Motion out of range"}
   #    return None
   def _execute_move(self, speed=0.25, block=True):
      """
      执行移动命令

      参数:
          speed: 移动速度，范围 0.1-1.0
                 - 0.1: 非常慢
                 - 0.25: 中等速度（默认）
                 - 0.5: 快速
                 - 1.0: 最快
          block: 是否阻塞等待运动完成
      """
      # 速度限制
      speed = max(0.05, min(1.0, speed))

      try:
         result = self.arm.move_to_coords(
            x=self.target['x'],
            y=self.target['y'],
            z=self.target['z'],
            t=self.target['t'],
            r=self.target['r'],
            g=self.target['g'],
            spd=speed,
            block=block
         )

         if result is False:
            print(f"[!] Motion out of range or failed")
            return False

         # 可选：等待运动完成后验证位置
         if block:
            current = self.arm.get_cartesian()
            print(f"[*] Move completed. Current position: ({current['x']:.1f}, {current['y']:.1f}, {current['z']:.1f})")

         return True

      except Exception as e:
         print(f"[!] Move execution error: {e}")
         return False

   def stop(self):
      """安全停止所有服务"""
      print("\n[*] Shutting down gracefully...")
      self.running = False
      self.arm.close()
      print("[*] Robot arm disconnected. Goodbye.")
      sys.exit(0)


if __name__ == "__main__":
   server = RobotServer(port_name='COM3')

   # 将 Socket 服务放在后台线程
   srv_thread = threading.Thread(target=server.start_server_thread)
   srv_thread.daemon = True
   srv_thread.start()

   print("------------------------------------------")
   print("  Server is RUNNING. Press 'q' to EXIT.  ")
   print("------------------------------------------")

   # 主线程循环监听键盘输入
   while True:
      user_input = input().strip().lower()
      if user_input == 'q':
         server.stop()
         break