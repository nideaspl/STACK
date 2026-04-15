import serial
import threading
import json
import time


class RoArmManager:
   def __init__(self, port, baudrate=115200):
      try:
         self.ser = serial.Serial(port, baudrate, timeout=0.1)
         self.ser.setRTS(False)
         self.ser.setDTR(False)
      except Exception as e:
         print(f"串口连接失败: {e}")
         return

      # 1. 数据存储：笛卡尔空间姿态 (Cartesian)
      self.cartesian_pose = {"x": 0.0, "y": 0.0, "z": 0.0, "t": 0.0, "r": 0.0, "g": 0.0}
      # 2. 数据存储：关节空间姿态 (Joints)
      self.joint_pose = {"b": 0.0, "s": 0.0, "e": 0.0, "t": 0.0, "r": 0.0, "g": 0.0}

      self.lock = threading.Lock()
      self.running = True

      # 启动后台监听
      self.reader_thread = threading.Thread(target=self._receive_loop, daemon=True)
      self.reader_thread.start()

   def _receive_loop(self):
      """解析 1051 类型反馈数据"""
      while self.running:
         if self.ser.in_waiting > 0:
            try:
               line = self.ser.readline().decode('utf-8').strip()
               if not line: continue

               data = json.loads(line)
               # RoArm 的反馈通常 T 为 1051
               if data.get("T") == 1051 or "x" in data:
                  with self.lock:
                     # 更新笛卡尔坐标
                     for k in ["x", "y", "z", "r", "g"]:
                        if k in data: self.cartesian_pose[k] = data[k]
                     if "tit" in data: self.cartesian_pose["t"] = data["tit"]  # 协议中输出叫tit，输入叫t

                     # 更新关节角度 (弧度)
                     for k in ["b", "s", "e", "t", "r", "g"]:
                        if k in data: self.joint_pose[k] = data[k]
            except:
               pass
         else:
            time.sleep(0.005)

   # --- 获取功能 ---

   def get_cartesian(self):
      """获取当前末端位置: x, y, z, pitch(t), roll(r), gripper(g)"""
      with self.lock:
         return self.cartesian_pose.copy()

   def get_joints(self):
      """获取当前各关节弧度"""
      with self.lock:
         return self.joint_pose.copy()

   # --- 控制功能 ---

   def move_to_coords(self, x, y, z, t=0, r=0, g=3.14, spd=0.25, block=False):
      """
      三维直角坐标控制 (T:104)
      block=True 时使用 104 指令（带插值，阻塞），False 使用 1041（快速，不阻塞）
      """
      cmd_t = 104 if block else 1041
      cmd = {"T": cmd_t, "x": x, "y": y, "z": z, "t": t, "r": r, "g": g}
      if block:
         cmd["spd"] = spd

      self._send_json(cmd)

   def move_joints_rad(self, b, s, e, w, r, h, spd=0, acc=10):
      """全部关节弧度控制 (T:102)"""
      cmd = {"T": 102, "base": b, "shoulder": s, "elbow": e,
             "wrist": w, "roll": r, "hand": h, "spd": spd, "acc": acc}
      self._send_json(cmd)

   def turn_on_led(self):
      cmd = {"T":114,"led":255}
      self._send_json(cmd)

   def turn_off_led(self):
      cmd = {"T":114,"led":0}
      self._send_json(cmd)

   def reset(self):
      """复位到初始位置"""
      self._send_json({"T": 100})
      # time.sleep(10)
      # 闪烁 10 秒，频率 1 Hz（每秒闪1次）
      self.blink_led_waiting(duration=10, frequency=1)

   def blink_led_waiting(self, duration=5, frequency=2):
      """
      让 LED 闪烁指定时间和频率

      参数:
          duration: 闪烁持续时间（秒），默认 5 秒
          frequency: 闪烁频率（Hz，即每秒闪烁次数），默认 2 Hz（每秒闪2次）
                    例如: 1 = 每秒闪1次, 2 = 每秒闪2次, 0.5 = 每2秒闪1次
      """
      if duration <= 0:
         return

      # 计算闪烁周期
      period = 1.0 / frequency  # 单个完整周期（亮+灭）的时间
      half_period = period / 2  # 亮或灭的时间

      start_time = time.time()
      led_state = True  # True = 亮, False = 灭

      try:
         while (time.time() - start_time) < duration:
            if led_state:
               self.turn_on_led()
            else:
               self.turn_off_led()

            led_state = not led_state
            time.sleep(half_period)

         # 闪烁结束后确保 LED 熄灭
         self.turn_off_led()

      except Exception as e:
         print(f"LED 闪烁出错: {e}")
         self.turn_off_led()

   def disable_esp_now(self):
      """禁用广播信号"""
      self._send_json({"T": 301, "mode": 0})

   def enable_torque(self):
      """开启扭矩锁"""
      self._send_json({"T":210,"cmd":1})

   def disable_torque(self):
      """关闭扭矩锁"""
      self._send_json({"T":210,"cmd":0})

   def _send_json(self, data):
      try:
         self.ser.write((json.dumps(data) + '\n').encode())
      except Exception as e:
         print(f"发送失败: {e}")

   def close(self):
      self.running = False
      self.ser.close()


