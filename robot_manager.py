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
      self.xyz_bound = {
         "x": (100, 700),  # 最小X, 最大X
         "y": (-600, 600),  # 最小Y, 最大Y
         "z": (-400, 400)  # 最小Z, 最大Z
      }
      self.lock = threading.Lock()
      self.running = True

      # 启动后台监听
      self.reader_thread = threading.Thread(target=self._receive_loop, daemon=True)
      self.reader_thread.start()
    # ==============================
    # 工作空间安全检查
    # ==============================
   def _check_xyz_safe(self, x=None, y=None, z=None):
      """
      检查目标位置是否在安全工作空间内

      参数:
          x, y, z: 目标位置坐标 (mm)，如果为 None 则使用当前位置

      返回:
          bool: True=安全范围内，False=超出范围

      示例:
          # 检查单个坐标
          if not self._check_xyz_safe(x=300):
              print("X坐标超出范围")

          # 检查完整位置
          if not self._check_xyz_safe(x=200, y=50, z=150):
              print("目标位置超出工作空间")
      """
      # 获取当前实际位置（用于补全未检查的坐标）
      current = self.get_cartesian()

      # 使用传入的值，如果没有传入则使用当前位置
      check_x = x if x is not None else current['x']
      check_y = y if y is not None else current['y']
      check_z = z if z is not None else current['z']

      # 检查边界
      x_min, x_max = self.xyz_bound["x"]
      y_min, y_max = self.xyz_bound["y"]
      z_min, z_max = self.xyz_bound["z"]

      # 边界检查
      if not (x_min <= check_x <= x_max):
         print(f"⚠️ X坐标超出范围: {check_x:.1f}mm (允许范围: {x_min}~{x_max}mm)")
         return False

      if not (y_min <= check_y <= y_max):
         print(f"⚠️ Y坐标超出范围: {check_y:.1f}mm (允许范围: {y_min}~{y_max}mm)")
         return False

      if not (z_min <= check_z <= z_max):
         print(f"⚠️ Z坐标超出范围: {check_z:.1f}mm (允许范围: {z_min}~{z_max}mm)")
         return False

      return True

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
      time.sleep(2.0)
      with self.lock:
         return self.joint_pose.copy()

   # --- 控制功能 ---

   def move_to_coords(self, x, y, z, t=0, r=0, g=3.14, spd=0.25, block=True):
      """
      三维直角坐标平滑轨迹控制 (T:104)
      底层包含曲线速度控制函数，运动平滑

      参数:
          x, y, z: 目标位置 (mm)
          t: Pitch角度 (弧度)
          r: Roll角度 (弧度)
          g: 夹爪角度 (弧度)
          spd: 运动速度，范围约0.1-1.0，数值越大越快
          block: True=阻塞直到运动完成，False=非阻塞
      """
      # ==============================
      # 工作空间检查
      # ==============================
      if not self._check_xyz_safe(x, y, z):
         print("❌ 运动已取消（超出工作空间）")
         return False

      cmd = {"T": 104, "x": x, "y": y, "z": z, "t": t, "r": r, "g": g, "spd": spd * 0.4}

      if not block:
         # 非阻塞模式，但104指令本身会阻塞，这里用线程包装
         import threading
         thread = threading.Thread(target=self._send_json, args=(cmd,))
         thread.daemon = True
         thread.start()
      else:
         self._send_json(cmd)
         # 等待运动完成（可通过监控反馈位置实现）
         self._wait_for_motion_complete()

   def _wait_for_motion_complete(self, tolerance=1.0, timeout=30, check_interval=0.1):
      """
      等待当前运动完成（通过监测位置变化）

      原理：
          连续监测机械臂末端位置，当位置变化小于容差且保持稳定时，
          认为运动已完成。

      参数:
          tolerance: 位置容差 (mm)，默认 1.0mm
                    数值越小，判断越精确，但可能等待更久
          timeout: 超时时间 (秒)，默认 30 秒
                   超时后强制返回，避免无限等待
          check_interval: 采样间隔 (秒)，默认 0.1 秒

      返回:
          bool: True=运动完成，False=超时
      """
      start_time = time.time()

      # 获取初始位置
      last_pos = self.get_cartesian()
      stable_count = 0
      required_stable_samples = 3  # 需要连续3次采样都稳定

      while (time.time() - start_time) < timeout:
         current_pos = self.get_cartesian()

         # 计算位置变化（只监测 x, y, z 三个平移轴）
         dx = abs(current_pos['x'] - last_pos['x'])
         dy = abs(current_pos['y'] - last_pos['y'])
         dz = abs(current_pos['z'] - last_pos['z'])

         # 可选：也监测姿态变化
         # dt = abs(current_pos['t'] - last_pos['t'])
         # dr = abs(current_pos['r'] - last_pos['r'])

         # 判断是否稳定（位置变化小于容差）
         if dx < tolerance and dy < tolerance and dz < tolerance:
            stable_count += 1
            if stable_count >= required_stable_samples:
               return True  # 运动完成
         else:
            stable_count = 0  # 还在运动中，重置计数

         last_pos = current_pos
         time.sleep(check_interval)

      print(f"警告: 等待运动完成超时 ({timeout}秒)")
      return False  # 超时

   def move_a_joint(self, joint_name, angle, spd=0, acc=10):
      """
      单独关节控制（弧度制）- CMD_SINGLE_JOINT_CTRL (T:101)

      参数:
          joint_name: 关节名称 ('base', 'shoulder', 'elbow', 'wrist', 'roll', 'hand')
          angle: 目标角度（弧度）
          spd: 转动速度（步/秒），0=最大速度，范围 0-4096
          acc: 加速度（100步/秒^2），0=最大加速度，范围 0-254
      """
      if not self._check_xyz_safe():
         print("❌ 运动已取消（超出工作空间）")
         return False

      # 关节序号映射（根据协议）
      joint_map = {
         'base': 1,  # BASE_JOINT
         'shoulder': 2,  # SHOULDER_JOINT
         'elbow': 3,  # ELBOW_JOINT
         'wrist': 4,  # WRIST_JOINT
         'roll': 5,  # ROLL_JOINT
         'hand': 6  # EOAT_JOINT
      }

      if joint_name not in joint_map:
         print(f"❌ 无效的关节名称: {joint_name}")
         return False

      # 角度范围检查（根据协议文档）
      angle_limits = {
         'base': (-3.14, 3.14),  # 基础关节：±180°
         'shoulder': (-1.57, 1.57),  # 肩关节：±90°
         'elbow': (0, 3.14),  # 肘关节：0° 到 180°（初始 1.570796）
         'wrist': (-1.57, 1.57),  # 手腕关节1：±90°
         'roll': (-3.14, 3.14),  # 手腕关节2：±180°
         'hand': (1.08, 3.14)  # 夹爪关节：1.08 到 3.14（初始 3.141593，减小张开）
      }

      if joint_name in angle_limits:
         min_angle, max_angle = angle_limits[joint_name]
         if angle < min_angle or angle > max_angle:
            print(f"⚠️ {joint_name} 角度超出范围: {angle:.3f} rad (允许: {min_angle:.3f}~{max_angle:.3f})")
            return False

      # 确保参数类型正确
      joint_index = joint_map[joint_name]
      spd = max(0, min(4096, int(spd)))  # 速度范围 0-4096
      acc = max(0, min(254, int(acc)))  # 加速度范围 0-254

      cmd = {"T": 101, "joint": joint_index, "rad": angle, "spd": spd, "acc": acc}
      self._send_json(cmd)
      time.sleep(1)
      return True

   def move_joints_rad(self, b, s, e, w, r, h, spd=0, acc=10):
      """
      全部关节弧度控制 (T:102)

      参数:
          b, s, e, w, r, h: 各关节角度（弧度）
          spd: 转动速度（步/秒），0=最大速度
          acc: 加速度（100步/秒^2），0=最大加速度
      """
      # 角度范围检查
      if not (-3.14 <= b <= 3.14):
         print(f"⚠️ base 角度超出范围: {b:.3f}")
         return False
      if not (-1.57 <= s <= 1.57):
         print(f"⚠️ shoulder 角度超出范围: {s:.3f}")
         return False
      if not (0 <= e <= 3.14):
         print(f"⚠️ elbow 角度超出范围: {e:.3f}")
         return False
      if not (-1.57 <= w <= 1.57):
         print(f"⚠️ wrist 角度超出范围: {w:.3f}")
         return False
      if not (-3.14 <= r <= 3.14):
         print(f"⚠️ roll 角度超出范围: {r:.3f}")
         return False
      if not (1.08 <= h <= 3.14):
         print(f"⚠️ hand 角度超出范围: {h:.3f}")
         return False

      spd = max(0, min(4096, int(spd)))
      acc = max(0, min(254, int(acc)))

      cmd = {"T": 102, "base": b, "shoulder": s, "elbow": e,
             "wrist": w, "roll": r, "hand": h, "spd": spd, "acc": acc}
      self._send_json(cmd)
      time.sleep(1)
      return True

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
