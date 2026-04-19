/** 
    * Scans the base, shoulder, and elbow joints sequentially for the closest distance to a specified object and sets each joint to the closest position found.
    */
   
async function scan_and_set_closest_position(target_object) {
    const joints = ["base", "shoulder", "elbow"];
    const angle_step = 0.1; // Radians per step
    const scan_speed = 0.25; // Speed of joint rotation
    const angle_limits = {
        base: [-0.6, 0.6],
        shoulder: [0, 1.57],
        elbow: [0, 1.57]
    };

    for (const joint of joints) {
        let closest_distance = Infinity;
        let best_angle = null;

        const current_position = await bot.getCurrentJointsPosition();
        if (!current_position || !current_position.data) {
            await bot.resetPosition();
            throw new Error("Failed to retrieve joint positions.");
        }

        const start_angle = current_position.data[joint[0]]; // First letter of joint name
        const [min_angle, max_angle] = angle_limits[joint];

        for (let angle = min_angle; angle <= max_angle; angle += angle_step) {
            await bot.rotateJointByName(joint, angle, scan_speed);
            await sleep(500); // Allow time for movement

            const distanceResult = await bot.distanceBetweenObjects("robot", target_object);
            if (distanceResult.success && distanceResult.data < closest_distance) {
                closest_distance = distanceResult.data;
                best_angle = angle;
            }
        }

        if (best_angle !== null) {
            await bot.rotateJointByName(joint, best_angle, scan_speed);
        } else {
            console.warn(`No valid position found for ${joint}.`);
        }
    }
}