import sys
import time
import json

def get_full_6d_pose(arm):
   """
   从机械臂反馈中提取并补全 6 维位姿
   返回列表: [x, y, z, roll, pitch, yaw]
   """
   c = arm.get_cartesian()
   j = arm.get_joints()

   # 坐标平移
   x, y, z = c['x'], c['y'], c['z']

   # 姿态角补全逻辑:
   # 1. Roll: 来自反馈的 r
   # 2. Pitch: 来自反馈的 tit (在类中映射到了 c['t'])
   # 3. Yaw: 在此类机械臂中，末端的水平朝向即为底座转角 b
   roll = j['r']
   pitch = c['t']
   yaw = j['b']

   return [x, y, z, roll, pitch, yaw]


def main():
   # 初始化串口（请修改为你的实际端口）
   port = "COM3"
   arm = RoArmManager(port)

   print(f"{'X':>8} {'Y':>8} {'Z':>8} {'Roll':>8} {'Pitch':>8} {'Yaw':>8}")
   print("-" * 54)

   try:
      while True:
         # 获取 6D 位姿
         pose = get_full_6d_pose(arm)

         # 格式化打印：保持在同一行刷新，或者按需打印
         # 这里的单位：x,y,z 为 mm，角度为弧度 (rad)
         print(f"\r{pose[0]:8.2f} {pose[1]:8.2f} {pose[2]:8.2f} {pose[3]:8.3f} {pose[4]:8.3f} {pose[5]:8.3f}", end="")

         time.sleep(0.1)  # 10Hz 刷新率

   except KeyboardInterrupt:
      arm.close()
      print("\n已停止输出")


if __name__ == "__main__":
   main()

def interactive_control():
   # 1. 初始化
   port = input("请输入串口号 (例如 COM3 或 /dev/ttyUSB0): ").strip()
   arm = RoArmManager(port)

   usage = """
-------------------------------------------------------
RoArm-M3-S 键盘控制模式:
1. 输入 'pos': 查看当前笛卡尔坐标和关节弧度
2. 输入 'move': 进入坐标移动模式 (x, y, z)
3. 输入 'init': 机械臂复位
4. 输入 'exit': 退出程序
-------------------------------------------------------
    """
   print(usage)

   try:
      while True:
         cmd = input("\n[主菜单] 输入指令: ").lower().strip()

         if cmd == 'pos':
            # 获取并显示当前状态
            c = arm.get_cartesian()
            j = arm.get_joints()
            print("\n=== 当前姿态数据 ===")
            print(f"笛卡尔坐标: X:{c['x']:.2f}, Y:{c['y']:.2f}, Z:{c['z']:.2f}, Roll:{j['r']:.3f}, Pitch:{c['t']:.2f}")
            print(f"关节弧度: B:{j['b']:.3f}, S:{j['s']:.3f}, E:{j['e']:.3f}, W:{j['t']:.3f}, R:{j['r']:.3f}")

         elif cmd == 'move':
            try:
               print("\n--- 移动模式 (直接回车可取消) ---")
               x = input("目标 X: ")
               if not x: continue
               y = input("目标 Y: ")
               z = input("目标 Z: ")

               # 执行移动 (默认使用非阻塞 1041 快速移动)
               arm.move_to_coords(x=float(x), y=float(y), z=float(z))
               print(f">> 指令已发送: X={x}, Y={y}, Z={z}")
            except ValueError:
               print("错误: 请输入有效的数字！")

         elif cmd == 'init':
            arm.reset()
            print(">> 正在复位...")

         elif cmd == 'enable_torque':
            arm.enable_torque()
            print("开启扭矩锁")

         elif cmd == 'disable_torque':
            arm.disable_torque()
            print("关闭扭矩锁")

         elif cmd == 'exit':
            print("退出中...")
            break

         else:
            print("未知指令，请重新输入。")

   except KeyboardInterrupt:
      print("\n强制退出")
   finally:
      arm.close()


if __name__ == "__main__":
   interactive_control()


# --- 使用演示 ---
if __name__ == "__main__":
   arm = RoArmManager('COM3')  # 修改为你的端口

   time.sleep(1)  # 等待连接稳定

   # 示例 1: 获取当前坐标
   current_xyz = arm.get_cartesian()
   print(f"当前位置: X:{current_xyz['x']}, Y:{current_xyz['y']}, Z:{current_xyz['z']}")

   # 示例 2: 移动到指定坐标 (非阻塞)
   print("正在移动到目标点...")
   arm.move_to_coords(x=200, y=50, z=150, t=0)

   # 示例 3: 循环监控
   try:
      while True:
         pos = arm.get_cartesian()
         # 使用 \r 实现原地刷新
         print(f"\r实时坐标 -> X: {pos['x']:.2f}, Y: {pos['y']:.2f}, Z: {pos['z']:.2f} ", end="")
         time.sleep(0.1)
   except KeyboardInterrupt:
      arm.close()