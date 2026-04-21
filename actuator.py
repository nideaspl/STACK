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
            response = {"success": False, "message": "Invalid type"}

         client_socket.send(json.dumps(response).encode('utf-8'))
      except Exception as e:
         print(f"[!] Request Error: {e}")
      finally:
         client_socket.close()

   def process_perception(self, payload):
      """
      处理感知请求

      参数:
          payload: 包含 'key' 字段的 JSON 对象

      返回:
          dict: 包含状态和数据的响应
      """
      try:
         # 验证 payload 是否为有效字典
         if not isinstance(payload, dict):
            return {
               "success": False,
               "message": f"Invalid payload type: expected dict, got {type(payload).__name__}"
            }

         # 验证 key 字段是否存在
         key = payload.get('key')
         if key is None:
            return {
               "success": False,
               "message": "Missing required field: 'key'"
            }

         # 验证 key 是否为字符串
         if not isinstance(key, str):
            return {
               "success": False,
               "message": f"Invalid key type: expected string, got {type(key).__name__}"
            }

         # 获取当前关节状态（带错误处理）
         try:
            current_j = self.arm.get_joints()
            if not isinstance(current_j, dict):
               return {
                  "success": False,
                  "message": f"Invalid joints data structure: {type(current_j).__name__}"
               }
         except Exception as e:
            print(f"[!] Failed to get joints data: {e}")
            return {
               "success": False,
               "message": f"Failed to read joint states: {str(e)}"
            }

         # 安全获取夹爪状态
         gripper_value = current_j.get('g', 0.0)
         if not isinstance(gripper_value, (int, float)):
            gripper_value = 0.0

         # 定义可用的感知数据映射
         data_map = {
            "gripperFullyClosed": gripper_value > 3.1,
            "currentJoints": current_j,
            "gripperAngle": gripper_value,
         }

         # 检查请求的 key 是否有效
         if key not in data_map:
            available_keys = ", ".join(data_map.keys())
            return {
               "success": False,
               "message": f"Unknown perception key: '{key}'. Available keys: {available_keys}"
            }

         # 返回成功响应 - 使用 success 字段
         return {
            "success": True,
            "data": data_map[key],
            "timestamp": time.time()
         }

      except json.JSONDecodeError as e:
         print(f"[!] JSON decode error in process_perception: {e}")
         return {
            "success": False,
            "message": f"Invalid JSON format: {str(e)}"
         }
      except KeyError as e:
         print(f"[!] Key error in process_perception: {e}")
         return {
            "success": False,
            "message": f"Missing required data field: {str(e)}"
         }
      except Exception as e:
         # 捕获所有未预期的异常
         print(f"[!] Unexpected error in process_perception: {type(e).__name__}: {e}")
         return {
            "success": False,
            "message": f"Internal server error: {str(e)}"
         }

   def process_action(self, payload):
      cmd = payload.get('cmd')
      args = payload.get('args', [])
      try:
         if cmd == 'move':
            dx, dy, dz, spd = args
            self.target['x'] += dx
            self.target['y'] += dy
            self.target['z'] += dz

            print(f"[*] Incremental Move: dX={dx}, dY={dy}, dZ={dz} -> New Target: {self.target}")
            if not self._execute_move(speed=spd):
               self.target['x'] -= dx
               self.target['y'] -= dy
               self.target['z'] -= dz
               return {"success": False, "message": f"Motion out of range. Failed move to dX={dx}, dY={dy}, dZ={dz}"}
            return {"success": True}
         elif cmd == 'rotateJointsAltogether':
            base, shoulder, elbow, wrist, roll, hand, speed = args
            # try:
            #    joints = [
            #       ('base', base),
            #       ('shoulder', shoulder),
            #       ('elbow', elbow),
            #       ('wrist', wrist),
            #       ('roll', roll),
            #       ('hand', hand)
            #    ]
            #    for joint_name, angle in joints:
            #       if not self.arm.move_a_joint(joint_name, angle, spd=speed):
            #          print(f"[!] Failed to set {joint_name} to {angle:.3f} rad. Aborting remaining joints.")
            #          return {"success": False,"message": f"Failed to set joint '{joint_name}' to {angle:.3f} rad"
            #          }
            #       print(f"[*] Set {joint_name} to {angle:.3f} rad")
            #    print(f"[*] All joints set successfully: base={base:.2f}, shoulder={shoulder:.2f}, elbow={elbow:.2f}, wrist={wrist:.2f}, roll={roll:.2f}, hand={hand:.2f}")
            #    return {"success": True}
            # except Exception as e:
            #    print(f"[!] Error in rotateJointsAltogether: {e}")
            #    return {"success": False, "message": f"Rotation error: {str(e)}"}

            try:
               if not self.arm.move_joints_rad(base, shoulder, elbow, wrist, roll, hand, speed):
                  print("[!] Failed to move joints rad")
                  return {"success": False, "message": f"Failed to move joints rad"}
            except Exception as e:
                  print(f"[!] Error in rotateJointsAltogether: {e}")
                  return {"success": False, "message": f"Rotation error: {str(e)}"}

            return {"success": True}
         elif cmd == 'rotateJointByName':
            joint_name, angle, speed = args
            if not self.arm.move_a_joint(joint_name, angle, spd=speed):
               print(f"[*] Failed to Set Joint Angle: {joint_name} Angle{angle:.3f} Speed: {speed:.3f}")
               return {"success": False, "message": "Move failed"}
            print(f"[*] Set Joint Angle: {joint_name} Angle{angle:.3f} Speed: {speed:.3f}")
            return {"success": True}
         elif cmd == 'setGripper':
            is_closed = args[0]
            self.target['g'] = 3.14 if is_closed else 0.0
            self._execute_move()
            return {"success": True}
         elif cmd == 'reset':
            self.arm.reset()
            self.target = self.arm.get_cartesian()
            print(f"[*] Robot Reset. New base position: {self.target}")
            return {"success": True}

         elif cmd == 'turnOnLED':
            self.arm.turn_on_led()
            print(f"[*] Turn on LED")
            return {"success": True}

         elif cmd == 'turnOffLED':
            self.arm.turn_off_led()
            print(f"[*] Turn off LED")
            return {"success": True}

         elif cmd == 'enableTorque':
            self.arm.enable_torque()
            self.target = self.arm.get_cartesian()
            print(f"[*] Robot Enable Torque. New base position: {self.target}")
            return {"success": True}

         elif cmd == 'disableTorque':
            self.arm.disable_torque()
            print(f"[*] Disable Torque")
            return {"success": True}

         else:
            return {"success": False, "message": f"Unknown command: {cmd}"}

      except Exception as e:
         return {"success": False, "message": str(e)}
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