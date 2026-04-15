import os

skills = {
    "get_distance": """/**
 * Get distance between two entities.
 */
async function get_distance(entityA, entityB) {
    return await bot.distanceBetweenObjects(entityA, entityB);
}
""",

    "move_relative": """/**
 * Move robot relative to current pose.
 */
async function move_relative(x = 0, y = 0, z = 0) {
    await bot.move(x, y, z);
}
""",

    "move_to": """/**
 * Move robot to absolute position.
 */
async function move_to(x, y, z) {
    await bot.moveTo(x, y, z);
}
""",

    "set_gripper": """/**
 * Control gripper state.
 */
async function set_gripper(state) {
    if (state === "open") await bot.openGripper();
    if (state === "close") await bot.closeGripper();
}
""",

    "set_led": """/**
 * Control LED state.
 */
async function set_led(state) {
    if (state === "on") await bot.turnOnLED();
    if (state === "off") await bot.turnOffLED();
}
""",

    "speak": """/**
 * Speak message to human.
 */
async function speak(message) {
    await bot.speakToHuman(message);
}
""",

    "detect_gesture": """/**
 * Detect current human hand gesture.
 */
async function detect_gesture() {
    return await bot.handGestureType();
}
""",

    "check_proximity": """/**
 * Check distance between robot and target.
 * Returns: { success: bool, distance: number }
 */
async function check_proximity(target, threshold) {
    const distance = await get_distance("robot", target);

    if (distance === -1) {
        return { success: false, distance: -1 };
    }

    return {
        success: distance < threshold,
        distance: distance
    };
}
""",

    "approach_target": """/**
 * Approach target incrementally.
 */
async function approach_target(target, threshold = 0.15, step_large = 20, step_small = 5, max_attempts = 10) {
    let attempts = 0;

    while (attempts < max_attempts) {
        const { success, distance } = await check_proximity(target, threshold);

        if (success) {
            return { success: true };
        }

        const step = distance > 0.3 ? step_large : step_small;
        await move_relative(step, 0, 0);
        await sleep(500);

        attempts++;
    }

    return { success: false };
}
""",

    "verify_grasp": """/**
 * Verify whether object is secured in gripper.
 */
async function verify_grasp(object_name, grasp_threshold = 0.2) {
    const distance = await get_distance("robot", object_name);

    if (distance === -1) {
        return { success: false, reason: "object_not_detected" };
    }

    if (distance < grasp_threshold) {
        return { success: true };
    }

    return { success: false, reason: "grasp_unstable" };
}
""",

    "receive_object": """/**
 * Receive object from human with failure detection.
 */
async function receive_object(object_name, grasp_threshold = 0.2) {
    await bot.resetPosition();
    await set_gripper("open");

    await speak(`Please place the ${object_name} in my gripper.`);
    await sleep(2000);

    await bot.countDownThreeTwoOne();
    await set_gripper("close");

    const result = await verify_grasp(object_name, grasp_threshold);

    if (result.success) {
        await speak(`${object_name} secured.`);
        return { success: true };
    } else {
        await speak(`Failed to secure ${object_name}.`);
        return { success: false };
    }
}
""",

    "mimic_gesture": """/**
 * Mimic human gesture for N cycles.
 */
async function mimic_gesture(cycles = 50) {
    let count = 0;

    while (count < cycles) {
        const gesture = await detect_gesture();

        if (gesture === "pre-grasp") {
            await set_gripper("open");
        }

        if (gesture === "grasped") {
            await set_gripper("close");
        }

        await sleep(100);
        count++;
    }

    return { success: true };
}
""",

    "reactive_light_control": """/**
 * Reactive LED control based on distance.
 */
async function reactive_light_control(target = "human", threshold = 0.3, duration_ms = 30000) {
    const start = Date.now();

    while (Date.now() - start < duration_ms) {
        const distance = await get_distance("robot", target);

        if (distance !== -1 && distance < threshold) {
            await set_led("on");
        } else {
            await set_led("off");
        }

        await sleep(500);
    }

    await set_led("off");
    return { success: true };
}
""",

    "triangular_motion": """/**
 * Perform horizontal triangular motion.
 */
async function triangular_motion() {
    await move_relative(50, 0, 0);
    await sleep(1000);

    await move_relative(-25, 43.3, 0);
    await sleep(1000);

    await move_relative(-25, -43.3, 0);
    await sleep(1000);
}
""",

    "vertical_circular_motion": """/**
 * Perform vertical circular motion.
 */
async function vertical_circular_motion(radius = 50, steps = 36) {
    const angleIncrement = (2 * Math.PI) / steps;

    for (let i = 0; i < steps; i++) {
        const angle = i * angleIncrement;

        const x = 0;
        const y = radius * Math.cos(angle);
        const z = radius * Math.sin(angle);

        await move_to(x, y, z);
        await sleep(100);
    }
}
""",

    "interactive_performance": """/**
 * Interactive performance composed of modular skills.
 */
async function interactive_performance(object_name) {
    await speak("Starting interactive performance.");

    await triangular_motion();
    await vertical_circular_motion();

    await reactive_light_control("human", 0.4, 10000);

    await receive_object(object_name);

    await speak("Performance completed.");
}
"""
}


def generate_files():
    for name, code in skills.items():
        filename = f"{name}.js"

        if os.path.exists(filename):
            print(f"⚠ Skipping existing file: {filename}")
            continue

        with open(filename, "w", encoding="utf-8") as f:
            f.write(code)

        print(f"✅ Created {filename}")


if __name__ == "__main__":
    generate_files()
    print("\n🎉 All skills generated.")