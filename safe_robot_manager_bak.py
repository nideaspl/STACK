import serial
import threading
import json
import time
import sys


class RoArmManager:
    def __init__(self, port, baudrate=115200):
        try:
            self.ser = serial.Serial(port, baudrate, timeout=0.1)
            self.ser.setRTS(False)
            self.ser.setDTR(False)
        except Exception as e:
            print(f"串口连接失败: {e}")
            raise

        self.cartesian_pose = {"x": 0.0, "y": 0.0, "z": 0.0, "t": 0.0, "r": 0.0, "g": 0.0}
        self.joint_pose = {"b": 0.0, "s": 0.0, "e": 0.0, "t": 0.0, "r": 0.0, "g": 0.0}
        # ==============================
        # 工作空间限制 (单位:mm)
        # 可自行修改
        # ==============================
        self.xyz_bound = {
            "x": (-200, 200),   # 最小X, 最大X
            "y": (-200, 400),  # 最小Y, 最大Y
            "z": (-200, 200)     # 最小Z, 最大Z
        }
        self.lock = threading.Lock()
        self.running = True

        self.reader_thread = threading.Thread(target=self._receive_loop, daemon=True)
        self.reader_thread.start()

    # ==============================
    # 串口监听
    # ==============================
    def _receive_loop(self):
        while self.running:
            if self.ser.in_waiting > 0:
                try:
                    line = self.ser.readline().decode('utf-8').strip()
                    if not line:
                        continue

                    data = json.loads(line)

                    if data.get("T") == 1051:
                        with self.lock:
                            for k in ["x", "y", "z", "r", "g"]:
                                if k in data:
                                    self.cartesian_pose[k] = data[k]
                            if "tit" in data:
                                self.cartesian_pose["t"] = data["tit"]

                            for k in ["b", "s", "e", "t", "r", "g"]:
                                if k in data:
                                    self.joint_pose[k] = data[k]
                except:
                    pass
            else:
                time.sleep(0.005)

    # ==============================
    # 禁用广播信号
    # ==============================
    def disable_esp_now(self):
       self._send_json({"T": 301, "mode": 0})

    # ==============================
    # 获取数据
    # ==============================
    def get_cartesian(self):
        with self.lock:
            return self.cartesian_pose.copy()

    def get_joints(self):
        with self.lock:
            return self.joint_pose.copy()
    # ==============================
    # 工作空间安全检查
    # ==============================
    def _check_xyz_safe(self, x=None, y=None, z=None):

        current = self.get_cartesian()

        target = {
            "x": x if x is not None else current["x"],
            "y": y if y is not None else current["y"],
            "z": z if z is not None else current["z"],
        }

        for axis in ["x", "y", "z"]:
            low, high = self.xyz_bound[axis]
            if not (low <= target[axis] <= high):
                print(f"⚠ 目标 {axis.upper()}={target[axis]:.2f} 超出安全范围 ({low} ~ {high})")
                return False

        return True

    # ==============================
    # 保留原函数名（已改为连续控制）
    # ==============================

    def move_to_coords(self, x=None, y=None, z=None, t=None, r=None, g=None, spd=5, block=False):
        """
        连续坐标控制
        根据当前坐标判断方向
        """
        # ==============================
        # 工作空间检查
        # ==============================
        if not self._check_xyz_safe(x, y, z):
            print("❌ 运动已取消（超出工作空间）")
            return False

        cmd = {"T": 123, "m":1, "x": x, "y": y, "z": z, "t": t, "r": r, "g": g, "cmd":0, "spd":spd}
        self._send_json(cmd)
        return None

    def move_joints_rad(self, b=None, s=None, e=None, w=None, r=None, h=None, spd=5, acc=10):
        """
        连续关节控制
        """

        current = self.get_joints()

        targets = {
            1: ("b", b),
            2: ("s", s),
            3: ("e", e),
            4: ("t", w),
            5: ("r", r),
            6: ("g", h)
        }

        for axis, (key, value) in targets.items():
            if value is None:
                continue

            diff = value - current[key]
            if abs(diff) < 0.01:
                continue

            direction = 1 if diff > 0 else 2
            duration = min(abs(diff), 1.0)

            # self._constant_move(0, axis, direction, spd, duration)

    # ==============================
    # 安全功能
    # ==============================

    def emergency_stop(self):
        for mode in [0, 1]:
            for axis in range(1, 7):
                self._send_json({
                    "T": 123,
                    "m": mode,
                    "axis": axis,
                    "cmd": 0,
                    "spd": 0
                })

    def turn_on_led(self):
        self._send_json({"T": 114, "led": 255})

    def turn_off_led(self):
        self._send_json({"T": 114, "led": 0})

    def reset(self):
        self._send_json({"T": 100})

    def enable_torque(self):
        self._send_json({"T": 210, "cmd": 1})

    def disable_torque(self):
        self._send_json({"T": 210, "cmd": 0})

    def _send_json(self, data):
        try:
            self.ser.write((json.dumps(data) + '\n').encode())
        except Exception as e:
            print(f"发送失败: {e}")

    def close(self):
        self.running = False
        self.emergency_stop()
        self.ser.close()


# ==============================
# 交互控制
# ==============================
def interactive_control():
    port = "COM3"
    arm = RoArmManager(port)

    print("""
安全连续控制模式:
pos  查看位置
move 坐标移动
joint 关节移动
stop 紧急停止
exit 退出
""")

    try:
        while True:
            cmd = input("\n输入指令: ").lower().strip()

            if cmd == 'pos':
                print(arm.get_cartesian())
                print(arm.get_joints())

            elif cmd == 'move':
                x = float(input("X: "))
                y = float(input("Y: "))
                z = float(input("Z: "))
                spd = float(input("速度(1-15): "))
                arm.move_to_coords(x=x, y=y, z=z, spd=spd)

            elif cmd == 'joint':
                b = float(input("Base(rad): "))
                s = float(input("Shoulder(rad): "))
                e = float(input("Elbow(rad): "))
                spd = float(input("速度(1-15): "))
                arm.move_joints_rad(b=b, s=s, e=e, spd=spd)

            elif cmd == 'stop':
                arm.emergency_stop()
                print("已紧急停止")
            elif cmd == "reset":
               arm.reset()
               print("已重置")
            elif cmd == 'exit':
                break

    except KeyboardInterrupt:
        pass
    finally:
        arm.close()


if __name__ == "__main__":
    interactive_control()


